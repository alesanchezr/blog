// @vitest-environment node
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createEvaluators, evaluatorDefinitions } from './evaluators.mjs'

let tmp: string
let env: NodeJS.ProcessEnv

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'langfuse-evaluators-'))
  env = {
    LANGFUSE_WORKSPACE: tmp,
    LANGFUSE_ENABLED: 'true',
    LANGFUSE_PUBLIC_KEY: 'public',
    LANGFUSE_SECRET_KEY: 'secret',
    LANGFUSE_BASE_URL: 'http://langfuse.test',
  }
})

afterEach(() => fs.rmSync(tmp, { recursive: true, force: true }))

function server(connected = true) {
  const evaluators: any[] = []
  const calls: string[] = []
  const fetchImpl = (async (input: any, init: any = {}) => {
    const url = new URL(String(input))
    const method = init.method || 'GET'
    calls.push(`${method} ${url.pathname}`)
    const json = (data: unknown) => new Response(JSON.stringify(data), { status: 200 })
    if (url.pathname === '/api/public/llm-connections') {
      return json({
        data: connected ? [{ provider: 'typesafe', adapter: 'typesafe', customModels: [] }] : [],
        meta: { totalPages: 1 },
      })
    }
    if (url.pathname === '/api/public/v2/evaluators' && method === 'GET') return json({ data: evaluators, meta: {} })
    if (url.pathname === '/api/public/v2/evaluators' && method === 'POST') {
      const item = { ...JSON.parse(init.body), id: String(evaluators.length + 1) }
      evaluators.push(item)
      return json(item)
    }
    if (url.pathname.startsWith('/api/public/v2/evaluators/') && method === 'PATCH') {
      const item = evaluators.find((e) => e.id === url.pathname.split('/').at(-1))
      Object.assign(item, JSON.parse(init.body))
      return json(item)
    }
    throw new Error(`Unexpected request: ${method} ${url.pathname}`)
  }) as typeof fetch
  return { evaluators, calls, fetchImpl }
}

describe('Langfuse evaluators', () => {
  it('creates four evaluators without automatic rules and reuses them', async () => {
    const api = server()
    const first = await createEvaluators({ env, fetchImpl: api.fetchImpl })
    expect(first.evaluators).toHaveLength(4)
    expect(api.evaluators.map((e) => e.questions[0].scoreName)).toEqual([
      'langfuse_task_completion',
      'langfuse_editorial_fit',
      'langfuse_voice_match',
      'langfuse_personal_facts',
    ])
    expect(api.evaluators.every((e) => e.type === 'decision_model' && e.modelConfig.provider === 'typesafe')).toBe(true)
    expect(api.calls.some((c) => c.includes('evaluation-rules'))).toBe(false)

    const second = await createEvaluators({ env, fetchImpl: api.fetchImpl })
    expect(second.evaluators.every((e) => !e.created)).toBe(true)
    expect(api.evaluators).toHaveLength(4)

    await createEvaluators({ env, fetchImpl: api.fetchImpl, extendedEditorial: true })
    expect(api.evaluators).toHaveLength(5)
    expect(api.evaluators[4].variableMapping.map((m: any) => m.variable)).toContain('relevant_content_rules')
  })

  it('updates only the existing factual evaluator and preserves its model', async () => {
    const api = server()
    await createEvaluators({ env, fetchImpl: api.fetchImpl })
    const factual = api.evaluators.find((e) => e.name === 'Cursor factual support')
    const task = api.evaluators.find((e) => e.name === 'Cursor task completion')
    task.description = 'Customized task evaluator'
    factual.description = 'Old factual evaluator'
    factual.questions = [{ id: 'factual_support', type: 'choice', scoreName: 'langfuse_factual_support' }]
    factual.modelConfig = { provider: 'typesafe', model: 'typesafe/jev-1.14' }
    api.calls.length = 0

    await expect(
      createEvaluators({
        env,
        fetchImpl: api.fetchImpl,
        check: (() => {
          let checks = 0
          return async () => ++checks < 2
        })(),
      }),
    ).rejects.toThrow('disabled')
    expect(api.calls.some((c) => c.startsWith('PATCH'))).toBe(false)

    const result = await createEvaluators({ env, fetchImpl: api.fetchImpl })
    expect(result.evaluators.filter((e) => e.updated).map((e) => e.name)).toEqual(['Cursor factual support'])
    expect(factual.questions.map((q: any) => q.scoreName)).toEqual([
      'langfuse_personal_facts',
      'langfuse_personal_facts_handling',
    ])
    expect(factual.questions[0].instructions).toContain('Alejandro Sánchez')
    expect(factual.questions[0].instructions).toContain('Check only `final_diff`')
    expect(factual.questions[0].instructions).toContain('I want a validator that rejects the post')
    expect(factual.questions[0].instructions).toContain('author byline')
    expect(factual.questions[1].instructions).toContain('handled_safely')
    expect(factual.questions[1].instructions).toContain('author byline')
    expect(factual.variableMapping.map((m: any) => m.variable)).toContain('personal_context')
    expect(factual.variableMapping.find((m: any) => m.variable === 'facts_registry_changes').jsonPath).toBe(
      "$.['facts_registry_changes.diff']",
    )
    expect(factual.modelConfig.model).toBe('typesafe/jev-1.14')
    expect(task.description).toBe('Customized task evaluator')
    expect(api.evaluators).toHaveLength(4)

    api.calls.length = 0
    await createEvaluators({ env, fetchImpl: api.fetchImpl })
    expect(api.calls.some((c) => c.startsWith('PATCH') || c.startsWith('POST'))).toBe(false)
  })

  it('respects the switch and reports a missing Jev connection', async () => {
    const api = server(false)
    expect((await createEvaluators({ env: { ...env, LANGFUSE_ENABLED: 'false' }, fetchImpl: api.fetchImpl })).status).toBe('disabled')
    expect(api.calls).toEqual([])
    await expect(createEvaluators({ env, fetchImpl: api.fetchImpl })).rejects.toThrow('No Jev decision-model connection')
    expect(api.evaluators).toEqual([])
  })

  it('stops creating evaluators when Langfuse is disabled during the run', async () => {
    const api = server()
    let checks = 0
    await expect(
      createEvaluators({ env, fetchImpl: api.fetchImpl, check: async () => ++checks < 3 }),
    ).rejects.toThrow('disabled')
    expect(api.evaluators).toHaveLength(1)
  })

  it('sends each evaluator only its required context', () => {
    const definitions = evaluatorDefinitions({ provider: 'typesafe', model: 'jev-latest' })
    for (const definition of definitions) {
      const variables = definition.variableMapping.map((m) => m.variable)
      expect(new Set(variables).size).toBe(variables.length)
      for (const question of definition.questions) {
        for (const match of String(question.instructions).matchAll(/`([a-z_]+)`/g)) {
          if (match[1] !== 'pass_if' && match[1] !== 'as_of') expect(variables).toContain(match[1])
        }
      }
    }
  })
})
