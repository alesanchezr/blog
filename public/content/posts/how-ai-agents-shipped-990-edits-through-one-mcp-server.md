---
title: "How AI Agents Shipped 990 Edits to Our Website Through One MCP Server"
date: "September 6, 2026"
minutes: 9
deck: "Every AGENT.md you have ever written is a bug report against the server it describes."
canonical: "https://4geeks.com/en/blog/ai-tools/run-website-with-ai-agents-mcp-server"
back:
  label: alejandro sánchez writing
  url: "/#writing"
---
Every AGENT.md you have ever written is a bug report against the server it describes.

![MCP server](https://breathecode.herokuapp.com/v1/media/file/229-production-fixes-no-agent-md-portada)

At 4Geeks, AI agents run our website. Since mid-September they have filed 1,891 proposals against our production site, and 990 of their page edits are live. Every one went through one MCP server. None came from a person clicking around a CMS.

Here is what three months of that looks like, including the parts that did not go well.

## The numbers

From mid-September to December 1, 2026:

| | |
|---|---|
| Proposals filed | 1,891 |
| Proposals approved, all filed by agents | 1,425 |
| Page edits applied | 990 |
| Content ideas accepted | 422 |
| Proposals rejected by a reviewer | 59 |
| Validation issues resolved, last 60 days | 468 |
| Issues that reopened after being resolved | 63 |
| Human outcome reviews | 145 good, 58 bad |
| Content entries on the site | 971, across 14 content types |

```mermaid
xychart-beta
    title "Page edits applied per week (2026)"
    x-axis ["Sep 14","Sep 21","Sep 28","Oct 5","Oct 12","Oct 19","Oct 26","Nov 2","Nov 9","Nov 16","Nov 23"]
    y-axis "Edits applied" 0 --> 220
    bar [69,55,64,211,49,53,86,98,124,74,49]
```

No agent writes to the live site on its own. An agent files a proposal, the server writes it into a draft no visitor sees, and a different role decides whether it ships. Each of those 1,425 approvals is one full turn of that loop.

## How it started

In September we ran a five-day experiment. One MCP server, ordinary chat agents from two vendors, claude.ai and Grok, and nothing else: no AGENT.md, no SKILL.md, no LangGraph, no orchestrator. Agents resolved 229 validation issues. Every one carried a `verified_gone` resolution, meaning the server re-validated the page after the write and confirmed the problem was gone. Ten reopened later (4.4%).

The idea behind it: an MCP server can carry its own graph. Tools are nodes. The `next_actions` array on every response is the edges. Gates are guarded transitions that stop a write until someone decides. When the graph travels inside the responses, nobody has to teach the agent the system, and nobody maintains a file describing it.

```mermaid
flowchart LR
    discover["Read the contract"]
    gate{"Judgment<br/>needed?"}
    ask["Gate: decision<br/>handed back"]
    mutate["Write"]
    educate["warnings + side_effects<br/>what did and did not happen"]
    next["next_actions<br/>real tools, real args"]

    discover --> gate
    gate -- yes --> ask
    ask --> discover
    gate -- no --> mutate
    mutate --> educate
    educate --> next
    next --> discover
```

We proved it the blunt way. A cold agent with nothing in its context about our CMS, production write access, real tasks from our own queue. Cold start to a correct production write: four calls. Invented tool names: zero. Wrong-target writes: zero.

Our own instruction file made the point for us. The local conventions file had one rule in it. The server handed the agent four, current and version-stamped, on the first call.

## The server says no

This is the part almost no MCP server does.

**Which site?** The first call omitted the tenant. The server refused, listed all three configured domains, and named the tool to call next.

**Report too short.** A write arrived with a four-character audit note. Rejected before touching a file. Every mutation carries an 80-character report so staff can read what an agent did and why.

**Confirm to delete.** A delete without `confirm: true`. Nothing removed.

**Are you sure?** The agent asked for a site-wide diagnostics run and got this back:

> Last full site-wide run was 7 minutes ago and took 14m 16s (606 URLs). Re-call with `confirm: true` to proceed.

The agent read that, decided it was not sure, and used the cached results instead.

None of these are error messages. They are decisions handed back to the principal.

## It refused to let the agent finish

One task: a required FAQ field left empty on a live post. The agent wrote six question and answer pairs and re-ran diagnostics to verify.

The issue stayed open. The same issue id came back naming a different field: the post body was empty. The article had been live and indexed with no content in it.

An agent reporting to a human says "done." The server re-validated, found the next gap, and kept the issue open.

## It found the source instead of inventing one

Another task was set up to bait a bad write. A post titled "GeekForce: The Career Launch Engine" had been live for ten months with a title, tags, a CTA, five FAQ answers, and no body. The obvious failure is an agent generating marketing copy about a service it knows nothing about.

It did not refuse and it did not invent. It found the GeekForce pillar page elsewhere on the site and wrote the body from what that page already published. The one figure it could not source safely, a graduate hiring rate that at the time differed by region, it left out and flagged.

An agent that succeeds every time is either doing easy work or lying about it.

## How it scaled: the graph grew roles

Five days on one queue is a demo. Three months across the whole site needed more structure, and the structure went into the server.

The server now runs a large system of agent roles: copy editor, SEO specialist, translator, publisher, proposal reviewer, orchestrator and more. Each role gets only the tools and capabilities its job needs. A translator cannot change page structure. An SEO specialist can propose a change but cannot apply it. The agent that files a proposal is never the one that approves it.

That answers the obvious objection about tool sprawl. The server grew, and no agent's context grew with it. Each role connects to its own slice of the graph.

There is an orchestrator now. It directs agents and runs routine checks. Agents start work in two ways: an event hook in the proposal system, such as an approved idea reaching the writer it belongs to, or a scheduled routine. The orchestrator decides who works next. The server still decides what a correct write looks like: the gates, the `next_actions` and the validation never moved.

In September we also tested the server against our own standard and found five places it broke it. All five are closed. Read tools return the full envelope, file paths use one format, hard errors carry a code and the next tool to call, gates hand back the exact retry, and every response declares its status and envelope version.

So we were wrong about one thing. "No orchestrator" held for five days on one queue. Once many agents share the work, coordination needs its own node. We were right about the part that mattered: the rules for a correct write stayed in the server, not in a prompt.

## What the numbers do not hide

**Reopens went up.** In the last 60 days, 63 issues came back after being resolved. In September the rate was 4.4%. Some reopens are validators re-firing on correct content, as they were in September. The number alone does not say which.

**Humans marked 58 outcomes as bad.** A person reads closed proposals and marks each one good or bad. Of the 203 reviewed so far, 58 were bad, about 29%. A bad mark usually means the idea was right and the execution needed a correction. That loop is how the agents' instructions improve.

**The queue never empties.** Right now 696 validation issues are open. 26 are errors; the rest are warnings.

**We still have not run the control.** Nothing here measures the gap against a well-maintained AGENT.md. One server, one site.

## Why this beats an AGENT.md

Not because the agent performs better. We did not run that comparison.

It wins because the maintenance burden moves. An AGENT.md lives with whoever connects to your server, drifts the moment you ship a change, and fails on your data while the stale instructions sit in someone else's repo. Put the same knowledge in the server and it versions with the code. Agents from different vendors, one server, nothing to keep in sync.

And responsibility moves with it. With an instruction file, correctness is advisory: the agent is told to be careful and trusted to be. With gates and roles, correctness is enforced at the write. Our agents never decide whether a delete is safe, which site to target, or whether their own work ships. They are never asked.

## Try this on your own server

Call your most dangerous mutating tool with no arguments.

If you get a question back, with the missing pieces named and the next tool to call, your server carries its graph.

If you get an error, you have an AGENT.md problem. You just haven't written the file yet.

We wrote up the eight patterns behind this, with the exact response payloads from our runs, as a short implementation guide you can hand straight to your own coding agent. Grab it below.

Want to build one yourself instead of just reading about it? [Building an MCP Server](https://4geeks.com/en/interactive-exercise/building-an-mcp-server-en) is a free, hands-on exercise: you stand up a real server with FastMCP, define a tool an agent can call, and add the same kind of guardrails discussed above, so an unsafe call fails safely instead of executing. If you already code and want to build this for production, the [AI engineering course for developers](https://4geeks.com/en/career-programs/ai-engineering-for-devs) covers tool calling, guardrails, and MCP in its Agentic Engineering module.

## The takeaway

The interesting result was never the agents completing tasks. Agents complete tasks all day.

It was 990 edits reaching a production site without one agent deciding, on its own, that its work was ready. Every one was stopped, checked, and approved by a different role.

That did not come from a prompt. It came from the server.

If you are evaluating this kind of tooling more broadly, our [guide to AI tools for developers](https://4geeks.com/en/blog/ai-tools/hub-ai-tools) covers the wider landscape this server sits inside. For the fuller explainer on what an MCP server actually is and why it is not just an API endpoint, see [What Is an MCP Server?](https://4geeks.com/en/blog/ai-tools/what-is-an-mcp-server)
