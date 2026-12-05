/** Latest main-branch CI run for the public GitHub Actions workflow. */

export const CI_OWNER = 'alesanchezr'
export const CI_REPO = 'blog'
export const CI_WORKFLOW = 'ci.yml'
export const CI_BRANCH = 'main'

export const CI_WORKFLOW_URL =
  `https://github.com/${CI_OWNER}/${CI_REPO}/actions/workflows/${CI_WORKFLOW}?query=branch%3A${CI_BRANCH}`

const CI_RUNS_API =
  `https://api.github.com/repos/${CI_OWNER}/${CI_REPO}/actions/workflows/${CI_WORKFLOW}/runs?per_page=1&branch=${CI_BRANCH}`

export type CiTone = 'success' | 'pending' | 'failure'

export type CiStatusInfo = {
  tone: CiTone
  label: string
  dateLabel: string
  href: string
  poll: boolean
}

type WorkflowRun = {
  status?: string
  conclusion?: string | null
  html_url?: string
  updated_at?: string
  run_started_at?: string
}

type WorkflowRunsResponse = {
  workflow_runs?: WorkflowRun[]
}

const PENDING_STATUSES = new Set([
  'queued',
  'in_progress',
  'waiting',
  'requested',
  'pending',
])

const FAILURE_CONCLUSIONS = new Set([
  'failure',
  'timed_out',
  'cancelled',
  'action_required',
  'startup_failure',
])

export function formatCiDate(iso: string, now = new Date()): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''

  const sameYear = date.getFullYear() === now.getFullYear()
  const datePart = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(date)
  const timePart = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)

  return `${datePart} · ${timePart}`
}

export function mapWorkflowRun(
  run: WorkflowRun,
  now = new Date()
): CiStatusInfo | null {
  const href =
    typeof run.html_url === 'string' && run.html_url
      ? run.html_url
      : CI_WORKFLOW_URL

  const status = run.status ?? ''
  const conclusion = run.conclusion ?? ''
  const stamp =
    (PENDING_STATUSES.has(status)
      ? run.run_started_at
      : run.updated_at) ||
    run.updated_at ||
    run.run_started_at ||
    ''
  const dateLabel = stamp ? formatCiDate(stamp, now) : ''

  if (PENDING_STATUSES.has(status)) {
    return {
      tone: 'pending',
      label: 'CI in progress',
      dateLabel,
      href,
      poll: true,
    }
  }

  if (status === 'completed' && conclusion === 'success') {
    return {
      tone: 'success',
      label: 'CI passed',
      dateLabel,
      href,
      poll: false,
    }
  }

  if (status === 'completed' && FAILURE_CONCLUSIONS.has(conclusion)) {
    return {
      tone: 'failure',
      label: conclusion === 'cancelled' ? 'CI cancelled' : 'CI failed',
      dateLabel,
      href,
      poll: false,
    }
  }

  return null
}

export async function fetchCiStatus(
  fetchImpl: typeof fetch = fetch
): Promise<CiStatusInfo | null> {
  const res = await fetchImpl(CI_RUNS_API, {
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  })
  if (!res.ok) return null

  const body = (await res.json()) as WorkflowRunsResponse
  const run = body.workflow_runs?.[0]
  if (!run) return null
  return mapWorkflowRun(run)
}
