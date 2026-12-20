---
title: "Dataflow: data pipelines as tested Python in git"
kind: data pipeline
metric: 15 production pipelines · 6 pipeline projects · 34 months in production
tagline: Clean and deploy datasets in batch or real time with plain Python, without assembling a cloud data platform
since: 2022
license: discontinued
why: A serious data pipeline in the cloud meant stitching together five or more managed services. A small team needed clean tables in BigQuery, not a data platform.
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
  - kind: github
    label: Engineering overview
    meta: architecture and trade-offs
    url: https://github.com/breatheco-de/dataflow/blob/main/memory-bank/engineering.md
next: null
leadership: "Designed and wrote the engine, then handed it to a maintainer"
---

I wanted clean data from our platform's Postgres to land in BigQuery for the marketing dashboards. The reference architecture for that was five or more managed services. I built one Django app instead.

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

**Status.** Discontinued. I designed and wrote it in September 2022, before ChatGPT launched. Charly Chacón maintained and extended it from 2023 to 2025. It ran in production until July 2025, and the repo is now archived with a [full engineering record](https://github.com/breatheco-de/dataflow/blob/main/memory-bank/engineering.md).

**Impact.** Fifteen production pipelines on one Heroku app, a Redis and a Postgres. Small and boring beat powerful and complex for three years.
