---
name: calibrate-jev
description: >-
  Import agent PR diffs into eval calibration cases, collect Alejandro's 1–5
  editorial_fit and voice_match scores, and run OpenRouter+Jev calibration.
  Use when calibrating the Jev judge, filling evals/calibration/cases, or when
  the user runs /calibrate-jev.
disable-model-invocation: true
---

# Calibrate Jev

Follow [.cursor/commands/calibrate-jev.md](../../commands/calibrate-jev.md) exactly.

Quick path:

```bash
# PRs need the `calibrate` label first
npm run eval:calibrate:import
# fill human.* in evals/calibration/cases/*.json (Alejandro only)
OPENROUTER_API_KEY=… npm run eval:calibrate
```

Never invent human scores. Never auto-map merge/close to 1–5. Only PRs labeled `calibrate` are imported.
