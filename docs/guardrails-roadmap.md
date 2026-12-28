# Guardrails roadmap

Phase 1–4 shipped. Phase 5 harness + `/evals` page shipped (v1); full multi-model Cursor runs + OpenRouter+Jev judge calibration still open.

## Phase 3 — Voice (v1)

- [x] `memory-bank/voice.md`
- [x] Vale on `src/content/`
- [x] PR template
- [ ] Blind test with Alejandro

## Phase 4 — Task intake

- [x] Agent workflow + `/agent` re-run
- [x] Scope gate + [docs/agent-intake.md](agent-intake.md)
- Requires: `CURSOR_API_KEY`, labels `agent` / `content`

## Phase 5 — Evals (v1)

- [x] 23 tasks under `evals/tasks/` (add / update / proof / traps)
- [x] Harness `npm run eval` (+ `--dry-run`, `--task`, reps, suite, concurrency, max-attempts, judge)
- [x] Fitness + `report.json` / `report.md`
- [x] `npm run eval:compare`
- [x] Actions workflow `.github/workflows/evals.yml` (summary + artifact)
- [x] Public `/evals` page reading `public/evals/reports/latest.json`
- [x] OpenRouter + Jev judge (advisory; opt-in via `--judge` / `EVAL_JUDGE=1`; needs `OPENROUTER_API_KEY`)
- [x] Calibration harness `npm run eval:calibrate` + `evals/calibration/`
- [ ] Label agent PRs `calibrate`, import (`/calibrate-jev` or `npm run eval:calibrate:import`), score 20 cases by hand; confirm ≥17/20 within 1pt
- [ ] Full suite × 3 reps × 2–3 models with Cursor (`CURSOR_MODELS=…` or `--models`; Actions `dry_run=false`)

### Commands

```bash
cp .env.example .env               # once; fill CURSOR_API_KEY / OPENROUTER_API_KEY
npm run eval -- --dry-run          # gates only, writes latest.json
npm run eval -- --task trap-pycon-attendees
npm run eval -- --suite smoke --max-attempts 1 --concurrency 2   # fast local loop
npm run eval                       # live agent if CURSOR_API_KEY set in .env or shell
npm run eval -- --models a,b,c     # multi-model sweep (or set CURSOR_MODELS in .env)
npm run eval -- --judge            # advisory OpenRouter+Jev (needs OPENROUTER_API_KEY)
npm run eval -- --fresh            # ignore incomplete checkpoint; new run id
npm run eval:compare -- evals/baselines/latest.json public/evals/reports/latest.json
npm run eval:calibrate             # needs OPENROUTER_API_KEY
```

Re-running the **same** eval command after an interrupt **auto-resumes** (skips jobs already in `scores.ndjson`) when HEAD, task YAMLs, prompt version, models, suite, reps, max-attempts, dry-run, and judge match. Otherwise a new run starts. Use `--fresh` to discard a partial checkpoint on purpose.

### Secrets

| Secret / var | Where |
|--------------|--------|
| `CURSOR_API_KEY` | Local `.env` (gitignored) or Actions secret — agent intake + live evals |
| `OPENROUTER_API_KEY` | Local `.env` or Actions secret — advisory judge when `--judge` / `EVAL_JUDGE=1` ([openrouter.ai/keys](https://openrouter.ai/keys)) |
| `CURSOR_MODELS` / `--models` | Comma-separated Cursor models for one harness run (per-model fitness in report) |
| `CURSOR_MODEL` | Single-model fallback when `CURSOR_MODELS` unset |
| `OPENROUTER_MODEL` (optional) | `.env` or repo variable; default `typesafe/jev-1.14` |
| `EVAL_SUITE` / `--suite` | `all` (default) or `smoke` |
| `EVAL_CONCURRENCY` / `--concurrency` | Parallel task workers (default `2`) |
| `EVAL_MAX_ATTEMPTS` / `--max-attempts` | Agent retry cap (default `3`) |
| `EVAL_JUDGE` / `--judge` | Set `1` or pass `--judge` for advisory Jev scores |
| `--fresh` | Force a new run id; do not auto-resume |

Harness loads repo-root `.env` automatically (does not override existing shell env). Template: `.env.example`.

### Open questions

- Voice reference pieces (2–5 more)
- Public “PR Evals” product branding vs this-repo suite only

### Optional Langfuse tracing

Eval traces, gate results, and existing advisory Jev scores can be exported to Langfuse Cloud. This is disabled by default and does not affect scoring or eval resume fingerprints. Human calibration ratings can be exported with `npm run langfuse:calibration`. See [memory-bank/langfuse.md](../memory-bank/langfuse.md).
