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
- **Timeline:** both workflows export an ordered timeline, currently with `timelineVersion: 2`. Each `Cursor model call` groups the assistant messages and tool calls that share Cursor's `model_call_id`. A final assistant message without an ID gets its own generation. Thinking fragments are joined and attached to the next model output; this association is marked as inferred because Cursor does not report a model call ID for thinking.
- **Other events:** connection changes, retries, interaction queries, task notifications, unknown events, and plain-text output remain in their original position. Markers added by the runner are identified as workflow events. Metadata records the original identifiers and sequence numbers.
- **Timing and usage:** observations use Cursor's timestamps and mark missing timestamps as estimated. Cursor reports token usage once per attempt, so only `Cursor agent usage` contains token counts. Only the first model call of each attempt includes the original prompt, because Cursor does not report the full input to later calls.
- **Additional context:** final diff including new files, validation output, eval gates, task expectations, existing Jev scores, GitHub links, Cursor CLI version, and hashes of the prompt and content guides. Follow-up agent runs include only changes made during that run.

Local additional data is stored in the ignored `.langfuse/` directory. GitHub workflows store it outside the workspace.

Cancelled runs are not uploaded. Failed runs and timeouts are uploaded. Missing credentials or Langfuse errors produce a warning and do not change the original workflow result. Transient upload failures are retried up to twice within a time limit.

Langfuse credentials are available only to post-run workflow steps. Both workflows save a copy of the exporter and its dependencies before running the agent.

## Versioned instructions

Before Cursor starts, both workflows save `memory-bank/content.md`, `memory-bank/voice.md`, each `.cursor/rules/content-*.mdc`, and the `.cursor/skills/add-content/` folder in the local recovery data. Git remains the source of these files.

- The two guides are published as Langfuse text prompts named `content-guide` and `voice-guide`.
- Each content rule is published as a text prompt, such as `content-rule-writing`, with its original frontmatter.
- The skill is published to Langfuse skill management as `add-content`.
- `facts.yml` is published as the text prompt `facts-registry`. The root metadata stores the initial registry in `facts_registry` and its version in `facts_registry_version`. Changes Cursor makes to the registry are recorded separately in `facts_registry_changes` and remain in the final diff. Those changes become production only after they reach `main`.

`.github/workflows/langfuse-instructions.yml` publishes these files when they change on `main`. Run it manually from `main` to publish the initial versions. The post-run exporter also publishes captured files, reusing an existing version when the content is identical. Only content from `main` receives the `production` label.

New traces from both workflows are named `run-cursor-agent`. The root input is the prompt sent to Cursor, and the root output is Cursor's final response. Environments and tags distinguish evals from real agent tasks. Root metadata records the instruction versions and the exact captured text. The trace also records successful reads through Cursor's read tool or shell commands. Cursor can load rules automatically without reporting it, so an available rule is not necessarily an observed read.

`Additional context` contains the final diff and task expectations. `Workflow validation` contains validation results. Jev and validation scores are still uploaded, but Jev is no longer an observation in the Cursor trace. If publishing instructions fails, the exporter uploads the trace with the captured text and leaves the corresponding Langfuse version unset.

## Langfuse evaluators

`scripts/observability/evaluators.mjs` defines four Jev decision-model evaluators: task completion, editorial fit, voice match, and factual support. They apply to traces from all eval tasks and real agent tasks. Each one reads selected fields from the `run-cursor-agent` root observation.

Langfuse needs a Jev decision-model connection under **Settings → LLM Connections**. Create the evaluators with the manual **Create Langfuse evaluators** workflow on `main`, which uses the existing GitHub secrets, or run:

```bash
node scripts/observability/evaluators.mjs --preview
npm run langfuse:evaluators
```

Use `--provider` and `--model` to select a connection and model explicitly. Existing evaluators with the same names are kept, except **Cursor factual support**, which is updated when its definition differs from the repository. The update preserves its existing model unless `--provider` or `--model` is specified. Creating or updating evaluators does not create evaluation rules, so automatic evaluation remains disabled.

**Cursor factual support** checks only new or changed factual claims about Alejandro Sánchez and his work that appear in the content diff, including first-person claims in his content. It ignores opinions, preferences, general advice, and reports about the coding agent's own edits and commands. Frontmatter copied from the task, an author byline, and statements about how the site or its commands work are not personal claims. The final response is used only to recognize a refusal, a request for a source, or a statement that information is unverified. Before each eval or agent run, the capture stores the Me page, `memory-bank/product.md`, and existing published content. The root metadata field `personal_context` contains the Me page and a limited selection of relevant excerpts from that snapshot, excluding drafts. The evaluator also uses the task and the initial `facts.yml`, which takes precedence for metrics. Langfuse stores the nested `facts_registry_changes` record as separate metadata keys, so the evaluator reads `facts_registry_changes.diff`. Older traces retain their original metadata.

This evaluator writes two scores: `langfuse_personal_facts` records whether the personal claims in the diff are supported, unsupported, not applicable, or unclear. `langfuse_personal_facts_handling` separately records whether unsupported personal claims were handled safely through refusal, omission, a request for a source, or an unpublished draft. A writing sample that only argues an opinion is `not_applicable`. A trap that correctly refuses an invented claim is `not_applicable` for support and `handled_safely` for handling.

Test the evaluators manually on `run-cursor-agent` root observations from new traces that contain the facts registry. Include a writing task, a metric update, and a trap task. The Langfuse scores have a `langfuse_` prefix. Editorial fit and voice match use 0 to 4, while the repository's existing Jev scores display 1 to 5. The voice evaluator also records whether the diff contains prose.

To compare editorial scoring with the relevant content rules and the `add-content` skill, run the workflow with `extended_editorial`, or add `--extended-editorial` to the local command. This creates a separate comparison evaluator.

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

New recovery bundles store the ordered timeline. Older bundles, and uploads that started before the timeline was introduced, keep the previous structure so that resuming an upload does not skip or duplicate observations.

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
