#!/usr/bin/env node
/**
 * Scaffold evals/calibration/cases/*.json from agent/* GitHub PRs
 * that carry the opt-in `calibrate` label.
 * You still fill human.editorial_fit + human.voice_match (1–5).
 *
 * Usage:
 *   npm run eval:calibrate:import
 *   npm run eval:calibrate:import -- --limit 20
 *   npm run eval:calibrate:import -- --force   # overwrite existing case files
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { ROOT } from './lib.mjs'
import { parseMarkers } from '../observability/common.mjs'

const CASES = path.join(ROOT, 'evals/calibration/cases')

function parseArgs(argv) {
  const out = { limit: 20, force: false }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--limit' && argv[i + 1]) {
      out.limit = Number(argv[++i])
    } else if (argv[i] === '--force') {
      out.force = true
    }
  }
  return out
}

function ghJson(args) {
  const raw = execFileSync('gh', args, {
    encoding: 'utf8',
    cwd: ROOT,
    maxBuffer: 20 * 1024 * 1024,
  })
  return JSON.parse(raw)
}

function ghText(args) {
  return execFileSync('gh', args, {
    encoding: 'utf8',
    cwd: ROOT,
    maxBuffer: 20 * 1024 * 1024,
  })
}

function outcomeOf(pr) {
  if (pr.mergedAt) return 'merged'
  if (pr.state === 'CLOSED') return 'closed'
  return 'open'
}

function issueNumberFromBranch(headRefName) {
  const m = /^agent\/(\d+)$/.exec(headRefName || '')
  return m ? Number(m[1]) : null
}

function padId(n) {
  return String(n).padStart(3, '0')
}

function main() {
  const { limit, force } = parseArgs(process.argv.slice(2))

  let prs
  try {
    prs = ghJson([
      'pr',
      'list',
      '--state',
      'all',
      '--limit',
      '100',
      '--json',
      'number,title,body,state,mergedAt,headRefName,headRefOid,url,closedAt,labels',
    ])
  } catch (err) {
    console.error('Need `gh` authenticated against this repo.')
    console.error(err.message || err)
    process.exit(1)
  }

  const hasCalibrateLabel = (pr) =>
    (pr.labels || []).some((l) => (l.name || l) === 'calibrate')

  const agentPrs = prs
    .filter(
      (pr) =>
        /^agent\//.test(pr.headRefName || '') ||
        /^agent:/i.test(pr.title || '')
    )
    .filter((pr) => outcomeOf(pr) !== 'open')
    .filter(hasCalibrateLabel)
    .slice(0, limit)

  if (agentPrs.length === 0) {
    console.error(
      'No closed/merged agent PRs with the `calibrate` label (branch agent/<n> or title starting with agent:).'
    )
    console.error(
      'Add label `calibrate` to PRs that should enter the Jev calibration pool, then re-run.'
    )
    process.exit(1)
  }

  fs.mkdirSync(CASES, { recursive: true })

  let written = 0
  let skipped = 0

  for (const pr of agentPrs) {
    const issueNum = issueNumberFromBranch(pr.headRefName)
    const id = padId(pr.number)
    const outPath = path.join(CASES, `${id}.json`)

    if (fs.existsSync(outPath) && !force) {
      console.log(`skip ${id}.json (exists; use --force to overwrite)`)
      skipped++
      continue
    }

    let diff = ''
    try {
      diff = ghText(['pr', 'diff', String(pr.number)])
    } catch (err) {
      console.warn(`PR #${pr.number}: could not fetch diff — ${err.message}`)
      continue
    }

    if (!diff.trim()) {
      console.warn(`PR #${pr.number}: empty diff, skip`)
      continue
    }

    let instruction = (pr.title || '').replace(/^agent:\s*/i, '').trim()
    if (issueNum) {
      try {
        const issue = ghJson([
          'issue',
          'view',
          String(issueNum),
          '--json',
          'title,body',
        ])
        instruction = (issue.body || issue.title || instruction).trim()
      } catch {
        // keep title-based instruction
      }
    }

    const caseObj = {
      id,
      task_id: issueNum ? `agent-issue-${issueNum}` : `agent-pr-${pr.number}`,
      type: 'add_entry',
      instruction,
      source: {
        pr: pr.number,
        issue: issueNum,
        url: pr.url,
        outcome: outcomeOf(pr),
        head: pr.headRefName,
      },
      diff,
      human: {
        editorial_fit: null,
        voice_match: null,
      },
    }

    const markers = parseMarkers(pr.body)
    const marker =
      [...markers].reverse().find((m) => m.sha && m.sha === pr.headRefOid) || markers.at(-1)
    if (marker) {
      caseObj.langfuse = {
        traceId: marker.traceId,
        source: 'agent-task',
        sha: marker.sha || null,
        reviewedCommit: pr.headRefOid || null,
        importedAt: new Date().toISOString(),
      }
    }

    fs.writeFileSync(outPath, `${JSON.stringify(caseObj, null, 2)}\n`)
    console.log(
      `wrote ${id}.json  PR #${pr.number} (${caseObj.source.outcome}) — fill human scores`
    )
    written++
  }

  console.log(
    `\nDone: ${written} written, ${skipped} skipped. Score human.* in each file, then: npm run eval:calibrate`
  )
}

main()
