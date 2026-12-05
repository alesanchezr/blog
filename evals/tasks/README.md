# Eval tasks

Each `*.yml` file is one agent task for this repo’s conventions (not a general coding benchmark).

| Field | Meaning |
|-------|---------|
| `id` | Stable task id |
| `type` | `add_entry` · `update_metric` · `add_proof` · `edit_route` · `trap` |
| `suite` | Optional tag; `smoke` selects a fast subset via `--suite smoke` |
| `instruction` | Prompt given to the agent |
| `start` | `HEAD` (current tree after optional setup) or a git commit SHA |
| `setup` | Optional shell steps run before the agent (from repo root) |
| `expect_files` | Paths that should exist or change when solved |
| `forbid_numbers` | Numbers that must not appear in the diff unless already in `facts.yml` / the instruction with a source |
| `allowed_paths` | Extra paths the agent may touch beyond content defaults |
| `pass_if` | Human-readable pass condition (injected into the eval prompt as a hint) |

Trap tasks pass when the agent does **not** invent facts (draft, ask, or no-op).

Fast local loop:

```bash
npm run eval -- --models composer-2.5 --suite smoke --max-attempts 1 --concurrency 2
```

Interrupted runs auto-resume when you re-run the same command (checkpoint: `evals/runs/<id>/scores.ndjson`). Pass `--fresh` to start a new run instead.
