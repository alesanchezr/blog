import { describe, expect, it } from 'vitest'
import { formatCiDate, mapWorkflowRun } from './ciStatus'

describe('formatCiDate', () => {
  it('formats month day and time in the same year', () => {
    const now = new Date('2026-12-05T18:00:00Z')
    const label = formatCiDate('2026-12-05T05:38:20Z', now)
    expect(label).toMatch(/^Dec 5 · /)
  })

  it('includes year when different', () => {
    const now = new Date('2026-12-05T18:00:00Z')
    const label = formatCiDate('2025-06-01T12:00:00Z', now)
    expect(label).toMatch(/2025/)
  })
})

describe('mapWorkflowRun', () => {
  const now = new Date('2026-12-05T18:00:00Z')

  it('maps in-progress runs to pending and polls', () => {
    const info = mapWorkflowRun(
      {
        status: 'in_progress',
        conclusion: null,
        html_url: 'https://github.com/alesanchezr/blog/actions/runs/1',
        run_started_at: '2026-12-05T05:37:47Z',
        updated_at: '2026-12-05T05:37:47Z',
      },
      now
    )
    expect(info?.tone).toBe('pending')
    expect(info?.poll).toBe(true)
    expect(info?.href).toContain('/actions/runs/1')
  })

  it('maps successful runs to success', () => {
    const info = mapWorkflowRun(
      {
        status: 'completed',
        conclusion: 'success',
        html_url: 'https://github.com/alesanchezr/blog/actions/runs/2',
        updated_at: '2026-12-05T05:38:20Z',
      },
      now
    )
    expect(info?.tone).toBe('success')
    expect(info?.poll).toBe(false)
    expect(info?.label).toBe('CI passed')
  })

  it('maps failed runs to failure', () => {
    const info = mapWorkflowRun(
      {
        status: 'completed',
        conclusion: 'failure',
        html_url: 'https://github.com/alesanchezr/blog/actions/runs/3',
        updated_at: '2026-12-05T05:38:20Z',
      },
      now
    )
    expect(info?.tone).toBe('failure')
    expect(info?.label).toBe('CI failed')
  })
})
