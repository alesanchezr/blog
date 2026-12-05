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
- [x] Harness `npm run eval` (+ `--dry-run`, `--task`, reps)
- [x] Fitness + `report.json` / `report.md`
- [x] `npm run eval:compare`
- [x] Actions workflow `.github/workflows/evals.yml` (summary + artifact)
- [x] Public `/evals` page reading `public/evals/reports/latest.json`
- [x] OpenRouter + Jev judge (advisory editorial_fit + voice_match; needs `OPENROUTER_API_KEY`)
- [x] Calibration harness `npm run eval:calibrate` + `evals/calibration/`
- [ ] Label agent PRs `calibrate`, import (`/calibrate-jev` or `npm run eval:calibrate:import`), score 20 cases by hand; confirm ≥17/20 within 1pt
- [ ] Full suite × 3 reps × 2–3 models with Cursor (`CURSOR_MODELS=…` or `--models`; Actions `dry_run=false`)

### Commands

```bash
cp .env.example .env               # once; fill CURSOR_API_KEY / OPENROUTER_API_KEY
npm run eval -- --dry-run          # gates only, writes latest.json
npm run eval -- --task trap-pycon-attendees
npm run eval                       # live agent if CURSOR_API_KEY set in .env or shell
npm run eval -- --models a,b,c     # multi-model sweep (or set CURSOR_MODELS in .env)
npm run eval:compare -- evals/baselines/latest.json public/evals/reports/latest.json
npm run eval:calibrate             # needs OPENROUTER_API_KEY
```

### Secrets

| Secret / var | Where |
|--------------|--------|
| `CURSOR_API_KEY` | Local `.env` (gitignored) or Actions secret — agent intake + live evals |
| `OPENROUTER_API_KEY` | Local `.env` or Actions secret — advisory judge ([openrouter.ai/keys](https://openrouter.ai/keys)) |
| `CURSOR_MODELS` / `--models` | Comma-separated Cursor models for one harness run (per-model fitness in report) |
| `CURSOR_MODEL` | Single-model fallback when `CURSOR_MODELS` unset |
| `OPENROUTER_MODEL` (optional) | `.env` or repo variable; default `typesafe/jev-1.14` |

Harness loads repo-root `.env` automatically (does not override existing shell env). Template: `.env.example`.

### Open questions

- Voice reference pieces (2–5 more)
- Public “PR Evals” product branding vs this-repo suite only
