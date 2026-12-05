---
title: Caxton
metric: 100% of site edits by agents · 5.9× organic clicks in 5 months · PageSpeed 35 → 96
kind: cms
tagline: A CMS designed to be operated by AI agents
since: 2026
why: A small team should run a large bilingual site around the clock without losing control.
stack: "Node · Express · React (SSR) · Vite · Zod · SQLite (Drizzle) · Sidequest · Qdrant · MCP SDK"
back:
  label: products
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
leadership: "Built and operates an agentic CMS on production marketing sites"
---

Caxton manages full sites — pages, blog, landings, products, SEO, translations, media — through a single MCP server. Four pieces matter:

- **Capability roles.** Each agent connects as Copy Editor, Layout Editor, Media Editor, SEO Specialist, Translator, Proposal Reviewer, Publisher, Platform Steward, or Swarm Orchestrator, and only sees that role’s tools.
- **Proposal flow.** Agents propose; a reviewer approves or blocks; only Publisher applies. Rules live in code (for example: reject an idea with no keyword volume or difficulty, or a 301 to a non-indexed page).
- **Diagnostics.** SEO, schema, broken links, render checks, and catalogs like a 404 log that turn into issues for agents.
- **Content agents.** Ideators, funnel-stage writers (TOFU / MOFU / BOFU), and an Orchestrator — triggered by proposal events and scheduled routines.

![Caxton's Agent Swarm screen on the Proposals tab: counters for ideas, edits and notes with open, done and rejected totals, and a list of open proposals showing the agent that proposed each one, the reviewer agent, and its blockers](/products/caxton/agent-swarm-proposals.png)

The Agent Swarm screen. Every change an agent wants to make is a proposal with an author, a reviewer and its blockers, and this is where staff watch the queue.

**Who it is for.** Teams that want agents to do repetitive site work while humans set rules and judge outcomes. Any MCP client (Claude, Grok, and similar) can operate the site without `AGENT.md` files or custom orchestration frameworks.

**Impact.** **100%** of production CMS edits ship through agents — no one clicking around the CMS. From mid-September through December 1, 2026 they filed **1,891** proposals and landed **990** page edits (1,425 approvals; 468 validation issues resolved in the last 60 days; 63 reopens). Organic clicks grew **5.9×**: from **1,019** in the first two weeks of July to **6,046** in the two weeks ending December 2 (Search Console, web search). Impressions grew **7.9×** over the same windows, from 195,215 to 1,537,586. PageSpeed went **35→96**.

![Google Search Console for 4geeks.com, July 1 to December 3, 2026: 39.8K total clicks and 8.68M total impressions, with daily clicks rising from under 100 to about 500](/products/caxton/search-console-jul-dec-2026.png)

The September five-day cold-start run closed **229** verified fixes at a **4.4%** reopen rate. It runs [4geeks.com](https://4geeks.com) and [learning.mdc.edu](https://learning.mdc.edu) (Miami Dade College Continuing Education). Case study: [How AI agents shipped 990 edits](/posts/how-ai-agents-shipped-990-edits-through-one-mcp-server).
