#!/usr/bin/env bash
# Run Cursor headless on a content task, retry on validator failures, save NDJSON trace.
# Usage: run-agent-task.sh <prompt-file> <trace-file> [max-attempts]
set -euo pipefail

PROMPT_FILE="${1:?prompt file required}"
TRACE_FILE="${2:?trace file required}"
MAX_ATTEMPTS="${3:-3}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ -z "${CURSOR_API_KEY:-}" ]]; then
  echo "CURSOR_API_KEY is not set" >&2
  exit 1
fi

# Prefer `agent`, fall back to `cursor-agent` (install path varies).
AGENT_BIN=""
if command -v agent >/dev/null 2>&1; then
  AGENT_BIN=agent
elif command -v cursor-agent >/dev/null 2>&1; then
  AGENT_BIN=cursor-agent
else
  echo "Neither agent nor cursor-agent found in PATH" >&2
  exit 1
fi

mkdir -p "$(dirname "$TRACE_FILE")"
: >"$TRACE_FILE"

run_agent() {
  local prompt="$1"
  local attempt="$2"
  local tmp_trace
  tmp_trace="$(mktemp)"

  echo "::group::Agent attempt ${attempt}"
  # Known issue: headless agent can hang after finishing in Actions.
  # timeout + stream-json; we also stop reading once a result event appears.
  set +e
  # shellcheck disable=SC2086
  timeout --signal=TERM --kill-after=30s 15m \
    "$AGENT_BIN" -p --force --trust --output-format stream-json \
    ${CURSOR_MODEL:+--model "$CURSOR_MODEL"} \
    "$prompt" \
    >"$tmp_trace" 2> >(tee -a "$TRACE_FILE" >&2)
  local status=$?
  set -e

  cat "$tmp_trace" >>"$TRACE_FILE"
  # Append a harness marker
  printf '{"type":"harness","event":"attempt_end","attempt":%s,"exit":%s}\n' \
    "$attempt" "$status" >>"$TRACE_FILE"

  # Exit 124 = timeout; treat as soft failure and continue to validate whatever landed.
  if [[ "$status" -eq 124 ]]; then
    echo "::warning::Agent timed out on attempt ${attempt}; validating workspace anyway"
  elif [[ "$status" -ne 0 ]]; then
    echo "::warning::Agent exited ${status} on attempt ${attempt}"
  fi
  echo "::endgroup::"
  rm -f "$tmp_trace"
}

validate() {
  set +e
  npm run validate:content >"/tmp/validate-out.txt" 2>&1
  local status=$?
  set -e
  cat /tmp/validate-out.txt
  return "$status"
}

BASE_PROMPT="$(cat "$PROMPT_FILE")"
FEEDBACK=""

for attempt in $(seq 1 "$MAX_ATTEMPTS"); do
  if [[ -n "$FEEDBACK" ]]; then
    PROMPT="${BASE_PROMPT}

---
Previous attempt failed the content validator. Fix ONLY what the errors require.
Do not invent facts. Put new metrics in facts.yml with source + as_of, or use draft: true.
Validator output:
${FEEDBACK}"
  else
    PROMPT="$BASE_PROMPT"
  fi

  run_agent "$PROMPT" "$attempt"

  if validate; then
    echo "validate-content: ok after attempt ${attempt}"
    printf '{"type":"harness","event":"gates_passed","attempt":%s}\n' "$attempt" >>"$TRACE_FILE"
    exit 0
  fi

  FEEDBACK="$(cat /tmp/validate-out.txt)"
  printf '{"type":"harness","event":"gate_failed","attempt":%s}\n' "$attempt" >>"$TRACE_FILE"
done

echo "Agent failed validation after ${MAX_ATTEMPTS} attempts" >&2
exit 1
