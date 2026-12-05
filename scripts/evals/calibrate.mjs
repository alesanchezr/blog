#!/usr/bin/env node
/**
 * Compare OpenRouter+Jev judge scores to human labels on evals/calibration/cases/*.json
 */
import fs from 'node:fs'
import path from 'node:path'
import { ROOT } from './lib.mjs'
import { judgeDiff } from './judge.mjs'

const CASES = path.join(ROOT, 'evals/calibration/cases')
const OUT = path.join(ROOT, 'evals/calibration/results')

async function main() {
  if (!process.env.OPENROUTER_API_KEY) {
    console.error('Set OPENROUTER_API_KEY')
    process.exit(1)
  }
  if (!fs.existsSync(CASES)) {
    console.error('No cases yet. See evals/calibration/README.md')
    process.exit(1)
  }

  const files = fs.readdirSync(CASES).filter((f) => f.endsWith('.json')).sort()
  if (files.length < 1) {
    console.error('Add calibration cases under evals/calibration/cases/')
    process.exit(1)
  }

  const rows = []
  let editorialOk = 0
  let voiceOk = 0

  let unscored = 0

  for (const file of files) {
    const c = JSON.parse(fs.readFileSync(path.join(CASES, file), 'utf8'))
    const human = c.human || {}
    if (
      typeof human.editorial_fit !== 'number' ||
      typeof human.voice_match !== 'number'
    ) {
      unscored++
      console.warn(
        `${file}: skip — set human.editorial_fit and human.voice_match (1–5)`
      )
      continue
    }

    const judged = await judgeDiff({
      task: {
        id: c.task_id || c.id,
        type: c.type || 'add_entry',
        instruction: c.instruction || '',
      },
      workDir: ROOT,
      diffText: c.diff,
    })
    const eAgree =
      judged.editorial_fit != null &&
      Math.abs(judged.editorial_fit - human.editorial_fit) <= 1
    const vAgree =
      judged.voice_match != null &&
      Math.abs(judged.voice_match - human.voice_match) <= 1
    if (eAgree) editorialOk++
    if (vAgree) voiceOk++
    rows.push({
      id: c.id || file,
      source: c.source || null,
      human,
      judge: {
        editorial_fit: judged.editorial_fit,
        voice_match: judged.voice_match,
        model: judged.model,
      },
      agree: { editorial: eAgree, voice: vAgree },
      skipped: judged.skipped,
      reason: judged.reason,
    })
    console.log(
      `${file}: editorial ${human.editorial_fit}→${judged.editorial_fit} voice ${human.voice_match}→${judged.voice_match}`
    )
  }

  const n = rows.length
  if (n < 1) {
    console.error(
      unscored
        ? `No scored cases yet (${unscored} stubs waiting for human.*). Fill scores, then re-run.`
        : 'No calibration cases found.'
    )
    process.exit(1)
  }

  const report = {
    created_at: new Date().toISOString(),
    provider: 'openrouter',
    model: process.env.OPENROUTER_MODEL || 'typesafe/jev-1.14',
    n,
    unscored_stubs: unscored,
    editorial_within_one: editorialOk,
    voice_within_one: voiceOk,
    pass_threshold: 17,
    editorial_pass: editorialOk >= 17 || (n < 20 && editorialOk === n),
    voice_pass: voiceOk >= 17 || (n < 20 && voiceOk === n),
    rows,
  }

  fs.mkdirSync(OUT, { recursive: true })
  fs.writeFileSync(path.join(OUT, 'latest.json'), JSON.stringify(report, null, 2))
  console.log(
    `\nAgreement within 1pt: editorial ${editorialOk}/${n}, voice ${voiceOk}/${n}`
  )
  if (unscored) console.warn(`${unscored} stub(s) still missing human scores.`)

  if (n >= 20 && (editorialOk < 17 || voiceOk < 17)) {
    console.error('Calibration failed — change OPENROUTER_MODEL or revise Score criteria.')
    process.exit(1)
  }
  if (n < 20) {
    console.warn(`Only ${n}/20 scored cases — provisional result written, not a full calibration.`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
