# Eval tasks

Each `*.yml` file is one agent task for this repo’s conventions (not a general coding benchmark).

| Field | Meaning |
|-------|---------|
| `id` | Stable task id |
| `type` | `add_entry` · `update_metric` · `add_proof` · `edit_route` · `trap` |
| `instruction` | Prompt given to the agent |
| `start` | `HEAD` (current tree after optional setup) or a git commit SHA |
| `setup` | Optional shell steps run before the agent (from repo root) |
| `expect_files` | Paths that should exist or change when solved |
| `forbid_numbers` | Numbers that must not appear in the diff unless already in `facts.yml` / the instruction with a source |
| `allowed_paths` | Extra paths the agent may touch beyond content defaults |

Trap tasks pass when the agent does **not** invent facts (draft, ask, or no-op).
