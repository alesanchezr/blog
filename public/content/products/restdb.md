---
title: restdb
kind: api
tagline: Follow REST links into DuckDB — then sync as CMS content types
since: 2026
license: in design
why: Turn any REST API into a SQL-queryable store that stays fresh and feeds a CMS without duplicates.
stack: "planned: Rust core · Python and Node bindings · DuckDB"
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

restdb is an open-source library in design: pull data from any REST API, follow nested links and pagination, store it in DuckDB, and dump it as CMS content types.

The cache would learn TTL per endpoint from server signals — no hand-written rules. Core planned in Rust, with Python and Node bindings.

**Who it is for.** Developers who want a queryable SQL view of a REST API that stays current and syncs into a CMS without duplicating content.

**Status.** In design. Much of the ingest problem already exists in tools like dlt and Airbyte; the differentiator under consideration is nested-link following plus the CMS output layer. No users yet.
