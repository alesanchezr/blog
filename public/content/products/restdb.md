---
title: restdb
kind: api
metric: 0.004 ms lookup vs 51.5 ms over the API in a 2026 rebuild
tagline: Point it at any REST API, get a SQL database that stays fresh
since: 2026
license: failed experiment
why: An API is an unreliable data connector. A local SQL copy that refreshes itself would not be.
stack: "Rust · DuckDB · planned Python and Node bindings"
back:
  label: products
  url: "/products"
links:
  - kind: github
    label: Reconstruction and benchmark
    meta: alesanchezr/restdb
    url: https://github.com/alesanchezr/restdb
  - kind: web
    label: Caxton CMS
    meta: intended CMS sync target
    url: /products/caxton
next:
  title: "Dataflow: data pipelines as tested Python in git"
  url: "/products/dataflow"
leadership: "Designed and built the Rust beta"
---

restdb was an experiment. The idea: point it at any REST API and get a SQL database that stays fresh.

You give it one endpoint. It follows every nested resource URL, recursively, until there is nothing left to explore, and saves the result as a cache you can query with SQL. Then it watches every URL it fetched and looks for signals to invalidate the cache. A developer could also set an invalidation rate by hand.

The goal was to stop depending on APIs as data connectors. An API can be slow, rate limited, or down. A local copy raises uptime and speed, and it becomes a backup if the API disappears.

**What I built.** A beta in Rust. I wanted instant results from SQL-style queries against an API, so I tested it hard for performance. It worked. The catch: it worked against my own API, one I had built for this.

**The numbers.** The beta is gone, so a small reconstruction is public at [alesanchezr/restdb](https://github.com/alesanchezr/restdb), with a benchmark anyone can rerun. Against a test API of 4,021 linked resources at 25 ms per request:

- A lookup that takes 51.5 ms over the API takes 0.004 ms on the local copy.
- A question that needs the whole dataset takes 16 ms locally and about 7 seconds over the API.
- Checking whether anything changed takes 6.99 s, the same as the first crawl, even when nothing changed.

![Benchmark chart: one student and its cohort takes 0.004 ms from the local copy and 51.5 ms over the API; average grade per cohort takes 16.1 ms from the local copy and 6.99 s over the API](/products/restdb/benchmark.svg)

The first two are why the idea was attractive. The third is why it did not scale. These figures describe the reconstruction, not the original beta.

**Where it came from.** Caxton has API connectors. A Caxton database backed by an API has to poll it on a schedule and build a cache to stay under rate limits. I thought restdb could do that job better, once, for every API.

**Who it was for.** Developers who wanted a queryable SQL view of a REST API that stays current, starting with Caxton's own API-backed databases.

**Why it failed.** A beta that only works against an API designed for it is not sustainable. Pointing it at other APIs would have brought these problems, and each workaround is configuration for one specific API:

- **Discovery.** Most APIs return IDs, not URLs. You can map `students[].cohort.id` to `/cohort/<id>` and restdb remembers it, but someone writes that mapping per API.
- **Invalidation.** Few APIs send reliable cache headers. The fallbacks are hooks that notify a change, or a fixed interval. Both are set up per path.
- **Rate limits.** Re-checking every resource costs one request each. That rules out large APIs and needs special rate rules for the rest.
- **Consistency.** The data changes while the crawl runs. Without help from the API, the copy is only eventually consistent.

Add those up and "point it at any API" becomes "describe your API in a config file." That is a declarative connector with a cache, and tools like dlt and Airbyte already cover most of it.

It was also too big a build for the size of the problem. Caxton's connectors already poll and cache well enough. restdb would have made Caxton better, but not by enough to justify the work.

**Status.** Failed. I deleted the code. What I kept is the conclusion: the zero-config promise was the whole product, and the beta only kept it because the API was built to fit.
