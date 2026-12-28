# Optional Langfuse tracing

Langfuse tracing is disabled by default. When enabled, `scripts/observability/` exports eval and agent-task runs to Langfuse Cloud using the Langfuse SDK. Cursor remains the agent, and Jev remains the advisory judge. Existing NDJSON traces, GitHub artifacts, reports, baselines, and validation results remain the source of truth.

## Setup

1. Create a Langfuse Cloud project and copy its API keys.
2. In GitHub, open **Settings → Secrets and variables → Actions** and add the following configuration.

| Name | GitHub location | Purpose |
|------|-----------------|---------|
| `LANGFUSE_ENABLED` | Repository variable | Main switch. Only `true` enables the integration. |
| `LANGFUSE_EVALS_ENABLED` | Repository variable | Optional eval switch. Unset inherits the main switch. |
| `LANGFUSE_AGENT_ENABLED` | Repository variable | Optional agent-task and outcome switch. Unset inherits the main switch. |
| `LANGFUSE_BASE_URL` | Repository variable | Langfuse region URL. Defaults to `https://cloud.langfuse.com`; use `https://us.cloud.langfuse.com` for the US region. |
| `LANGFUSE_PUBLIC_KEY` | Repository secret | Langfuse project public key. |
| `LANGFUSE_SECRET_KEY` | Repository secret | Langfuse project secret key. |
| `LANGFUSE_CONFIG_TOKEN` | Repository secret | Fine-grained GitHub token restricted to this repository, with read-only **Variables** permission. |

3. For local runs, put the switches, base URL, and Langfuse keys in the shell environment or the ignored `.env` file. See [`.env.example`](../.env.example). Shell values take precedence over `.env`.

The exporter checks the current switch before every upload, including retries and later outcomes. GitHub Actions reads the repository variables with `LANGFUSE_CONFIG_TOKEN`; if it cannot read them, it skips the upload and logs a warning. Local runs reread local settings. Use repository variables in GitHub so the live check sees the same values as the workflow.

## Rollout

1. Preview a saved eval run. Preview prints the normalized data and sends nothing:

   ```bash
   npm run langfuse -- eval evals/runs/<run-id> --preview
   ```

2. Enable evals first:

   ```bash
   gh variable set LANGFUSE_AGENT_ENABLED --body false
   gh variable set LANGFUSE_EVALS_ENABLED --body true
   gh variable set LANGFUSE_ENABLED --body true
   ```

3. Run a live eval and inspect the traces in Langfuse Cloud.
4. Enable the agent-task workflow:

   ```bash
   gh variable set LANGFUSE_AGENT_ENABLED --body true
   ```

## Exported data

The shared format uses `schemaVersion: 1`.

- **Evals:** one trace per task, model, and repetition, grouped by eval run. Dry runs are skipped.
- **Agent tasks:** one trace per GitHub run and run attempt, grouped by issue. Each retry is a separate attempt.
- **Content:** full prompts, responses, thinking events, tool inputs and outputs, model, durations, and token usage. Content is uploaded without redaction.
- **Additional context:** final diff including new files, validation output, eval gates, task expectations, existing Jev scores, GitHub links, Cursor CLI version, and hashes of the prompt and content guides. Follow-up agent runs include only changes made during that run.

Local additional data is stored in the ignored `.langfuse/` directory. GitHub workflows store it outside the workspace.

Cancelled runs are not uploaded. Failed runs and timeouts are uploaded. Missing credentials or Langfuse errors produce a warning and do not change the original workflow result. Transient upload failures are retried up to twice within a time limit.

Langfuse credentials are available only to post-run workflow steps. Both workflows save a copy of the exporter and its dependencies before running the agent.

## Manual export and recovery

```bash
# Export a saved eval run
npm run langfuse -- eval evals/runs/<run-id>

# Preview or export a local agent run
npm run langfuse -- agent --preview
npm run langfuse -- agent

# Export a saved agent trace without capture data
npm run langfuse -- agent --trace /path/to/trace.ndjson
```

Local evals export automatically after writing their reports. Local runs of `scripts/run-agent-task.sh` capture additional data when enabled and can be exported with the agent command above.

Each enabled, non-cancelled GitHub run uploads a separate `langfuse-evals-*` or `langfuse-agent-*` artifact, retained for 7 days. It contains the captured data and `ledger.json`, which records completed uploads. If export fails, the Actions summary names the recovery artifact.

Download that artifact and run:

```bash
npm run langfuse -- --recovery /path/to/recovery --preview
npm run langfuse -- --recovery /path/to/recovery
```

To rebuild the export from the original trace artifact, pass its directory or file:

```bash
npm run langfuse -- --recovery /path/to/recovery --original /path/to/original-artifact
```

The ledger and stable trace and score IDs prevent completed parts from being uploaded again. Keep `ledger.json` with the recovery data.

## Later outcomes

`.github/workflows/langfuse-outcomes.yml` attaches CI results, pull request reviews, authorized `/agent` comments, and merge or closure results to the agent trace. It checks out the default branch. Reviews are forwarded by `.github/workflows/langfuse-review.yml`, which stores only the pull request and review identifiers; the outcomes workflow retrieves the review from GitHub.

CI results and reviews attach to the trace for the corresponding commit, or to the latest agent trace if the commit differs. Closure attaches to the latest agent trace. Each outcome records the commit and whether it differs from the agent's resulting commit. Keep the `langfuse-trace` comments in the pull request description because they connect these events to traces.

Newly imported calibration cases save the matching trace ID. After entering human ratings, export them with:

```bash
npm run langfuse:calibration -- --preview
npm run langfuse:calibration
```

This sends `human_editorial_fit` and `human_voice_match`. Cases without a saved trace ID or human ratings are skipped.

## Disable or roll back

```bash
gh variable set LANGFUSE_ENABLED --body false
```

Locally, set `LANGFUSE_ENABLED=false`. This stops future uploads, including uploads from runs already in progress. Data already uploaded remains in Langfuse and can be deleted there. Existing local traces, reports, and GitHub artifacts continue to work. To remove the integration completely, revert its changes after disabling it, and remove the Langfuse secrets and configuration token.
