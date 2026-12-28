# Agent task intake (Phase 4)

Open a GitHub issue, add the `agent` label, and a Cursor headless run turns it into a pull request on `agent/<issue-number>` for your review.

## One-time setup

1. **Cursor API key** — Cursor dashboard → create an API key → repo **Settings → Secrets and variables → Actions →** `CURSOR_API_KEY`.
2. **Labels** — create issue label `agent` (and optionally `content` for the scope gate). Create PR label `calibrate` for opt-in Jev calibration imports. The workflow also ensures `content` / `calibrate` exist at PR-create time.
3. **Workflow permissions** — Settings → Actions → General → Workflow permissions: **Read and write**, and enable **Allow GitHub Actions to create and approve pull requests**.
4. **Optional model** — repo variable `CURSOR_MODEL` (e.g. a specific model id). Empty = CLI default.
5. **Optional OpenRouter key** — for eval advisory Jev scores: [openrouter.ai/keys](https://openrouter.ai/keys) → secret `OPENROUTER_API_KEY` (optional variable `OPENROUTER_MODEL`, default `typesafe/jev-1.14`).
6. **Ruleset** — keep `main` protected ([branch-protection.md](branch-protection.md)). Do **not** apply that ruleset to `agent/**`; the Action pushes only there.

## File a task

1. New issue, plain language, e.g.  
   `Research my recent event presentations and talks and update the site with them`
2. Add label **`agent`**.
3. The **Agent task** workflow starts. Watch **Actions**.
4. When it finishes, the issue gets a comment with a real PR URL (or an explicit failure if push succeeded but `gh pr create` failed). Trace is an Actions artifact `agent-trace-<n>`.

Issue titles may include quotes; the workflow passes the title via env + `--title` / body-file so nested quotes cannot break `gh pr create`.

## Review loop

- Merge when CI is green and facts look sourced.
- **`calibrate`:** the agent writes `agent-traces/calibration.json` (`recommend` + `reason`) using the criteria in the workflow prompt. The Action puts that on the PR body and applies or clears the `calibrate` label. Override anytime: label = enroll in `npm run eval:calibrate:import`; unlabeled merges do not count (see [evals/calibration/README.md](../evals/calibration/README.md)).
- Or comment on the issue/PR:  
  `/agent <extra instructions>`  
  (OWNER / MEMBER / COLLABORATOR only.) That re-runs on the same `agent/<n>` branch.

## What the agent is told

- Read `AGENTS.md`, `memory-bank/*`, `voice.md`, `facts.yml`, `add-content` skill.
- No invented facts; new metrics → `facts.yml` with URL `source` + `as_of`, else `draft: true`.
- Web allowlist: event pages, YouTube, LinkedIn, archive.org, 4geeks.com / learn.4geeks.com, alesanchezr.com, already-cited GitHub repos.
- Stay out of `src/lib/`, `src/components/`, `scripts/` unless the task is a route rename.

## Gates

| Gate | Where |
|------|--------|
| Content validator | Inside the agent run (up to 3 attempts) + PR CI |
| Vale / lint / test / build | PR CI (`.github/workflows/ci.yml`) |
| Scope | PR CI when label `content` is present — forbids `src/lib/`, `src/components/`, `scripts/` |

## Local dry-run

```bash
# Or put CURSOR_API_KEY in repo-root `.env` (see `.env.example`; used by npm run eval)
export CURSOR_API_KEY=…
# Install: curl https://cursor.com/install -fsS | bash
printf '%s\n' 'Add a draft talk stub only; do not invent attendance.' > /tmp/p.txt
./scripts/run-agent-task.sh /tmp/p.txt /tmp/trace.ndjson 1
```

## Optional Langfuse tracing

When `LANGFUSE_ENABLED=true`, the workflow exports the agent run to Langfuse after creating or updating the pull request. The pull request and Actions summary include a link to the trace. The integration is off by default. See [memory-bank/langfuse.md](../memory-bank/langfuse.md) for setup, recovery, and disabling it.
