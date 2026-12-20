---
title: "Dataflow: data pipelines as tested Python in git"
kind: data pipeline
metric: 15 production pipelines · 6 pipeline projects · 34 months in production
tagline: Clean and deploy datasets in batch or real time with plain Python, without assembling a cloud data platform
since: 2022
license: discontinued
why: "Every data pipeline is two kinds of code: the logic that cleans the data, and the defensive code that makes sure it runs. A small team should only have to write the first."
stack: "Python · Django · Celery · Redis · Postgres · pandas · BigQuery · Google Cloud Storage · Heroku"
back:
  label: products
  url: "/products"
links:
  - kind: github
    label: Dataflow engine
    meta: archived · breatheco-de/dataflow
    url: https://github.com/breatheco-de/dataflow
  - kind: github
    label: Pipeline project template
    meta: offline authoring and test kit
    url: https://github.com/breatheco-de/dataflow-project-template
  - kind: web
    label: Positive and negative data engineering
    meta: the problem, as Prefect names it
    url: https://medium.com/the-prefect-blog/positive-and-negative-data-engineering-a02cb497583d
  - kind: github
    label: Engineering overview
    meta: architecture and trade-offs
    url: https://github.com/breatheco-de/dataflow/blob/main/memory-bank/engineering.md
next: null
leadership: "Designed and wrote the engine, then handed it to a maintainer"
---

Every data pipeline is two kinds of code. One cleans the data. The other makes sure the first one runs: schedules, retries, logs, statuses, and what happens when step four fails at 3 a.m. Prefect's founder calls the second kind [negative engineering](https://medium.com/the-prefect-blog/positive-and-negative-data-engineering-a02cb497583d), and says it eats most of a data engineer's time.

In 2022 we needed clean data from our platform's Postgres in BigQuery for the 4geeks.com marketing dashboards. The cleaning was a few pandas functions. Everything around them was the reference architecture: five or more managed services. I built one Django app that did the negative engineering, so a pipeline step could be just a function.

Dataflow runs data pipelines written as plain Python. Each cleaning step is one small function that takes DataFrames and returns a DataFrame. The steps live in a git repo with a `project.yml` manifest, and every step ships with its own unit test. The engine pulls the repo from GitHub, syncs the manifest into its database, and runs the steps in order. <mark>Pipelines are code, not configuration hidden in a UI.</mark>

**How it works.**

- **Batch and streaming, one code path:** a cron tick runs pipelines on a schedule. A `POST /stream/<pipeline>` call cleans a single record as it arrives. Both run the same transformation code.
- **One step per task:** each step runs as its own Celery task, saves its output, and queues the next step. A run can be aborted between steps, and each step keeps its own status and logs.
- **Graphs without a DAG language:** one pipeline's destination table can be another pipeline's source. The events project merges two cleaned sources and then explodes tags into a second table, all from plain manifests.
- **Test on a laptop:** the [project template](https://github.com/breatheco-de/dataflow-project-template) runs a whole pipeline locally against CSV files, with fixture tests that fail when a step changes nothing.
- **Debug without a shell:** every `print` a step makes is captured and shown in the admin, next to the exact data the step produced.

**What ran on it.** Six pipeline projects with 15 pipelines, processing thousands of records per day for 4geeks.com:

| Project | What it did |
|---------|-------------|
| Lead collection | A 10-step cleaning chain for form entries: ad-click attribution, duplicates, lead type, phone country, location |
| Events | Merged events with registrants and check-ins, then broke attendance down by tag |
| Public support | Turned Slack support channels into question and answer datasets |
| Attributed events | Linked anonymous website visitors to known users in analytics events |
| User activity | Backed up assignments and subscriptions into the warehouse |

**Who it was for.** Small and mid-sized teams with data-literate engineers or analysts who need a warehouse table kept in sync with a cleaned copy of production data. The first and main user was the 4geeks.com data and marketing team.

**The trade-offs.** It was built for one trusted team, and it shows. Steps run with `exec()` inside the worker, so it is not a multi-tenant sandbox. Extract queries lived in the admin, not in git, so pipeline-as-code stopped at the extract step. BigQuery reads were capped at 50,000 rows. The engine did not know about dependencies between pipelines, so downstream tables caught up on their own schedule.

**Why we moved to Prefect.** [Prefect](https://www.prefect.io/) sells the same idea. You write plain Python, and the engine owns the defensive code. The mapping is almost one to one:

| Dataflow | Prefect |
|----------|---------|
| A transformation: `run(df) -> df` | A `@task` |
| A pipeline in `project.yml` | A `@flow` |
| `LOADING`, `OPERATIONAL`, `CRITICAL`, `ABORTED` | Task and flow run states |
| Celery retries with backoff | `retries` on a task |
| `run_pipeline` on a 10-minute cron | A deployment with a schedule |
| Captured `print` output in the admin | Run logs in the UI |

Prefect does it for any workload, with a company maintaining it full time. Once that was true, our own engine was a cost, not an advantage. <mark>Dataflow was right about the problem. It did not need to be ours to solve.</mark>

**Status.** Discontinued. I designed and wrote it in September 2022, before ChatGPT launched. Charly Chacón maintained and extended it from 2023 to 2025. It ran in production until July 2025. We archived it and moved our pipelines to Prefect. The repo keeps a [full engineering record](https://github.com/breatheco-de/dataflow/blob/main/memory-bank/engineering.md).

**Impact.** Fifteen production pipelines on one Heroku app, a Redis and a Postgres. Small and boring beat powerful and complex for three years.
