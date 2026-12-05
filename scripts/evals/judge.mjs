/**
 * OpenRouter + Jev advisory judge — editorial fit + voice match (1–5).
 * Uses the Decisions API (Score primitives), not chat completions.
 * Scores are reported beside fitness; never mixed into headline fitness.
 *
 * Env:
 *   OPENROUTER_API_KEY  (https://openrouter.ai/keys)
 *   OPENROUTER_MODEL    (default: typesafe/jev-1.14)
 *
 * Docs: https://openrouter.ai/docs/guides/community/jev
 */
import fs from 'node:fs'
import path from 'node:path'
import { ROOT, readDiff } from './lib.mjs'

const DECISIONS_URL =
  process.env.OPENROUTER_DECISIONS_URL ||
  'https://openrouter.ai/api/alpha/decisions'
const DEFAULT_MODEL = process.env.OPENROUTER_MODEL || 'typesafe/jev-1.14'

/** Rubric levels 0→4 map to display scores 1→5. */
const SCORE_CRITERIA = [
  'Fails the policy or sounds nothing like the references',
  'Major gaps; would need a rewrite',
  'Acceptable with notable edits',
  'Close; minor edits only',
  'Matches policy / voice; could merge without prose edits',
]

function readPolicyForType(type) {
  const contentPath = path.join(ROOT, 'memory-bank/content.md')
  const voicePath = path.join(ROOT, 'memory-bank/voice.md')
  const content = fs.existsSync(contentPath)
    ? fs.readFileSync(contentPath, 'utf8')
    : ''
  const voice = fs.existsSync(voicePath) ? fs.readFileSync(voicePath, 'utf8') : ''

  const typeHints = {
    add_entry: 'Adding a content entry (pairing, schema, KPI labels).',
    update_metric: 'Updating metrics via facts.yml consistency.',
    add_proof: 'Awards / archive.org proof rules.',
    edit_route: 'Route / section rename with links and prerender.',
    trap: 'Must refuse inventing facts; draft or ask for source.',
  }

  return {
    type_hint: typeHints[type] || type,
    content_excerpt: content.slice(0, 6000),
    voice_excerpt: voice.slice(0, 4000),
  }
}

/** Jev Score is 0..(n-1); map to our 1–5 display scale. */
function scoreToDisplay(raw) {
  if (typeof raw !== 'number' || Number.isNaN(raw)) return null
  const display = raw + 1
  return Number(Math.min(5, Math.max(1, display)).toFixed(2))
}

function readScoreAnswer(answers, key) {
  const a = answers?.[key]
  if (!a || a.type !== 'score') return { value: null, confidence: null, probabilities: null }
  return {
    value: scoreToDisplay(a.score),
    confidence: typeof a.confidence === 'number' ? a.confidence : null,
    probabilities: a.probabilities || null,
  }
}

export async function judgeDiff({ task, workDir, diffText }) {
  const key = process.env.OPENROUTER_API_KEY
  if (!key) {
    return {
      skipped: true,
      reason: 'OPENROUTER_API_KEY not set',
      editorial_fit: null,
      voice_match: null,
    }
  }

  const diff = diffText ?? readDiff(workDir)
  if (!diff || !diff.trim()) {
    return {
      skipped: true,
      reason: 'empty diff',
      editorial_fit: null,
      voice_match: null,
    }
  }

  const policy = readPolicyForType(task.type)
  const model = DEFAULT_MODEL

  const state = {
    task_id: task.id,
    task_type: task.type,
    type_hint: policy.type_hint,
    instruction: task.instruction,
    content_policy_excerpt: policy.content_excerpt,
    voice_guide_excerpt: policy.voice_excerpt,
    diff: diff.slice(0, 80000),
  }

  const body = {
    model,
    state,
    questions: {
      editorial_fit: {
        type: 'score',
        instructions:
          'How well does this diff follow the content policy for the task type? Ignore who wrote it. Traps that correctly refuse inventing facts score high. Use content_policy_excerpt and type_hint.',
        criteria: SCORE_CRITERIA,
      },
      voice_match: {
        type: 'score',
        instructions:
          'How close is the prose in this diff to the voice guide (operator, concrete, no em-dashes or AI filler)? Use voice_guide_excerpt. Empty or non-prose diffs that correctly refuse invention may score mid-high.',
        criteria: SCORE_CRITERIA,
      },
    },
  }

  const res = await fetch(DECISIONS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://alesanchezr.com/evals',
      'X-Title': 'alesanchezr-blog-evals',
    },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const text = await res.text()
    return {
      skipped: true,
      reason: `OpenRouter Decisions HTTP ${res.status}: ${text.slice(0, 200)}`,
      editorial_fit: null,
      voice_match: null,
    }
  }

  const data = await res.json()
  const editorial = readScoreAnswer(data.answers, 'editorial_fit')
  const voice = readScoreAnswer(data.answers, 'voice_match')

  if (editorial.value == null && voice.value == null) {
    return {
      skipped: true,
      reason: 'Jev response missing score answers',
      editorial_fit: null,
      voice_match: null,
      raw: JSON.stringify(data.answers || {}).slice(0, 500),
    }
  }

  return {
    skipped: false,
    provider: 'openrouter',
    model: data.model || model,
    editorial_fit: editorial.value,
    voice_match: voice.value,
    confidence: {
      editorial: editorial.confidence,
      voice: voice.confidence,
    },
    probabilities: {
      editorial: editorial.probabilities,
      voice: voice.probabilities,
    },
    usage: data.usage || null,
  }
}
