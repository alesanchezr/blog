import { useEffect, useState } from 'preact/hooks'
import {
  CI_WORKFLOW_URL,
  fetchCiStatus,
  type CiStatusInfo,
} from '../lib/ciStatus'

const POLL_MS = 20_000

export function CiStatus() {
  const [info, setInfo] = useState<CiStatusInfo | null>(null)

  useEffect(() => {
    let cancelled = false
    let pollTimer = 0
    let startTimer = 0

    const schedulePoll = (delay: number) => {
      pollTimer = window.setTimeout(() => {
        void load()
      }, delay)
    }

    async function load() {
      try {
        const next = await fetchCiStatus()
        if (cancelled) return
        setInfo(next)
        if (next?.poll) {
          window.clearTimeout(pollTimer)
          schedulePoll(POLL_MS)
        }
      } catch {
        if (!cancelled) setInfo(null)
      }
    }

    // Keep the GitHub fetch off the first paint / LCP path.
    startTimer = window.setTimeout(() => {
      void load()
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(startTimer)
      window.clearTimeout(pollTimer)
    }
  }, [])

  if (!info) return null

  const title = info.dateLabel
    ? `${info.label} · ${info.dateLabel}. Open GitHub Actions run.`
    : `${info.label}. Open GitHub Actions run.`

  return (
    <a
      class={`ci-status ci-status--${info.tone}`}
      href={info.href || CI_WORKFLOW_URL}
      target="_blank"
      rel="noopener noreferrer"
      title={title}
      aria-label={title}
    >
      <span class="ci-status__dot" aria-hidden="true" />
      {info.dateLabel ? (
        <span class="ci-status__date">{info.dateLabel}</span>
      ) : null}
    </a>
  )
}
