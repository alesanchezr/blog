# Guardrails roadmap

Phase 1–4 shipped. Phase 5 harness + `/evals` page shipped (v1); full multi-model Cursor runs + Jev calibration still open.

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
- [ ] Jev judge + human calibration (20 diffs)
- [ ] Full suite × 3 reps × 2 models with Cursor (set `dry_run=false` on the workflow)

### Commands

```bash
npm run eval -- --dry-run          # gates only, writes latest.json
npm run eval -- --task trap-pycon-attendees
CURSOR_API_KEY=… npm run eval      # real agent runs (expensive)
npm run eval:compare -- evals/baselines/latest.json public/evals/reports/latest.json
```

### Open questions

- First two Cursor models + baseline model
- Voice reference pieces (2–5 more)
- Jev vs larger LLM for editorial/voice scores
- Public “PR Evals” product branding vs this-repo suite only
