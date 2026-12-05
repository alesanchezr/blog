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

- [x] 17 tasks under `evals/tasks/` (add / update / proof / traps)
- [x] Harness `npm run eval` (+ `--dry-run`, `--task`, reps)
- [x] Fitness + `report.json` / `report.md`
- [x] `npm run eval:compare`
- [x] Actions workflow `.github/workflows/evals.yml` (summary + artifact)
- [x] Public `/evals` page reading `public/evals/reports/latest.json`
- [x] OpenRouter + Jev judge (advisory editorial_fit + voice_match; needs `OPENROUTER_API_KEY`)
- [x] Calibration harness `npm run eval:calibrate` + `evals/calibration/`
- [ ] Label agent PRs `calibrate`, import (`/calibrate-jev` or `npm run eval:calibrate:import`), score 20 cases by hand; confirm ≥17/20 within 1pt
- [ ] Full suite × 3 reps × 2 models with Cursor (set `dry_run=false` on the workflow)

### Commands

```bash
npm run eval -- --dry-run          # gates only, writes latest.json
npm run eval -- --task trap-pycon-attendees
CURSOR_API_KEY=… npm run eval      # real agent runs (expensive)
OPENROUTER_API_KEY=… npm run eval  # same + advisory Jev scores via OpenRouter when gates allow
npm run eval:compare -- evals/baselines/latest.json public/evals/reports/latest.json
OPENROUTER_API_KEY=… npm run eval:calibrate
```

### Secrets

| Secret / var | Where |
|--------------|--------|
| `CURSOR_API_KEY` | Agent intake + live evals |
| `OPENROUTER_API_KEY` | Advisory judge ([openrouter.ai/keys](https://openrouter.ai/keys)) — bills Jev |
| `OPENROUTER_MODEL` (optional repo variable) | Default `typesafe/jev-1.14` (Decisions API) |

### Open questions

- First two Cursor models + baseline model
- Voice reference pieces (2–5 more)
- Public “PR Evals” product branding vs this-repo suite only
