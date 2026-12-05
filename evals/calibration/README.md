# OpenRouter + Jev judge calibration

Twenty judged diffs scored by hand once. The Jev judge (via OpenRouter) stays only if it agrees with the human score within **one point** on at least **17 of 20** for both `editorial_fit` and `voice_match`.

## Layout

```text
evals/calibration/
  cases/
    004.json   # usually named after PR number
  results/
    latest.json
```

## Cursor command

In Agent chat, run **`/calibrate-jev`**. It imports agent PR stubs, asks you for 1–5 scores, then runs `npm run eval:calibrate`.

## From agent issues / PRs (recommended)

1. Run agent tasks as usual (issue + `agent` label → PR on `agent/<n>`).
2. The agent recommends Jev enrollment via `agent-traces/calibration.json`; the Action applies or clears label **`calibrate`**. Override on the PR if needed (useful closes you want scored → add; merges without prose signal → remove).
3. Merge ones you like; close the rest. Only labeled PRs enter the pool.
4. Import those PRs into case stubs (or use `/calibrate-jev`):

```bash
npm run eval:calibrate:import
# optional: -- --limit 20  --force
```

Importer requires closed/merged `agent/*` PRs **with** `calibrate`. Each file gets `diff`, `instruction` (from the issue body), and `source.outcome` (`merged` | `closed`). `human.*` stays `null`.

5. Open each case and set scores (1–5):

```json
"human": {
  "editorial_fit": 4,
  "voice_match": 5
}
```

Merge/close is only a hint for you — Jev still calibrates against the two scores.

6. Run:

```bash
export OPENROUTER_API_KEY=…          # https://openrouter.ai/keys
# optional:
export OPENROUTER_MODEL=typesafe/jev-1.14

npm run eval:calibrate
```

Exit code 0 if agreement ≥ 17/20 on both axes (when n≥20); otherwise 1. Stubs without `human` scores are skipped.

## Manual cases

You can also drop hand-built `{ id, task_id, type, instruction, diff, human }` JSON under `cases/` without using the importer.
