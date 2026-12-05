---
title: MCP Server Standards
metric: published design notes
kind: pattern
tagline: Design MCP servers so the server — not AGENT.md — guides the agent
since: 2026
why: Put the rules in code. The model can be wrong; the server still validates.
back:
  label: products
  url: "/products"
links:
  - kind: web
    label: How we run our website with AI agents
    meta: experiment write-up + PDF guide
    url: https://4geeks.com/en/blog/ai-tools/run-website-with-ai-agents-mcp-server
  - kind: docs
    label: Agent guardrails essay
    url: /posts/agent-guardrails-are-architecture-not-prompts
  - kind: web
    label: Caxton (reference implementation)
    url: /products/caxton
next:
  title: "OnHundred protocol"
  url: "/products/onhundred"
leadership: "none"
---

MCP Server Standards is a design pattern for MCP servers that agents can operate without `AGENT.md` or client-side skills. The server itself is the graph that guides the agent. Caxton is the production reference implementation.

A shared response helper gives every tool:

- **One envelope, three states.** `ok` (succeeded), `fail` (retrying will not help), `actionRequired` (a decision is needed; nothing was written).
- **Soft gates.** On ambiguity, the server writes nothing and returns options.
- **Stable warning codes.** Failures report a code, not only prose.
- **`next_actions`.** Suggest the next tool. Tools are nodes; `next_actions` are edges; gates are guarded transitions.
- **Discovery path.** How a new agent learns what it can do — for example `check_capability` and `get_current_user`.

**Who it is for.** Developers building MCP servers who want model-agnostic behavior: switch Claude, Grok, or ChatGPT without rewriting instructions.

**Impact.** Documented in the [AI agents + MCP case study](https://4geeks.com/en/blog/ai-tools/run-website-with-ai-agents-mcp-server), with Caxton’s results as evidence and a downloadable implementation guide.
