# Protect `main` with a GitHub ruleset

Prefer **Rulesets** (Settings → Rules → Rulesets) over classic Branch protection rules. Same outcome, current GitHub UI.

Docs: [Creating rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository) · [Available rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)

## Create the ruleset

1. Repo → **Settings** → **Rules** → **Rulesets** → **New branch ruleset**.
2. **Ruleset name:** `main`
3. **Enforcement status:** Active  
   (optional: leave Disabled until the first CI run exists, then flip to Active)
4. **Target branches:** Include by name → `main`  
   (or “Include default branch”)
5. **Bypass list:** empty for everyone once CI is proven green.  
   Until then you may temporarily add yourself (admin) so you are not locked out of a red check.
6. Under **Branch protections**, enable:

| Rule | Setting |
|------|---------|
| Restrict deletions | on |
| Restrict force pushes | on |
| Require a pull request before merging | on · required approvals: **1** · optionally “require conversation resolution” |
| Require status checks to pass | on · require branch up to date · add check: **`build`** (job name from `.github/workflows/ci.yml`) |
| Block force pushes | covered by restrict force pushes |

7. **Create**. After the next PR, confirm the merge box lists `build` as required.

## Agent branches (Phase 4)

Do **not** target `agent/**` with this ruleset. Agents push only there; merges into `main` still go through this ruleset’s PR + `build` check.

Setup for intake: [docs/agent-intake.md](agent-intake.md) (`CURSOR_API_KEY`, labels).

## CODEOWNERS

`facts.yml` is listed in `CODEOWNERS` so registry changes request Alejandro’s review. CODEOWNERS only requests reviewers — it does not block merge by itself. Pair it with “Require a pull request” + your approval above.
