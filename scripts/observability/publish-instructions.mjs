import { contentHash, skillHash } from './instructions.mjs'

const OPTIONS = { timeoutInSeconds: 15, maxRetries: 0 }

function status(err) {
  return Number(err?.statusCode ?? err?.status ?? err?.code ?? 0)
}

function matches(doc, remote) {
  if (!remote) return false
  if (doc.kind === 'prompt') {
    return (remote.type === undefined || remote.type === 'text') && remote.prompt === doc.content
  }
  if (!Array.isArray(remote.files)) return false
  const files = remote.files.map((file) => ({
    path: file.path,
    hash: file.sha256Hash
      ? Buffer.from(file.sha256Hash, 'base64').toString('hex')
      : contentHash(file.content ?? ''),
  }))
  return skillHash(files) === doc.hash
}

export async function createInstructionClient(creds) {
  const { LangfuseClient } = await import('@langfuse/client')
  return new LangfuseClient({
    publicKey: creds.publicKey,
    secretKey: creds.secretKey,
    baseUrl: creds.baseUrl,
    timeout: 15,
  })
}

export function createInstructionPublisher({ client, guard, once = guard }) {
  const api = client.api || client
  const cache = new Map()

  function versions(doc) {
    const key = `${doc.kind}:${doc.name}`
    if (!cache.has(key)) cache.set(key, new Map())
    return cache.get(key)
  }

  async function get(doc, request) {
    return guard(async () => {
      try {
        return doc.kind === 'skill'
          ? await api.skills.get(doc.name, request, OPTIONS)
          : await api.prompts.get(doc.name, { ...request, resolve: false }, OPTIONS)
      } catch (err) {
        if (status(err) === 404) return null
        throw err
      }
    })
  }

  async function listVersions(doc) {
    if (doc.kind === 'skill') {
      const result = await guard(() => api.skills.list({ name: doc.name }, OPTIONS))
      const meta = (result.data || []).find((item) => item.name === doc.name)
      if (!meta) return { all: [], preferred: [] }
      const all = []
      for (let v = meta.latestVersion; v >= 1; v--) all.push(v)
      return {
        all,
        preferred: [...new Set([meta.productionVersion, meta.latestVersion].filter((v) => v != null))],
      }
    }
    const result = await guard(() =>
      api.prompts.list(
        {
          filter: JSON.stringify([{ type: 'string', column: 'name', operator: '=', value: doc.name }]),
          limit: 100,
        },
        OPTIONS,
      ),
    )
    const meta = (result.data || []).find((item) => item.name === doc.name)
    if (!meta) return { all: [], preferred: [] }
    const all = [...(meta.versions || [])].sort((a, b) => b - a)
    return { all, preferred: [], labels: meta.labels || [] }
  }

  async function find(doc) {
    const known = versions(doc)
    for (const remote of known.values()) {
      if (matches(doc, remote)) return remote
    }
    const listed = await listVersions(doc)
    const checked = new Set()

    const inspect = async (request) => {
      const remote = await get(doc, request)
      if (remote) {
        known.set(remote.version, remote)
        checked.add(remote.version)
      }
      return matches(doc, remote) ? remote : null
    }

    if (doc.kind === 'prompt' && listed.all.length) {
      if (listed.labels.includes('production')) {
        const found = await inspect({ label: 'production' })
        if (found) return found
      }
    }
    for (const version of [...listed.preferred, ...listed.all]) {
      if (checked.has(version)) continue
      if (known.has(version)) {
        checked.add(version)
        if (matches(doc, known.get(version))) return known.get(version)
        continue
      }
      checked.add(version)
      const found = await inspect({ version })
      if (found) return found
    }
    return null
  }

  async function publishOnce(doc, { commit = null, production = false } = {}) {
    if (doc.unsupported?.length) {
      const err = new Error(`Skill ${doc.name} contains files that are not UTF-8 text: ${doc.unsupported.join(', ')}`)
      err.transient = false
      throw err
    }
    let remote = await find(doc)
    let created = false
    const commitMessage = `Git ${commit || 'unknown'}; sha256 ${doc.hash}; ${doc.path}`

    if (!remote) {
      remote = await once(() =>
        doc.kind === 'skill'
          ? api.skills.createVersion(
              {
                files: doc.files.map(({ path, content }) => ({ path, content })),
                commitMessage,
              },
              OPTIONS,
            )
          : api.prompts.create(
              {
                name: doc.name,
                type: 'text',
                prompt: doc.content,
                config: { source: 'git', path: doc.path, commit, hash: doc.hash },
                labels: production ? ['production'] : [],
                commitMessage,
              },
              OPTIONS,
            ),
      )
      created = true
      versions(doc).set(remote.version, remote)
    }

    if (production && !remote.labels?.includes('production')) {
      const updated = await guard(() =>
        doc.kind === 'skill'
          ? api.skills.setLabels(
              doc.name,
              remote.version,
              {
                labels: [...new Set([...(remote.labels || []).filter((label) => label !== 'latest'), 'production'])],
              },
              OPTIONS,
            )
          : api.promptVersion.update(doc.name, remote.version, { newLabels: ['production'] }, OPTIONS),
      )
      remote = { ...remote, ...(updated || {}), labels: updated?.labels || [...(remote.labels || []), 'production'] }
      for (const [version, other] of versions(doc)) {
        if (version !== remote.version && other.labels?.includes('production')) {
          versions(doc).set(version, { ...other, labels: other.labels.filter((label) => label !== 'production') })
        }
      }
      versions(doc).set(remote.version, remote)
    }

    return { name: doc.name, version: remote.version, created }
  }

  return {
    async publish(doc, options = {}) {
      const { isTransient } = await import('./langfuse.mjs')
      for (let attempt = 0; ; attempt++) {
        try {
          return await publishOnce(doc, options)
        } catch (err) {
          // Search again before retrying a creation whose response may have been lost.
          if (attempt >= 2 || err?.name === 'DisabledError' || /timed out/.test(err?.message || '') || !isTransient(err)) {
            throw err
          }
          await new Promise((resolve) => setTimeout(resolve, (options.retryDelayMs ?? 1000) * (attempt + 1)))
        }
      }
    },
  }
}
