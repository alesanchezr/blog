import path from 'node:path'
import { checkEnabled, credentials } from './config.mjs'
import { now, readJson, warn, writeJson } from './common.mjs'
import { toPhaseOneTimeline, withoutTimeline } from './timeline.mjs'

/** Return the format of an upload that may already have reached Langfuse. */
export function uploadedTimelineVersion(entry) {
  if (!entry) return null
  if (entry.timelineVersion !== undefined) return entry.timelineVersion
  if (entry.uploadNotStarted) return null
  if (
    entry.batches?.length ||
    entry.traceComplete ||
    entry.complete ||
    entry.scores?.length ||
    entry.error
  ) {
    return 0
  }
  return null
}

export function traceForVersion(trace, version) {
  if (version === 0 && trace.timelineVersion) return withoutTimeline(trace)
  if (version === 1 && trace.timelineVersion === 2) return toPhaseOneTimeline(trace)
  return trace
}

export class DisabledError extends Error {
  constructor() {
    super('Langfuse export is disabled')
    this.name = 'DisabledError'
  }
}

export function createGuard({
  source,
  env = process.env,
  check = () => checkEnabled(source, { env }),
  deadline = Date.now() + 120000,
  retryDelayMs = 1000,
  retries = 2,
}) {
  return async function guarded(operation) {
    for (let attempt = 0; ; attempt++) {
      if (Date.now() >= deadline) throw new Error('Langfuse export timed out')
      if (!(await check())) throw new DisabledError()
      let timer
      try {
        const remaining = Math.max(1, deadline - Date.now())
        return await Promise.race([
          Promise.resolve().then(operation),
          new Promise((_, reject) => {
            timer = setTimeout(() => {
              const err = new Error('Langfuse export timed out')
              err.transient = false
              reject(err)
            }, remaining)
          }),
        ])
      } catch (err) {
        const { isTransient } = await import('./langfuse.mjs')
        if (err instanceof DisabledError || attempt >= retries || !isTransient(err)) throw err
        const delay = retryDelayMs * (attempt + 1)
        if (Date.now() + delay >= deadline) throw err
        await new Promise((resolve) => setTimeout(resolve, delay))
      } finally {
        clearTimeout(timer)
      }
    }
  }
}

