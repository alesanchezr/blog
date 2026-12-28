import crypto from 'node:crypto'
import { hash } from './common.mjs'

const MAX_BATCH_BYTES = 3 * 1024 * 1024
const MAX_BATCH_SPANS = 100
const MAX_FIELD_BYTES = 1024 * 1024

function bytes(value) {
  return Buffer.byteLength(typeof value === 'string' ? value : JSON.stringify(value) ?? '')
}

function serialize(value) {
  if (value === undefined || value === null) return value
  return typeof value === 'string' ? value : JSON.stringify(value)
}

function splitText(text, limit = MAX_FIELD_BYTES) {
  const chunks = []
  let start = 0
  while (start < text.length) {
    let end = Math.min(text.length, start + limit)
    while (end > start + 1 && Buffer.byteLength(text.slice(start, end)) > limit) {
      end = start + Math.floor((end - start) * 0.8)
    }
    // Avoid splitting a surrogate pair.
    if (end < text.length) {
      const code = text.charCodeAt(end - 1)
      if (code >= 0xd800 && code <= 0xdbff) end--
    }
    chunks.push(text.slice(start, end))
    start = end
  }
  return chunks
}

export function scorePayload(traceId, score, timestamp) {
  return {
    id: `${traceId}-${hash(score.key || score.name, 16)}`,
    traceId,
    name: score.name,
    value: score.value,
    dataType: score.dataType || 'NUMERIC',
    ...(score.comment ? { comment: score.comment } : {}),
    ...(score.source || score.metadata
      ? { metadata: { ...(score.source ? { origin: score.source } : {}), ...(score.advisory ? { advisory: true } : {}), ...(score.metadata || {}) } }
      : {}),
    ...(timestamp ? { timestamp } : {}),
  }
}

function httpStatus(err) {
  return err?.statusCode ?? err?.status ?? err?.code ?? null
}

export function isTransient(err) {
  if (err?.transient !== undefined) return err.transient
  const status = Number(httpStatus(err))
  if (status >= 400 && status < 500 && status !== 408 && status !== 409 && status !== 429) return false
  return true
}

