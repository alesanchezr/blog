---
title: restdb
kind: api
tagline: Follow REST links into DuckDB — then sync as CMS content types
since: 2026
license: failed experiment
why: Turn any REST API into a SQL-queryable store that stays fresh and feeds a CMS without duplicates.
stack: "designed for: Rust core · Python and Node bindings · DuckDB"
back:
  label: products
  url: "/products"
links:
  - kind: web
    label: Related — Caxton CMS
    meta: intended CMS sync target
    url: /products/caxton
next: null
leadership: "none"
---

restdb was an experiment: an open-source library to pull data from any REST API, follow nested links and pagination, store it in DuckDB, and dump it as CMS content types. It failed at the design stage.

The cache was meant to learn TTL per endpoint from server signals, with no hand-written rules. The core was planned in Rust, with Python and Node bindings.

**Who it was for.** Developers who wanted a queryable SQL view of a REST API that stays current and syncs into a CMS without duplicating content.

**Status.** Failed. I ran it as an experiment and concluded the design pattern was wrong. Much of the ingest problem already exists in tools like dlt and Airbyte. No users.
