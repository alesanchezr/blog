# Calibrate Jev

Run the OpenRouter + Jev advisory-judge calibration workflow for this repo.

## Rules

- Do **not** invent `human.editorial_fit` or `human.voice_match`. Only Alejandro’s scores count.
- Scores are integers **1–5** on both axes (see rubric below).
- Merge/close on the PR is a hint only; never auto-fill scores from `source.outcome`.
- Never commit unless Alejandro asks.
- Do not start the Vite dev server.

## Rubric (share when asking for scores)

- **1** — Fails policy / sounds nothing like the voice guide
- **2** — Major gaps; rewrite needed
- **3** — Acceptable with notable edits
- **4** — Close; minor edits only
- **5** — Matches policy / voice; could merge without prose edits

**editorial_fit** — follows `memory-bank/content.md` for the task type (traps that correctly refuse invention score high).
**voice_match** — matches `memory-bank/voice.md` (operator, concrete, no em-dashes or AI filler).

## Steps

1. **Import stubs** (unless Alejandro says cases are already imported):
   ```bash
   npm run eval:calibrate:import
   ```
   Only closed/merged agent PRs with the **`calibrate`** label are imported. If none match, tell Alejandro to label the PRs he wants in the pool, then re-run. Use `-- --force` only if they ask to refresh diffs.

2. **List unscored cases** under `evals/calibration/cases/*.json` where `human.editorial_fit` or `human.voice_match` is null.

3. **Score loop** — for each unscored case (batch a few if many):
   - Open the case file.
   - Summarize in 3–5 bullets: PR/issue link, `source.outcome`, what changed, any policy/voice red flags.
   - Ask Alejandro for `editorial_fit` and `voice_match` (1–5).
   - Write those numbers into the case JSON; leave `diff` and `source` untouched.
   - Stop and wait if scores are missing; do not guess.

4. **Calibrate** when at least one case is fully scored (ideally 20):
   - Require `OPENROUTER_API_KEY` in the environment. If missing, tell them to export it (https://openrouter.ai/keys) and stop.
   - Run:
     ```bash
     npm run eval:calibrate
     ```
   - Report agreement within 1pt for both axes, path to `evals/calibration/results/latest.json`, and whether the ≥17/20 bar is met (or that the run is provisional if n&lt;20).

5. **If calibration fails** (n≥20 and either axis &lt;17): propose concrete edits to Score `instructions` / `criteria` in `scripts/evals/judge.mjs` — do not change human labels to “fix” Jev. Ask before applying prompt changes.

## Done when

- Unscored stubs are either scored or explicitly deferred.
- `npm run eval:calibrate` has been run (or blocked on missing key / no scored cases).
- Alejandro has a short status: scored count, agreement, next action.
