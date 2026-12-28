export const TIMELINE_VERSION = 1

function ms(value) {
  if (value == null || value === '') return null
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null
  const n = Number(value)
  if (Number.isFinite(n) && n > 0) return n
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : null
}

function iso(value) {
  return new Date(value).toISOString()
}

function omit(object, keys) {
  return Object.fromEntries(Object.entries(object || {}).filter(([key]) => !keys.includes(key)))
}

function hasId(value) {
  return value !== undefined && value !== null && value !== ''
}

function textOf(message) {
  if (!message) return null
  if (typeof message === 'string') return message
  if (Array.isArray(message.content)) {
    return message.content
      .map((part) => (typeof part === 'string' ? part : part?.text ?? JSON.stringify(part)))
      .join('')
  }
  return JSON.stringify(message)
}

export function parseTimelineRecords(text) {
  const records = []
  String(text || '').split('\n').forEach((line, index) => {
    if (!line.trim()) return
    let event = null
    try {
      const value = JSON.parse(line)
      if (value && typeof value === 'object' && !Array.isArray(value)) event = value
    } catch {
      // Preserve stderr and truncated output as plain text.
    }
    records.push({
      line: index + 1,
      event,
      ...(event ? {} : { text: line }),
    })
  })
  return records
}

/** Assign plain-text lines to the attempts already identified by the legacy splitter. */
export function splitAgentTimeline(records, groups) {
  if (!groups.length) return records.length ? [records] : []
  const output = groups.map(() => [])

  // The caller parses the same records; match by position when objects differ.
  const jsonCount = records.filter((r) => r.event).length
  const grouped = groups.flatMap((group, index) => group.map(() => index))
  if (jsonCount !== grouped.length) throw new Error('Timeline events do not match agent attempts')
  const recordOwners = []
  let j = 0
  for (const record of records) recordOwners.push(record.event ? grouped[j++] : null)

  const next = new Array(records.length).fill(null)
  let following = null
  for (let i = records.length - 1; i >= 0; i--) {
    if (recordOwners[i] != null) following = recordOwners[i]
    next[i] = following
  }

  let previous = null
  records.forEach((record, i) => {
    if (record.event) {
      previous = recordOwners[i]
      output[previous].push(record)
    } else if (previous == null) {
      output[next[i] ?? 0].push(record)
    } else if (next[i] != null && next[i] !== previous) {
      // The agent runner writes each attempt's stderr before appending its stdout.
      output[next[i]].push(record)
    } else {
      output[previous].push(record)
    }
  })
  return output
}

function toolEntry(event) {
  if (!event.tool_call || typeof event.tool_call !== 'object') return null
  const entry = Object.entries(event.tool_call).find(
    ([name, value]) => name.endsWith('ToolCall') && value && typeof value === 'object' && !Array.isArray(value),
  )
  return entry || null
}

