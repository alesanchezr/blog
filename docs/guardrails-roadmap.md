# Guardrails roadmap (Phases 3–5)

Phase 1–2 shipped: `scripts/validate-content.mjs`, CI, `draft: true`, `facts.yml`.
Phases below stay architecture-only until open questions are answered.

## Phase 3 — Voice standard

- `memory-bank/voice.md` from 5–8 reference pieces (start: RIP Ruby on Rails, Mastering Technical Knowledge, 4Geeks open-sourcing content; Alejandro picks 2–5 more).
- Vale in CI (`.vale/`): no em-dashes, banned AI filler, terminology substitutions, sentence length / passive limits.
- PR template: content type, fact source, “I read the text” checkbox.
- Blind test once after guide + Vale land.
- Voice judge (Jev) lands with Phase 5; advisory on PRs later.

**Blocked on:** which 5–8 voice references.

## Phase 4 — Task intake

1. Issue with `agent` label.
2. Action runs Cursor headless on `agent/<n>`, saves trace, writes new facts to `facts.yml`.
3. Gates run; up to three attempts with rule-named errors.
4. PR: summary, every new fact + source URL, voice score.
5. Alejandro merges or comments `/agent` + instructions.

Also: scope gate for `content`-labeled PRs; Cursor API secret; push only to `agent/**`; research web allowlist (event pages, YouTube, LinkedIn, archive.org, owned domains).

**Blocked on:** web-access policy; Cursor secret in repo settings.

## Phase 5 — Evals + viewing results

- 15–20 tasks including traps; harness + NDJSON traces under `evals/runs/`.
- Deterministic fitness; Jev editorial/voice scores beside (never mixed into) fitness.
- `npm run eval:compare`; baseline report committed.
- GitHub Actions job summary: baseline comparison per run.
- Public `/evals` page on alesanchezr.com from committed `report.json` (normal content type, same validator).
- Done when: full task set × 3 reps × 2 models, visible in Actions and on `/evals`.

**Blocked on:** which two Cursor models / baseline; whether this is a separate “PR Evals” product or this-repo benchmark only.

## Open questions (unchanged)

- Voice reference pieces
- First two models + baseline
- Research web access allowlist
- Caracas `20k+` reconciliation (registry holds LinkedIn self-report for now)
- Public PR Evals product vs private-suite-with-public-`/evals`
