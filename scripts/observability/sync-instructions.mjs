import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { checkSyncEnabled, credentials } from './config.mjs'
import { warn, workspaceRoot } from './common.mjs'
import { captureInstructions } from './instructions.mjs'
import { createGuard, DisabledError } from './export.mjs'
import { createInstructionClient, createInstructionPublisher } from './publish-instructions.mjs'

export async function syncMainInstructions({ env = process.env, client = null, retryDelayMs = 1000 } = {}) {
  if (env.GITHUB_ACTIONS !== 'true' || env.GITHUB_REF !== 'refs/heads/main') {
    throw new Error('Publishing main instructions requires a GitHub Actions run on main')
  }
  const check = () => checkSyncEnabled({ env })
  if (!(await check())) {
    console.log('Langfuse instruction sync is disabled.')
    return { status: 'disabled', published: [] }
  }
  const creds = credentials(env)
  if (!client && (!creds.publicKey || !creds.secretKey)) {
    throw new Error('LANGFUSE_PUBLIC_KEY or LANGFUSE_SECRET_KEY is missing')
  }
  const snapshot = captureInstructions(workspaceRoot(env), env, { production: true })
  const own = !client
  client ||= await createInstructionClient(creds)
  const deadline = Date.now() + 120000
  const publisher = createInstructionPublisher({
    client,
    guard: createGuard({ source: 'eval', env, check, deadline, retryDelayMs }),
    once: createGuard({ source: 'eval', env, check, deadline, retryDelayMs, retries: 0 }),
  })
  const published = []
  let failed = 0
  try {
    for (const doc of snapshot.documents) {
      try {
        const result = await publisher.publish(doc, {
          commit: snapshot.commit,
          production: doc.fromMain,
          retryDelayMs,
        })
        published.push(result)
        console.log(`${doc.name}: version ${result.version} (${result.created ? 'created' : 'reused'})`)
      } catch (err) {
        if (err instanceof DisabledError) return { status: 'disabled', published }
        failed++
        warn(`Could not publish ${doc.name}: ${err?.message || err}`)
        if (/timed out/.test(err?.message || '')) break
      }
    }
  } finally {
    if (own) await client.shutdown()
  }
  return { status: failed ? 'failed' : 'ok', published }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const result = await syncMainInstructions()
    if (result.status === 'failed') process.exitCode = 1
  } catch (err) {
    warn(err?.message || String(err))
    process.exitCode = 1
  }
}
