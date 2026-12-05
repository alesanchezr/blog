---
title: LearnPack v2
kind: platform
tagline: Cloud LearnPack for companies — one course graph, auditable progress
since: 2026
license: under development
why: Sell AI adoption with evidence — graded deliveries and where teams get stuck — not just course seats.
stack: "planned: Vercel · Cloudflare · Postgres on Neon · MCP server"
back:
  label: products
  url: "/products"
links:
  - kind: web
    label: LearnPack today
    meta: open-source CLI and platform
    url: /products/learnpack
  - kind: web
    label: learnpack.co
    url: https://learnpack.co
next:
  title: "Roleplay"
  url: "/products/roleplay"
leadership: "none"
---

LearnPack v2 is under development: take LearnPack to the cloud for companies so each employee takes a course without installing anything.

The package compiles once into a shared course graph. Each employee is an enrollment record pointing at that graph. A deterministic engine picks the next step; the tutor agent only teaches inside the current step, so it cannot invent curriculum and progress stays auditable. An MCP server lets Claude, ChatGPT, or Grok be the session frontend while the server keeps authority over grading and progress.

Engagement signals (frustration, disconnect) stay individual for the 4Geeks team; employers see aggregates. Planned stack: Vercel and Cloudflare, Postgres on Neon. The open-source CLI remains for free learning.

**Who it is for.** Companies buying AI adoption with measurable completion — not vanity course catalogs.

**Status.** Under development. No users yet; impact not evaluated.
