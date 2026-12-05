import { useEffect, useState } from 'preact/hooks'
import { buildWebPageJsonLd } from '../lib/jsonLd.ts'
import { setPageMeta } from '../lib/pageMeta'

type EvalTaskScore = {
  task_id: string
  type: string
  model?: string
  solved: number
  gates_passed: number
  fabricated_facts: number
  reference_distance: number
  attempts: number
  dry_run?: boolean
  rep?: number
  judge?: {
    skipped?: boolean
    editorial_fit?: number | null
    voice_match?: number | null
  }
}

type EvalReport = {
  manifest: {
    run_id: string
    created_at: string
    model: string
    models?: string[]
    cursor_cli_version?: string | null
  }
  summary: {
    total: number
    solved: number
    headline_fitness: number
    mean_reference_distance: number
    mean_attempts: number
    mean_editorial_fit?: number | null
    mean_voice_match?: number | null
    cost: number | null
    time_sec: number | null
    by_model?: Record<string, { total: number; solved: number; headline_fitness: number }>
  }
  tasks: EvalTaskScore[]
}

export function EvalsPage() {
  const [report, setReport] = useState<EvalReport | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const description =
      'Agent quality on this repo’s content conventions — reports from the eval harness.'
    setPageMeta({
      title: 'Evals · Alejandro Sánchez',
      description,
      canonical: 'https://alesanchezr.com/evals',
      jsonLd: buildWebPageJsonLd({
        title: 'Evals',
        description,
        path: '/evals',
      }),
    })
  }, [])

  useEffect(() => {
    let cancelled = false
    fetch('/evals/reports/latest.json')
      .then(async (res) => {
        if (!res.ok) throw new Error(`No eval report yet (${res.status})`)
        return res.json() as Promise<EvalReport>
      })
      .then((data) => {
        if (!cancelled) setReport(data)
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message || 'Failed to load eval report')
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <article class="detail-page evals-page">
      <p class="detail-back">
        <a href="/">← home</a>
      </p>
      <header class="detail-header">
        <h1>Evals</h1>
        <p class="detail-deck">
          Agent quality on this repo&apos;s content conventions — not a general coding
          benchmark. Reports are produced by <code>npm run eval</code> and committed under{' '}
          <code>public/evals/reports/</code>.
        </p>
      </header>

      {error ? (
        <p class="detail-body" role="alert">
          {error}. Run a dry eval locally (<code>npm run eval -- --dry-run</code>) or wait for
          an Actions eval run.
        </p>
      ) : null}

      {!error && !report ? (
        <p class="detail-body" role="status">
          Loading latest report…
        </p>
      ) : null}

      {report ? (
        <>
          <section class="evals-summary">
            <h2>Latest run</h2>
            <p>
              <code>{report.manifest.run_id}</code> · model
              {report.manifest.models && report.manifest.models.length > 1
                ? 's'
                : ''}{' '}
              <strong>{report.manifest.model}</strong> ·{' '}
              {new Date(report.manifest.created_at).toLocaleString()}
            </p>
            <p>
              Headline fitness (solved with zero fabricated facts):{' '}
              <strong>{(report.summary.headline_fitness * 100).toFixed(1)}%</strong>
              {' · '}
              {report.summary.solved}/{report.summary.total} task rows solved
            </p>
            {report.summary.by_model &&
            Object.keys(report.summary.by_model).length > 1 ? (
              <ul>
                {Object.entries(report.summary.by_model).map(([m, s]) => (
                  <li key={m}>
                    <code>{m}</code>: {(s.headline_fitness * 100).toFixed(1)}% ·{' '}
                    {s.solved}/{s.total}
                  </li>
                ))}
              </ul>
            ) : null}
            {report.summary.mean_editorial_fit != null ||
            report.summary.mean_voice_match != null ? (
              <p>
                Judge (advisory, not in fitness): editorial{' '}
                {report.summary.mean_editorial_fit ?? '—'} · voice{' '}
                {report.summary.mean_voice_match ?? '—'}
              </p>
            ) : null}
            {report.tasks.some((t) => t.dry_run) ? (
              <p class="evals-note">
                This report includes dry-run rows (gates only, no Cursor agent edits).
              </p>
            ) : null}
          </section>

          <section class="evals-table-wrap">
            <h2>Per task</h2>
            <table class="evals-table">
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Task</th>
                  <th>Type</th>
                  <th>Solved</th>
                  <th>Gates</th>
                  <th>Fab</th>
                  <th>Ed</th>
                  <th>Voice</th>
                  <th>Attempts</th>
                </tr>
              </thead>
              <tbody>
                {report.tasks.map((t) => (
                  <tr key={`${t.model || 'default'}-${t.task_id}-${t.rep || 1}`}>
                    <td>
                      <code>{t.model || report.manifest.model}</code>
                    </td>
                    <td>
                      <code>{t.task_id}</code>
                    </td>
                    <td>{t.type}</td>
                    <td>{t.solved ? 'yes' : 'no'}</td>
                    <td>{t.gates_passed}/5</td>
                    <td>{t.fabricated_facts}</td>
                    <td>{t.judge?.editorial_fit ?? '—'}</td>
                    <td>{t.judge?.voice_match ?? '—'}</td>
                    <td>{t.attempts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section class="evals-limits">
            <h2>Limits</h2>
            <p>
              Sixteen tasks from one repo will not rank agents in general. Compare runs with{' '}
              <code>npm run eval:compare</code>. Trap tasks must stay at 100% no-fabrication for
              any agent allowed to open PRs here.
            </p>
          </section>
        </>
      ) : null}
    </article>
  )
}
