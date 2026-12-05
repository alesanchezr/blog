# OpenRouter + Jev judge calibration

Twenty judged diffs scored by hand once. The Jev judge (via OpenRouter) stays only if it agrees with the human score within **one point** on at least **17 of 20** for both `editorial_fit` and `voice_match`.

## Layout

```text
evals/calibration/
  cases/
    001.json   # { id, task_id, diff, human: { editorial_fit, voice_match } }
  results/
    latest.json
```

## Run

```bash
export OPENROUTER_API_KEY=…          # https://openrouter.ai/keys
# optional:
export OPENROUTER_MODEL=typesafe/jev-1.14

npm run eval:calibrate
```

Exit code 0 if agreement ≥ 17/20 on both axes (when n≥20); otherwise 1.

## Collecting cases

1. Take 10 diffs Alejandro wrote (or approved) and 10 agent diffs.
2. Blind-score `editorial_fit` and `voice_match` 1–5.
3. Store each as `cases/NNN.json` with the raw `diff` string (no author label).
