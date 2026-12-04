---
title: Caxton
tagline: A CMS designed to be operated by AI agents
since: 2026
why: A small team should run a large bilingual site around the clock without losing control.
back:
  label: alejandro sánchez products
  url: "/products"
links:
  - kind: web
    label: How we run our website with AI agents
    meta: case study + implementation PDF
    url: https://4geeks.com/en/blog/ai-tools/run-website-with-ai-agents-mcp-server
  - kind: web
    label: 4geeks.com
    meta: production site on Caxton
    url: https://4geeks.com
  - kind: docs
    label: Agent guardrails essay
    meta: architecture notes
    url: /posts/agent-guardrails-are-architecture-not-prompts
next:
  title: "MCP Server Standards"
  url: "/products/mcp-server-standards"
---

Caxton manages full sites — pages, blog, landings, products, SEO, translations, media — through a single MCP server. Four pieces matter:

- **Capability roles.** Each agent connects as Copy Editor, Layout Editor, Media Editor, SEO Specialist, Translator, Proposal Reviewer, Publisher, Platform Steward, or Swarm Orchestrator, and only sees that role’s tools.
- **Proposal flow.** Agents propose; a reviewer approves or blocks; only Publisher applies. Rules live in code (for example: reject an idea with no keyword volume or difficulty, or a 301 to a non-indexed page).
- **Diagnostics.** SEO, schema, broken links, render checks, and catalogs like a 404 log that turn into issues for agents.
- **Content agents.** Ideators, funnel-stage writers (TOFU / MOFU / BOFU), and an Orchestrator — triggered by proposal events and scheduled routines.

**Who it is for.** Teams that want agents to do repetitive site work while humans set rules and judge outcomes. Any MCP client (Claude, Grok, and similar) can operate the site without `AGENT.md` files or custom orchestration frameworks.

**Impact.** In five days, agents on its MCP server closed 229 verified production fixes, with activity in 23 of 24 hours and a 4.4% reopen rate. It runs [4geeks.com](https://4geeks.com) and [learning.mdc.edu](https://learning.mdc.edu) (Miami Dade College Continuing Education).