export async function exportTraces({
  traces,
  ledgerFile,
  source,
  env = process.env,
  transport = null,
  check = () => checkEnabled(source, { env }),
  retryDelayMs = 1000,
  timeoutMs = 120000,
}) {
  const ledger = readJson(ledgerFile, { schemaVersion: 1, traces: {} }) || { schemaVersion: 1, traces: {} }
  ledger.traces ||= {}
  const save = () => writeJson(ledgerFile, ledger)
  const result = { status: 'ok', exported: 0, skipped: 0, failed: 0, traces: [] }

  if (!(await check())) return { ...result, status: 'disabled' }

  const creds = credentials(env)
  if (!transport && (!creds.publicKey || !creds.secretKey)) {
    warn('LANGFUSE_PUBLIC_KEY or LANGFUSE_SECRET_KEY is missing; skipping upload.')
    return { ...result, status: 'failed', failed: traces.length }
  }

  let ownTransport = false
  const deadline = Date.now() + timeoutMs
  const guard = createGuard({ source, env, check, deadline, retryDelayMs })
  let publisher = null
  try {
    if (!transport) {
      const { createLangfuseTransport } = await import('./langfuse.mjs')
      transport = await createLangfuseTransport(creds)
      ownTransport = true
    }
    const { scorePayload } = await import('./langfuse.mjs')

    for (const originalTrace of traces) {
      let trace = originalTrace
      const entry = (ledger.traces[trace.traceId] ||= {
        id: trace.id,
        batches: [],
        scores: [],
        complete: false,
      })
      if (entry.complete) {
        result.skipped++
        result.traces.push({ traceId: trace.traceId, url: entry.url || null })
        continue
      }
      const previousUploadVersion = uploadedTimelineVersion(entry)
      try {
        if (!entry.traceComplete) {
          const previousVersion = previousUploadVersion
          if (previousVersion !== null) trace = traceForVersion(trace, previousVersion)
          if (previousVersion && trace.timelineVersion !== previousVersion) {
            throw Object.assign(new Error('Cannot resume a timeline upload without its saved timeline'), { transient: false })
          }
          if (trace.timelineVersion === 2 && trace.instructions) {
            if (entry.instructionVersions) {
              trace = { ...trace, instructions: { ...trace.instructions, versions: entry.instructionVersions } }
            } else if (previousVersion === null && transport.instructionClient) {
              const { createInstructionPublisher } = await import('./publish-instructions.mjs')
              const { mainCommit, matchesCommit } = await import('./instructions.mjs')
              const { workspaceRoot } = await import('./common.mjs')
              publisher ||= createInstructionPublisher({
                client: transport.instructionClient,
                guard,
                once: createGuard({ source, env, check, deadline, retryDelayMs, retries: 0 }),
              })
              const root = workspaceRoot(env)
              let currentMain = null
              if (trace.instructions.documents.some((doc) => doc.fromMain)) currentMain = mainCommit(root, env)
              const versions = {}
              let unavailable = false
              for (const doc of trace.instructions.documents) {
                const key = `${doc.kind}:${doc.name}`
                try {
                  if (unavailable) throw new Error('Langfuse instruction publishing is unavailable')
                  let production = Boolean(doc.fromMain && currentMain)
                  if (production) {
                    production =
                      doc.kind === 'skill'
                        ? doc.files.every((file) => matchesCommit(root, currentMain, `${doc.path}/${file.path}`, file.hash))
                        : matchesCommit(root, currentMain, doc.path, doc.hash)
                  }
                  const published = await publisher.publish(doc, {
                    commit: trace.instructions.commit || trace.metadata?.commit || null,
                    production,
                    retryDelayMs,
                  })
                  versions[key] = published.version
                } catch (err) {
                  if (err instanceof DisabledError) throw err
                  if (/Langfuse export timed out/.test(err?.message || '')) throw err
                  versions[key] = null
                  if (!unavailable) warn(`Could not publish ${doc.name}: ${err?.message || err}`)
                  // Avoid repeating requests when Langfuse is unavailable or rejects the credentials.
                  const code = Number(err?.statusCode ?? err?.status ?? 0)
                  if (!code || code === 401 || code === 403 || code >= 500 || code === 429) {
                    if (!doc.unsupported?.length) unavailable = true
                  }
                }
              }
              entry.instructionVersions = versions
              save()
              trace = { ...trace, instructions: { ...trace.instructions, versions } }
            }
          }
          const batches = await transport.prepareTrace(trace)
          for (let i = 0; i < batches.length; i++) {
            if (entry.batches.includes(i)) continue
            // Save the format before sending, in case the request succeeds but its response is lost.
            if (entry.timelineVersion === undefined) {
              entry.timelineVersion = trace.timelineVersion || 0
              save()
            }
            await guard(() => transport.sendSpans(batches[i]))
            entry.batches.push(i)
            save()
          }
          entry.traceComplete = true
          save()
        }

        const pending = (trace.scores || [])
          .map((score) => scorePayload(trace.traceId, score, trace.endedAt))
          .filter((score) => !entry.scores.includes(score.id))
        for (let i = 0; i < pending.length; i += 50) {
          const batch = pending.slice(i, i + 50)
          await guard(() => transport.sendScores(batch))
          entry.scores.push(...batch.map((s) => s.id))
          save()
        }

        entry.complete = true
        entry.exportedAt = now()
        delete entry.error
        save()
        result.exported++

        if (!entry.url) {
          try {
            entry.url = await transport.getTraceUrl(trace.traceId)
            save()
          } catch (err) {
            warn(`Could not retrieve trace URL: ${err.message}`)
          }
        }
        result.traces.push({ traceId: trace.traceId, url: entry.url || null })
      } catch (err) {
        if (err instanceof DisabledError) {
          result.status = 'disabled'
          break
        }
        entry.error = err?.message || String(err)
        if (previousUploadVersion === null && entry.timelineVersion === undefined) {
          entry.uploadNotStarted = true
        }
        save()
        result.failed++
        result.status = 'failed'
        warn(`Export of ${trace.name} failed: ${entry.error}`)
        if (/timed out/.test(entry.error)) break
      }
    }
  } catch (err) {
    result.status = 'failed'
    result.failed++
    warn(err?.message || String(err))
  } finally {
    if (ownTransport && transport) {
      try {
        await Promise.race([
          transport.close(),
          new Promise((resolve) => setTimeout(resolve, 3000).unref()),
        ])
      } catch (err) {
        warn(`Could not close Langfuse client: ${err.message}`)
      }
    }
  }
  return result
}

export function ledgerPath(dir) {
  return path.join(dir, 'ledger.json')
}