export function buildTimeline(sourceRecords, attempt) {
  const records = sourceRecords.map((record, index) => ({ ...record, sequence: index + 1 }))
  const attemptStart = ms(attempt.startedAt) || Date.now()

  let previous = attemptStart
  const estimates = records.map((record) => {
    const e = record.event
    const time =
      ms(e?.timestamp_ms) ||
      (e?.type === 'tool_call'
        ? ms(e.subtype === 'completed' ? e.tool_call?.completedAtMs : e.tool_call?.startedAtMs)
        : null)
    const estimate = previous
    if (time) previous = time
    return estimate
  })

  function point(record, override = null) {
    const time = ms(override) || ms(record.event?.timestamp_ms)
    return time
      ? { time, reported: true }
      : { time: estimates[record.sequence - 1], reported: false }
  }

  const timeline = []
  const calls = new Map()
  const tools = new Map()
  let pendingThinking = []
  let openThinking = null

  function node(record, kind, name, start = point(record)) {
    return {
      id: String(record.sequence),
      kind,
      name,
      sequence: record.sequence,
      sequences: [record.sequence],
      lines: [record.line],
      source: record.event?.type === 'harness' ? 'workflow' : 'cursor',
      start,
      end: start,
      metadata: {},
    }
  }

  function append(target, record, end = point(record)) {
    target.sequences.push(record.sequence)
    target.lines.push(record.line)
    target.end = end
  }

  function addEvent(record) {
    const e = record.event
    const workflow = e?.type === 'harness'
    const name = !e ? 'Plain text output' : workflow ? 'Workflow event' : 'Cursor event'
    const event = node(record, 'event', name)
    event.output = e || record.text
    if (e) {
      event.metadata.eventType = e.type ?? null
      if (e.subtype != null) event.metadata.eventSubtype = e.subtype
      if (hasId(e.model_call_id)) event.metadata.modelCallId = e.model_call_id
      if (e.type === 'retry' || (e.type === 'connection' && e.subtype === 'reconnecting')) {
        event.level = 'WARNING'
      }
      if (e.type === 'result' && e.is_error) event.level = 'ERROR'
    } else {
      event.metadata.eventType = 'plain_text'
    }
    timeline.push(event)
    return event
  }

  function modelCall(record, modelCallId) {
    const grouped = hasId(modelCallId)
    let call = grouped ? calls.get(modelCallId) : null
    if (!call) {
      call = node(record, 'model_call', 'Cursor model call')
      call.id = `model:${record.sequence}`
      call.sequences = []
      call.lines = []
      call.children = []
      call.modelCallId = grouped ? modelCallId : null
      call.metadata.modelCallId = call.modelCallId
      call.metadata.grouping = grouped ? 'model_call_id' : 'unidentified_assistant_message'
      if (grouped) calls.set(modelCallId, call)
      const firstThinking = pendingThinking[0]
      if (firstThinking) {
        call.sequence = firstThinking.sequence
        timeline.splice(timeline.indexOf(firstThinking), 0, call)
      } else {
        timeline.push(call)
      }
    }
    for (const thinking of pendingThinking) {
      timeline.splice(timeline.indexOf(thinking), 1)
      thinking.metadata.association = 'inferred'
      thinking.metadata.modelCallId = call.modelCallId
      call.children.push(thinking)
    }
    pendingThinking = []
    return call
  }

  function leaveThinking() {
    for (const thinking of pendingThinking) thinking.metadata.association = 'none'
    pendingThinking = []
  }

  function context(record, entryName, tool) {
    const e = record.event
    const call = e.tool_call[entryName]
    const details = {
      sequence: record.sequence,
      ...omit(e, ['tool_call']),
      tool_call: {
        ...omit(e.tool_call, [entryName]),
        [entryName]: omit(call, ['args', 'result']),
      },
    }
    // Keep any differing arguments or results reported by another event for this tool.
    if (tool && e.subtype === 'completed') {
      if (call.args !== undefined && JSON.stringify(call.args) !== JSON.stringify(tool.input)) {
        details.tool_call[entryName].args = call.args
      }
    }
    if (tool && e.subtype === 'started' && call.result !== undefined) {
      details.tool_call[entryName].result = call.result
    }
    return details
  }

  for (const record of records) {
    const e = record.event
    if (!e) {
      openThinking = null
      addEvent(record)
      continue
    }

    if (
      e.type === 'thinking' &&
      ((e.subtype === 'delta' && (typeof e.text === 'string' || e.text == null)) || e.subtype === 'completed')
    ) {
      const extra = omit(e, ['type', 'subtype', 'text', 'timestamp_ms', 'session_id'])
      if (e.subtype === 'delta') {
        if (!openThinking) {
          openThinking = node(record, 'thinking', 'Thinking')
          openThinking.output = ''
          openThinking.completed = false
          timeline.push(openThinking)
          pendingThinking.push(openThinking)
        } else {
          append(openThinking, record)
        }
        openThinking.output += e.text || ''
      } else {
        if (!openThinking) {
          openThinking = node(record, 'thinking', 'Thinking')
          openThinking.output = ''
          timeline.push(openThinking)
          pendingThinking.push(openThinking)
        } else {
          append(openThinking, record)
        }
        openThinking.completed = true
      }
      const target = openThinking
      if (Object.keys(extra).length || (e.subtype === 'completed' && e.text !== undefined)) {
        target.metadata.additionalContext ||= []
        target.metadata.additionalContext.push({
          sequence: record.sequence,
          ...extra,
          ...(e.subtype === 'completed' && e.text !== undefined ? { text: e.text } : {}),
        })
      }
      if (e.subtype === 'completed') openThinking = null
      continue
    }

    openThinking = null

    if (e.type === 'assistant') {
      const call = modelCall(record, e.model_call_id)
      const message = node(record, 'assistant', 'Assistant message')
      message.output = textOf(e.message)
      message.metadata.modelCallId = hasId(e.model_call_id) ? e.model_call_id : null
      const extra = omit(e, ['type', 'message', 'timestamp_ms', 'session_id', 'model_call_id'])
      if (Object.keys(extra).length) message.metadata.additionalContext = extra
      const m = e.message
      const simple =
        typeof m === 'string' ||
        (m &&
          Array.isArray(m.content) &&
          Object.keys(m).every((key) => key === 'role' || key === 'content') &&
          m.content.every(
            (part) =>
              typeof part === 'string' ||
              (part &&
                typeof part.text === 'string' &&
                Object.keys(part).every((key) => key === 'type' || key === 'text') &&
                (part.type === undefined || part.type === 'text')),
          ))
      if (!simple) message.metadata.originalMessage = m ?? null
      call.children.push(message)
      continue
    }

    const entry = e.type === 'tool_call' ? toolEntry(e) : null
    if (entry && (e.subtype === 'started' || e.subtype === 'completed')) {
      const [entryName, callData] = entry
      const name = entryName.replace(/ToolCall$/, '')
      const rawId = hasId(e.call_id) ? e.call_id : hasId(e.tool_call.toolCallId) ? e.tool_call.toolCallId : null
      let tool = rawId != null ? tools.get(rawId) : null
      if (rawId == null && e.subtype === 'completed') {
        tool = [...tools.values()].reverse().find((t) => !t.hasCallId && !t.completed && t.name === name) || null
      }

      if ((e.subtype === 'started' && tool) || (e.subtype === 'completed' && tool?.completed)) {
        addEvent(record)
        continue
      }

      if (!tool) {
        const start = point(record, e.tool_call.startedAtMs)
        if (e.subtype === 'completed' && !ms(e.tool_call.startedAtMs)) start.reported = false
        tool = node(record, 'tool', name, start)
        tool.callId = rawId
        tool.hasCallId = rawId != null
        tool.input = callData.args ?? null
        tool.output = null
        tool.completed = false
        tool.modelCallId = hasId(e.model_call_id) ? e.model_call_id : null
        tool.metadata = {
          callId: rawId,
          modelCallId: tool.modelCallId,
          cursorEvents: [context(record, entryName, e.subtype === 'started' ? tool : null)],
        }
        tools.set(rawId ?? `missing:${record.sequence}`, tool)
        if (hasId(tool.modelCallId)) {
          modelCall(record, tool.modelCallId).children.push(tool)
        } else {
          leaveThinking()
          timeline.push(tool)
        }
      } else {
        append(tool, record)
        tool.metadata.cursorEvents.push(context(record, entryName, tool))
        if (tool.input == null && callData.args !== undefined) tool.input = callData.args
      }

      if (e.subtype === 'completed') {
        tool.completed = true
        tool.output = callData.result ?? null
        if (!tool.start.reported && ms(e.tool_call.startedAtMs)) {
          tool.start = { time: ms(e.tool_call.startedAtMs), reported: true }
        }
        tool.end = point(record, e.tool_call.completedAtMs)
      } else {
        tool.end = { time: ms(attempt.endedAt) || tool.start.time, reported: false }
      }
      continue
    }

    if (
      e.type === 'result' ||
      e.type === 'harness' ||
      e.type === 'user' ||
      (e.type === 'system' && e.subtype === 'init')
    ) {
      leaveThinking()
    }
    addEvent(record)
  }
  leaveThinking()

  function finish(item) {
    if (item.kind === 'model_call') {
      item.children.sort((a, b) => a.sequence - b.sequence)
      item.children.forEach(finish)
      const starts = item.children.map((child) => child.start)
      const ends = item.children.map((child) => child.end)
      const start = starts.reduce((a, b) => (b.time < a.time ? b : a))
      const end = ends.reduce((a, b) => (b.time > a.time ? b : a))
      item.start = start
      item.end = end
      const messages = item.children.filter((child) => child.kind === 'assistant').map((child) => child.output)
      const requested = item.children
        .filter((child) => child.kind === 'tool')
        .map((child) => ({ id: child.callId, name: child.name, input: child.input }))
      if (messages.length === 1 && !requested.length) item.output = messages[0]
      else if (messages.length || requested.length) {
        item.output = {
          ...(messages.length ? { messages } : {}),
          ...(requested.length ? { toolCalls: requested } : {}),
        }
      }
    }
    return item
  }

  function serialize(item, isFirst = false) {
    const { start, end, children, modelCallId, hasCallId, callId, ...rest } = item
    const endTime = Math.max(start.time, end.time)
    const timingEstimated =
      item.kind === 'model_call'
        ? children.some((child) => child.timingEstimated)
        : !start.reported || !end.reported || end.time < start.time
    const result = {
      ...rest,
      startedAt: iso(start.time),
      endedAt: iso(endTime),
      startTiming: start.reported ? 'reported' : 'estimated',
      endTiming: end.reported && end.time >= start.time ? 'reported' : 'estimated',
      timingEstimated,
    }
    if (item.kind === 'model_call') {
      if (isFirst && attempt.input != null) result.input = attempt.input
      result.children = children
    }
    return result
  }

  // Serialize children before computing parent timing flags.
  function convert(item, first = false) {
    if (item.children) item.children = item.children.map((child) => convert(child))
    return serialize(item, first)
  }

  timeline.sort((a, b) => a.sequence - b.sequence)
  timeline.forEach(finish)
  let first = true
  return timeline.map((item) => {
    const isFirst = item.kind === 'model_call' && first
    if (isFirst) first = false
    return convert(item, isFirst)
  })
}

export function withoutTimeline(trace) {
  const { timelineVersion, instructions, originalRoot, ...rest } = trace
  return {
    ...rest,
    ...(originalRoot || {}),
    attempts: (trace.attempts || []).map(
      ({ timeline, timelineEventCount, instructionHashes, finalInstructionHashes, ...attempt }) => attempt,
    ),
  }
}

export function toPhaseOneTimeline(trace) {
  if (trace.timelineVersion !== 2) return trace
  const { instructions, originalRoot, ...rest } = trace
  return {
    ...rest,
    ...(originalRoot || {}),
    timelineVersion: 1,
    attempts: (trace.attempts || []).map(({ instructionHashes, finalInstructionHashes, ...attempt }) => attempt),
  }
}