export async function createLangfuseTransport(creds) {
  const [{ NodeSDK }, { LangfuseSpanProcessor }, tracing, { LangfuseClient }, { OTLPTraceExporter }] =
    await Promise.all([
      import('@opentelemetry/sdk-node'),
      import('@langfuse/otel'),
      import('@langfuse/tracing'),
      import('@langfuse/client'),
      import('@opentelemetry/exporter-trace-otlp-http'),
    ])

  let collected = []
  let nextId = null
  const collector = {
    export(spans, callback) {
      collected.push(...spans)
      callback({ code: 0 })
    },
    async forceFlush() {},
    async shutdown() {},
  }
  const processor = new LangfuseSpanProcessor({
    exporter: collector,
    exportMode: 'immediate',
    mediaUploadEnabled: false,
    publicKey: creds.publicKey,
    secretKey: creds.secretKey,
    baseUrl: creds.baseUrl,
  })
  const sdk = new NodeSDK({
    spanProcessors: [processor],
    idGenerator: {
      generateTraceId: () => crypto.randomBytes(16).toString('hex'),
      generateSpanId: () => {
        const id = nextId || crypto.randomBytes(8).toString('hex')
        nextId = null
        return id
      },
    },
    spanLimits: {
      attributeCountLimit: 128,
      attributeValueLengthLimit: Infinity,
    },
  })
  sdk.start()
  // NodeSDK exposes its provider only through this instance field.
  tracing.setLangfuseTracerProvider(sdk._tracerProvider || null)

  const auth = Buffer.from(`${creds.publicKey}:${creds.secretKey}`).toString('base64')
  const remote = new OTLPTraceExporter({
    url: `${creds.baseUrl}/api/public/otel/v1/traces`,
    headers: {
      Authorization: `Basic ${auth}`,
      'x-langfuse-ingestion-version': '4',
    },
    timeoutMillis: 15000,
  })
  const client = new LangfuseClient({
    publicKey: creds.publicKey,
    secretKey: creds.secretKey,
    baseUrl: creds.baseUrl,
    timeout: 15,
  })

  async function prepareTrace(trace) {
    collected = []
    const traceId = await tracing.createTraceId(trace.id)
    const environment = trace.source === 'eval' ? 'evals' : 'agent-task'
    const observations = []

    function create(parent, key, name, type, attrs, start, end) {
      nextId = hash(`${traceId}:${key}`, 16)
      const startDate = new Date(start || trace.startedAt)
      const endDate = new Date(Math.max(startDate.getTime(), new Date(end || start || trace.endedAt).getTime()))

      const clean = { ...attrs }
      const overflow = []
      for (const field of ['input', 'output']) {
        if (clean[field] !== undefined && clean[field] !== null && bytes(clean[field]) > MAX_FIELD_BYTES) {
          const chunks = splitText(serialize(clean[field]))
          clean[field] = `${chunks[0]}\n[Continued in ${chunks.length - 1} additional observations]`
          chunks.slice(1).forEach((chunk, i) => overflow.push({ field, part: i + 2, total: chunks.length, chunk }))
        }
      }
      clean.environment = environment

      const options = { asType: type, startTime: startDate }
      let obs
      if (parent) {
        obs = parent.startObservation(name, clean, options)
      } else {
        options.parentSpanContext = {
          traceId,
          spanId: hash(`${traceId}:parent`, 16),
          traceFlags: 1,
        }
        obs = tracing.startObservation(name, clean, options)
        obs.otelSpan.setAttribute('langfuse.internal.as_root', true)
      }
      obs.otelSpan.setAttributes({
        'langfuse.trace.name': trace.name,
        'session.id': trace.sessionId,
        'langfuse.trace.tags': trace.tags || [],
      })
      for (const field of ['taskId', 'taskType', 'model', 'issue', 'runId', 'commit']) {
        const value = trace.metadata?.[field]
        if (value !== undefined && value !== null) {
          obs.otelSpan.setAttribute(`langfuse.trace.metadata.${field}`, String(value))
        }
      }
      obs.end(endDate)
      observations.push(obs)

      for (const part of overflow) {
        create(
          obs,
          `${key}:${part.field}:${part.part}`,
          `${name}: ${part.field} part ${part.part}/${part.total}`,
          'span',
          { output: part.chunk },
          startDate.toISOString(),
          endDate.toISOString(),
        )
      }
      return obs
    }

    const root = create(
      null,
      'root',
      trace.name,
      'agent',
      {
        input: trace.input,
        output: trace.output,
        metadata: {
          schemaVersion: trace.schemaVersion,
          ...trace.metadata,
          changedFiles: trace.changes?.changedFiles || [],
        },
      },
      trace.startedAt,
      trace.endedAt,
    )

    for (const attempt of trace.attempts) {
      const key = `attempt:${attempt.number}`
      const attemptEnd = Math.max(
        Date.parse(attempt.endedAt),
        ...attempt.validations.map((v) => Date.parse(v.endedAt || v.startedAt || attempt.endedAt)),
      )
      const parent = create(
        root,
        key,
        `Attempt ${attempt.number}`,
        'agent',
        {
          input: attempt.input,
          output: attempt.output,
          metadata: {
            status: attempt.status,
            exitCode: attempt.exitCode,
            validation: attempt.validation,
            timingEstimated: attempt.timingEstimated,
            sessionId: attempt.sessionId,
          },
          ...(attempt.status === 'failed'
            ? { level: 'ERROR', statusMessage: `Agent attempt failed (exit ${attempt.exitCode ?? 'unknown'})` }
            : attempt.status === 'incomplete'
              ? { level: 'WARNING', statusMessage: 'No final result recorded' }
              : {}),
        },
        attempt.startedAt,
        new Date(attemptEnd).toISOString(),
      )

      const usage = attempt.usage
      const usageDetails = {}
      if (usage) {
        const mapping = {
          inputTokens: 'input',
          outputTokens: 'output',
          cacheReadTokens: 'cache_read_input_tokens',
          cacheWriteTokens: 'cache_creation_input_tokens',
        }
        for (const [from, to] of Object.entries(mapping)) {
          if (typeof usage[from] === 'number') usageDetails[to] = usage[from]
        }
      }
      create(
        parent,
        `${key}:usage`,
        'Cursor agent usage',
        'generation',
        {
          model: attempt.model || undefined,
          input: attempt.input,
          output: attempt.output,
          ...(usage ? { usageDetails } : {}),
          metadata: {
            ...(usage ? { reportedUsage: usage } : {}),
            ...(attempt.durationMs != null ? { durationMs: attempt.durationMs } : {}),
          },
        },
        attempt.startedAt,
        attempt.endedAt,
      )

      attempt.thinking.forEach((t, i) => {
        create(parent, `${key}:thinking:${i}`, 'Thinking', 'span', { output: t.text }, t.startedAt, t.endedAt)
      })

      attempt.tools.forEach((tool, i) => {
        const failed =
          tool.output &&
          typeof tool.output === 'object' &&
          (tool.output.error || tool.output.failure || tool.output.rejected)
        create(
          parent,
          `${key}:tool:${i}:${tool.id}`,
          tool.name,
          'tool',
          {
            input: tool.input,
            output: tool.output,
            ...(failed
              ? { level: 'ERROR' }
              : !tool.completed
                ? { level: 'WARNING', statusMessage: 'Tool call did not complete' }
                : {}),
          },
          tool.startedAt,
          tool.endedAt,
        )
      })

      attempt.validations.forEach((v, i) => {
        create(
          parent,
          `${key}:validation:${i}`,
          v.name,
          'guardrail',
          {
            output: { passed: v.passed, log: v.log ?? null },
            ...(v.passed === false ? { level: 'ERROR', statusMessage: `${v.name} failed` } : {}),
          },
          v.startedAt || attempt.endedAt,
          v.endedAt || v.startedAt || attempt.endedAt,
        )
      })
    }

    if (trace.changes) {
      create(
        root,
        'diff',
        'Final changes',
        'span',
        { input: { changedFiles: trace.changes.changedFiles }, output: trace.changes.diff },
        trace.endedAt,
        trace.endedAt,
      )
    }
    if (trace.judge) {
      create(
        root,
        'judge',
        'Jev advisory judge',
        'evaluator',
        {
          output: trace.judge,
          metadata: { advisory: true },
        },
        trace.endedAt,
        trace.endedAt,
      )
    }

    await processor.forceFlush()
    const spans = collected
    collected = []
    if (!spans.length) {
      const err = new Error('Langfuse SDK did not record any spans')
      err.transient = false
      throw err
    }

    const batches = []
    let batch = []
    let size = 0
    for (const span of spans) {
      const spanSize = bytes(span.attributes)
      if (batch.length && (batch.length >= MAX_BATCH_SPANS || size + spanSize > MAX_BATCH_BYTES)) {
        batches.push(batch)
        batch = []
        size = 0
      }
      batch.push(span)
      size += spanSize
    }
    if (batch.length) batches.push(batch)
    return batches
  }

  return {
    prepareTrace,
    async sendSpans(spans) {
      await new Promise((resolve, reject) => {
        remote.export(spans, (result) => {
          if (result.code === 0) resolve()
          else reject(result.error || new Error('Langfuse trace export failed'))
        })
      })
    },
    async sendScores(scores) {
      const result = await client.api.scores.create(scores, { timeoutInSeconds: 15, maxRetries: 0 })
      if (result && result.rejected > 0) {
        const err = new Error(`Langfuse rejected ${result.rejected} scores: ${JSON.stringify(result.errors || [])}`)
        err.transient = false
        throw err
      }
    },
    async getTraceUrl(traceId) {
      return client.getTraceUrl(traceId)
    },
    async close() {
      tracing.setLangfuseTracerProvider(null)
      await sdk.shutdown()
      await remote.shutdown()
      await client.shutdown()
    },
  }
}
