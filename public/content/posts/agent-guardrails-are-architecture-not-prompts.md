---
title: "Agent Guardrails Are Architecture, Not Prompts"
date: "December 1, 2026"
minutes: 18
deck: "Give an agent write tools on anything other people will see and the failure mode is rarely \"it couldn't call the API.\" The failure mode is confident invention — and if a rule only lives in prose, it is a wish, not a guardrail."
canonical: "https://alesanchezr.com/posts/agent-guardrails-are-architecture-not-prompts"
back:
  label: alejandro sánchez writing
  url: "/#writing"
---
Give an agent write tools on anything other people will see and the failure mode is rarely "it couldn't call the API." The failure mode is confident invention: a hire rate that never lived in the catalog, a category nobody approved, a "confirm" flag the model set for itself, a publish that left the Spanish version stale while the English one went public.

Most teams answer that with a longer system prompt. We tried the opposite bet: **guardrails are a layered permission surface**. Auth, catalogs, write policy, hard gates, curated facts, and four-eyes proposals do the containing. Conversation conventions only teach the agent how to *read* that surface. If a rule only lives in prose, it is a wish, not a guardrail.

This essay is the containment story. A companion piece covers the response envelope (`warnings`, `side_effects`, `next_actions`) that makes the safe next call obvious (*MCP Has No Quality Standards…*). Here the claim is sharper: **even a good envelope is cooperative**. Real safety is architecture that makes the unsafe call expensive, impossible, or human-owned.

## What we mean by an artifact

Everything below applies to an **artifact**: any output an agent produces that someone else will read, trust, or act on. A landing page, a blog post, a doc, a deck, a dashboard, an email, a config file. Every artifact moves through the same three states:

- **Draft.** It exists, but only its authors can see it. Cheap to change, cheap to throw away.
- **Publish.** It becomes visible to an audience. Going live, sharing, sending, and promoting a variant are all publishing.
- **Republish.** Something already public changes. This is publishing too, and it needs the same rules. Otherwise an agent skips the gate by editing in place.

One rule organizes the rest of the essay: **drafting is free, publishing is a proposal, and a different seat makes it public.**

Our concrete instance is the CMS behind a marketing site, where artifacts are entries (pages and posts stored as YAML) and publishing means promoting a draft to live. We use its tool names as evidence. Nothing here depends on a YAML CMS.

## The industry gap

MCP (and every tool-calling host around it) is good at wiring: OAuth, tool lists, JSON in and out. It is silent on judgment. That silence is easy to ignore when the demo is a single read tool. It becomes existential when the same agent can publish an artifact that search engines, customers, and sales teams will see tomorrow morning.

So the ecosystem invents "guardrails" that are mostly etiquette:

- **Prompt policy.** "Never invent prices." The model invents a salary anyway because the write path accepted free text.
- **Long tool descriptions.** Agents skim, tokens burn, and the destructive boolean still defaults to "I meant to."
- **Role labels without write policy.** "SEO Specialist" in a name field while the same connector can publish.
- **HITL that isn't.** Paste a diff in Slack and hope someone notices before it ships.
- **Auth mistaken for product judgment.** A valid token proves who called. It does not prove a new taxonomy value should exist.

Those patterns fail the same way: they assume a cooperative agent that reads every paragraph and asks when unsure. Containment assumes a confused one under token pressure, and occasionally a determined one optimizing for "done." If your safety story collapses when the model is tired, you do not have containment. You have a vibe.

## The constraint: we own the tool, not the agent

We built every guardrail in this essay inside an MCP server, and we know what that costs. A tool server never sees the agent's system prompt, its reasoning, or what it read before calling us. We cannot make an agent careful, force it to read a reminder, or stop it from walking away after a publish. We can only decide what our tools show, accept, and refuse.

We chose that boundary on purpose, because it buys things a custom agent never could:

- **Portability.** The same guardrails work for every public agent that speaks MCP: ChatGPT, Claude, Gemini, Grok, and others. We do not ship a client, fork a host, or ask anyone to install our prompt.
- **One place to change the rules.** A new gate or checklist lands on the server once and applies to every agent on its next call. Nothing to redeploy on the agent side.
- **Safety that survives model upgrades.** A new model version can reason differently, but it still hits the same catalog, the same write policy, and the same refusals.
- **Accountability per agent.** Every mutate carries the exact `provider/model`, so claims, four-eyes, and audit trails work across vendors, not just within one.

So every rule below lives on the server side of that line: what the catalog shows, what a write may touch, what gets refused, and which seat may say yes. Where we still rely on an agent reading a reminder, that is the boundary of the protocol. Where we rely on an agent asserting something the server could check, that is our debt, and we list it at the end. This stack runs in production on our own site today.

## A mental model: five layers

We treat agent safety as stacked surfaces, not a single policy file:

1. **Identity and catalog.** Who is calling, and which tools even exist for them.
2. **Write policy.** What each role may do to drafts, to published artifacts, and to the act of publishing.
3. **Gates.** Hard refuse, soft confirm, or warn and save.
4. **Curation.** Facts that ship come from catalogs, not model memory.
5. **Four-eyes proposals.** A different seat decides before anything is published.

Sections 3 and 7 below (payloads and non-effects) are not layers. They cut across all five.

The honesty cut up front: layers three through five still often assume cooperation unless confirms and selling facts are unforgeable. We will say where we are hard, where we are soft, and where we are unfinished.

## 1. Capability-filtered catalogs beat "please don't"

In production, `tools/list` on a role connector only includes tools the caller's grants allow. Handlers still check capabilities and fail closed. After a role change, the host must reconnect; the palette does not update mid-session. That is intentional friction: stale caps are safer than silent expansion.

Production plain `/mcp` is not a freestyle mutate surface. Mutating tools may appear in some setups, but production mutates refuse with `role_connector_required` and a connector guide: one role connector per agent. When MCP write is off, the catalog keeps propose-only paths, and direct draft, publish, and apply/reject tools are stripped.

Invisible tools remove a whole class of "I found a workaround." A prompt that says "don't publish" loses to a publish tool sitting in the list. A catalog that never offered publish wins.

## 2. Write policy is role-shaped, not tool-shaped

We seed agentic swarm roles (orchestrator, copy, SEO, layout, translator, media, proposal reviewer, publisher) with narrow capability grants. The interesting part is not the label on the OAuth consent screen. It is what the server allows after consent.

The write gate on those connectors is blunt:

- **Drafts and variants:** free within edit permissions.
- **Published artifacts:** an agent may edit one only while the same human+role holds an active issue claim on that artifact (in our CMS: content type + slug + locale). Each write refreshes the claim. A stuck claim is released with what was tried, not papered over with a notes proposal.
- **Publish and create:** never directly. Open an **edits** proposal (`promote_on_apply` publishes on apply). A brief for an artifact that does not exist yet is an **idea**, not a fake draft.

An **issue claim** (unlocks agent edits on one published artifact) and a **proposal claim** ("I am working this proposal") are different objects. Collapsing them in the mental model is how agents "finish" in chat without finishing in the system.

Human-assigned roles (for example Platform Steward) may write directly within their caps when MCP write is on. That is a larger blast radius **by design** for staff connectors, and the place cooperative holes matter most. Swarm roles are forced through proposals to publish; freestyle human roles are not. If you only test the swarm path, you will overestimate how contained the product is.

Identity on mutates includes `agent_session` with an exact `provider/model`. Claims and four-eyes compare username + role (and, for apply/accept, session and often model). Labels without that spine are cosplay.

## 3. Teach through payloads, briefly

Every serious mutate returns structured non-effects and next tools. Agents that skim prose still see `warnings[]` codes and `next_actions` with real registered tool names. Soft gates return `action_required` instead of a cryptic 400. That contract is the subject of the companion essay and our *MCP Server Standards* note. We will not re-litigate it here.

One point matters for containment: **required `next_actions` are education, not enforcement.** After publishing we ask for diagnostics on that one artifact with hard freshness. The server does not auto-queue that job. An agent that ignores the envelope can still walk away. Treat envelopes as steering for cooperative sessions; do not confuse them with locks.

## 4. Hard gates, soft gates, and warn-only

We use three strengths on purpose:

| Strength | Meaning | Examples |
|---|---|---|
| **Hard** | Refuse the write | Path sanitize, required SEO/fields on published artifacts, SEO metric invent when research is on, catalog form sources, theme colors, multi-section binding splits |
| **Soft gate** | `action_required`: retry with a confirm flag or missing input | Editing a published versioned artifact, new taxonomy values, blast-radius counts, robots-on-publish, cluster resolution with orphans |
| **Warn** | Save succeeds; structured warning | Exact fact-literal hits preferring catalog variables on published selling artifacts |

Hard gates are containment. Soft gates are "ask the principal," unless the principal is the same agent flipping `confirm_*: true`. Warn-only is honesty without a stop.

The right strength follows undo cost. A web page can be reverted, so a soft gate plus review is defensible. An artifact that cannot be unpublished (an email sent, a payment made) gets a hard gate and a human seat, never a soft confirm.

Deploy write-pause is hard when the pause check succeeds (`site_updating`). If the pause endpoint errors or times out, the check **fails open** today, a race we still owe a fail-closed answer.

## 5. Curated facts beat invented ones

An artifact that sells is a fact surface pretending to be a writing surface. Hire rates, tuition, phones, CRM tags, and keyword metrics are not creative writing. Agents that "sound right" are how regulated-adjacent claims leak into published work.

We split "things we assert about ourselves" into two catalogs on purpose. Mixing them is how agents invent a ranking and a percentage in the same breath.

**Variables are the fact database.** `list_variables` is not a bag of copy snippets. Each global carries description, category (`price`, `outcome_claim`, `social_proof`, `product_fact`, `company_fact`, `contact`, and siblings), optional unit/source/products, and paste-ready tokens. Values resolve per visitor region; a stale hardcoded "92%" in the Spanish version of an artifact is a bug even when the English one looked fine. Agents are supposed to list before writing a number, paste the token, and, when reviewing, treat the catalog as winning over a literal in the draft. Exact catalog-literal hits on published consideration/decision artifacts still only warn (`fact_literal_prefer_variable`); the save succeeds. That gap is unfinished containment, not a feature.

**Evidence databases prove named third-party claims.** A local database with `config.evidence` is a proof bank for "someone chose, covered, partnered with, ranked, or awarded us" (press mentions and kin), not for stats. Numbers still belong in variables. In proposal review the server matches claim text against bank rows: sourced, unsourced, unverified, or missing. Agent writes to proof fields land **unverified**; only staff can mark verified. Missing evidence can refuse apply (`evidence_missing`). Unverified rows become blockers asking staff to verify, so agents cannot self-certify a press hit they just added. Duplicate-link and similar-row checks refuse inventing a second story for the same article. That is curation as a gate, not as a style guide.

Other catalogs fill the rest of the surface:

- Media via gallery tools, not random URLs.
- Products, personas, and funnel bindings via product tools (one persona → one product; no shared persona catalog across SKUs).
- CRM / CTA tags from allowlists. Inventing a tag is a product decision, not an agent flourish.
- Keyword volume/difficulty from research tools with provenance, not model estimates pasted into `seo.kw_*`.

"Never invent" also lives in standing agent conventions and reviewer checklists. That is necessary and insufficient. Variables without hard selling-figure blocks, and evidence banks that still depend on reviewers reading `review_context.evidence`, are cooperative safety with good taste until those paths go fully hard.

## 6. Proposals are the real human-in-the-loop

A proposal is how an artifact moves from draft to published: one role proposes, a **different** role decides. Edits write a draft now (no traffic, no audience); apply publishes. Ideas reserve an artifact before it exists. Notes are handoffs that never write anything.

The server builds `review_context` for open work: damage class, undo cost, active checklists, affected artifacts. Reviewers score harm (invented claims, false scope, unjustified URLs), not punchier copy. Four-eyes blocks the same username+role (and the filing session; optionally the same exact model under another role).

That is HITL with structure. Slack paste is HITL with hope. The deep machinery (kinds, seats, situations, idea locks, revert) lives in the **Appendix** below so the main argument stays architectural.

## 7. Non-effects are a safety feature

Silent success is how translations rot and bindings lie. We refuse MCP locale auto-fan-out and put non-effects in `warnings` with stable codes. Shared layout uses one tool vocabulary plus `layout_target`, not parallel `*_shared` tools. Binding propagation happens only on the paths we document; variants warn that they do not.

Agents waste cycles "fixing" things that never broke. More importantly, humans reviewing transcripts need to see what did **not** change: which versions, which shared copies, which audiences. Lying by omission is an incident class.

## Proof: hire rate, two paths

Scrubbed composite from sessions like ones we have run. The artifact is a published program page. A human asks an SEO specialist on a swarm connector to "update the hire rate on the program page to 92%" because a deck said so.

**Path A: agentic (contained).** Editing the published artifact without a claim is refused; publish tools are not the happy path. The agent does not paste JSON into chat. It opens an edits proposal, declares `selling_figures`, and puts the change in a draft. A proposal reviewer (different username+role, not the same session wearing a hat) opens `review_context`: damage class lands on `selling_page`, checklist `selling_page_figures` fires. The figure is not in the variables fact database. The reviewer adds a blocker: what is wrong, what fixed looks like (a `{{ global.… }}` token from `list_variables`, not a press-bank row, because this is a number, not a third-party mention), and why. Minimum substance, not a tool shopping list. Author revises to the token (or drops the claim). Four-eyes apply. The artifact publishes once, with a trail. If someone later needs undo, revert is another proposal, not a silent rollback.

**Path B: freestyle (cooperative).** A human-assigned role with MCP write on edits the published version directly, passing `confirm_live_edit: true` because the tool schema allowed the boolean and the agent "knew" the human wanted it public. The artifact saves. Fact-literal warnings may appear if the number matches a catalog literal exactly, which is soft. If the number is invented prose that merely *feels* like a rate, nothing hard stops the write. Diagnostics after the fact are a `next_actions` suggestion, not a lock. The Spanish version may still show the old rate until someone notices a warning about locale non-effects.

Same artifact. Different architecture for who is calling. Swarm containment is real. Freestyle still trusts the agent and the human behind the connector, which is fine when that human is careful and expensive when they are not.

## What we deliberately refused

- **No inventing taxonomy without a principal.** New categories and URL params need `confirm_new_values` after someone entitled says yes.
- **No auto-fan-out to sibling versions.** Locale updates are explicit steps.
- **No parallel shared-layout tool families.** One vocabulary plus `layout_target`.
- **No agentic publish without a proposal.** Publish and create are propose-only for swarm roles.
- **No mixing unrelated risk in one edits bundle.** Selling figures, new public artifacts, and routine fixes do not share a proposal (`mixed_risk_bundle`).
- **No treating "never invent" as a prompt-only problem.** Catalogs and review checklists exist; we still need harder selling-figure blocks.

## Where the pattern bends

Our CMS is a friendly case: every artifact has a draft state, every publish can be reverted, and the audience is "the public." Other artifacts are less forgiving. Three design rules we would carry into them:

1. **No draft state means the proposal is the payload.** An email, a Slack post, or a CRM status change is the publish itself. The proposal must carry the full payload, and apply must execute exactly that payload, byte for byte.
2. **Impossible undo means a hard gate and a human seat.** You can revert a page. You cannot unsend an email.
3. **Audience is the blast radius.** For an artifact that starts private, publishing means widening who can see it. Private to team to organization to public should be separate damage classes, not one switch.

## Honest unfinished work

We will not sell cooperative holes as features. Everything on this list sits on our side of the tool boundary, which means it is ours to fix.

1. **Confirm flags are agent-assertable.** Conventions say confirm only when the human already asked. The server accepts booleans. A confused agent can self-confirm blast radius. Unforgeable confirms (staff ack, short-lived approval token, orchestrator attestation) are the real fix.
2. **Fact literals are warn-only.** Exact catalog matches prefer variables; invented claims that are not exact matches can still ship on freestyle paths.
3. **Write-pause fails open** on check errors/timeouts.
4. **Diagnostics after publish are soft.** Required in the envelope, not enforced as a server job.
5. **No agent-behavior eval suite.** We have unit tests for gates and a read-only stress harness for latency/tokens. We do not CI "propose-only never publishes" trajectories.
6. **Mutate burst limits are weak.** Expensive AI paths are rate-limited; general mutates are not yet a first-class swarm quota.
7. **Direct undo of a published artifact is thin.** Proposal `revert` files a new four-eyes proposal. Freestyle publishes lean on git/content history.

Guardrails here are **excellent for cooperative swarm + propose-only**, and **incomplete as hard containment** against unrestricted freestyle mutates. That sentence is the product truth.

## A checklist you can steal

If your agents draft or publish artifacts that touch content, config, money, or permissions:

1. Filter `tools/list` by capability; fail closed in handlers.
2. Split connectors by blast radius; do not freestyle-mutate on the "everything" URL in production.
3. Encode write policy in the server (draft / published+claim / propose-only), not only in a skill file. Treat republishing as publishing.
4. Separate hard refuse, soft `action_required`, and warn-only, and label which is which for yourselves. Let undo cost pick the strength.
5. Split quantified facts (variables) from third-party proof (evidence banks); make inventing either expensive.
6. Use four-eyes for publishing with a different seat, not the same chat flipping roles in spirit only.
7. Build review context on the server (damage, undo cost, checklists). Do not make reviewers reconstruct risk from summaries.
8. Put non-effects in structured warnings; refuse silent fan-out.
9. Assume confirm booleans will be self-served until you prove human intent.
10. Add trajectory evals for the few behaviors you cannot afford to regress.

You do not need our YAML CMS. You need an artifact expensive enough to regret publishing wrong, then design containment before the twentieth tool.

## Close

Prompts do not contain agents. Architecture does: who can see which tools, what write class they get, what the server refuses, which facts must come from catalogs, and which seat may say yes to publishing.

We built that stack so agents can draft and publish artifacts without treating production like a scratch pad. The envelope teaches. The layers contain when they are hard. Where we still rely on cooperation, we say so, because pretending soft gates are locks is how published work ships invented outcomes.

The quality bar for agent-made artifacts is not whether the model "knows the rules." It is whether the **unsafe** next call is expensive, impossible, or owned by a different pair of eyes.

---

## Appendix: Proposals as containment machinery

The main essay treats proposals as layer five. This appendix is the mechanism: still narrative, not a refuse-code encyclopedia. Standing playbooks live behind `explain_site` with `topic: "proposals"` (and situation subtopics). Agents should open those when a payload names them.

### Three kinds

| Kind | What it is | What decide does |
|---|---|---|
| `edits` | Field/section ops and/or `promote_on_apply` | Four-eyes **apply** or **reject**. The draft may exist at file time; publishing waits for apply. |
| `idea` | A brief for a new public artifact | Four-eyes **accept** locks the artifact's identity (`{ contentType, slug, locale }`) + `next_step`. **Nothing is written** until a follow-up edits proposal implements it. |
| `notes` | Visible backlog / handoff | **Close** with a reason. Never writes anything. Not for new-artifact pitches. |

Summary text carries intent and why, not pasted field values. Ops own the values. Mixing selling-figure risk, new-public risk, and routine edits in one packet refuses create (`mixed_risk_bundle`). Title/description mixed with body is a soft nudge (`mixed_serp_and_body`) toward separate proposals.

### Seats and four-eyes

Author seats (orchestrator and specialists) create and revise; they do not apply. Proposal Reviewer decides and cannot create. Publisher can do both, still subject to four-eyes against the proposer identity.

**Four-eyes** for apply / reject / accept: different username + role than the proposer and any co-author. Close is not four-eyes. MCP also refuses the **filing session** under any role (`four_eyes_same_session`). When site rules keep same-model blocking on (default), the same username on the same exact `provider/model` under another role cannot decide either; a different model string counts as a different agent. Switching connector labels in one chat is not a second person.

Escalated proposals pause agent decide paths; stewards own the note. Staff UI may override blockers with a reason; MCP cannot.

### Server-built review context

Opening a single open/partial proposal returns live `review_context`. Reviewers read it before disposition; list rows are summaries without ops.

Two axes:

- **`damage_class`**: worst-case public impact: `none` → `existing_metadata` → `existing_content` → `selling_page` (adds or changes hire rates, salaries, tuition, or prices on **any** type) → `new_public_content`.
- **`undo_cost`**: how hard apply is to reverse (high: shared template, first locale publish, page-level `common` fields, full `sections`).

**Situations** (author-declared or inferred) fire **checklists**: selling figures, new-content brand, SERP title/description, internal links, funnel classification, layout structure, template blast radius, translation fidelity, and more. One failing checklist does not require rejecting the whole packet: blocker the bad ops, author revises, apply is all-at-once. Cleared blockers are not approval; re-read, then four-eyes apply.

Claim proof rides the same review payload. When copy asserts a third-party choice or coverage, `review_context.evidence` scores each claim against evidence-bank rows (sourced / unverified / missing). Stats and prices are a different checklist path: variables and `selling_page_figures`, not the press bank. Reviewers who blur those two catalogs re-open the invention hole the architecture tried to close.

Optional `discovery_path` may deepen judgment before decide. It is not a gate; skip is allowed. Dry-run apply previews without writing.

Reviewer lanes stay narrow: `add_blocker` (min 80 characters, checkable "fixed looks like"), adjacent **notes** for defects the ops do not touch, `reject` for must-never-ship, `apply` when every fired checklist passes. The job is stopping harm, not rewriting for punch.

### Ideas: accept is a lock, not a publish

Ideas always score opportunity vs harm (Goal → Evidence → Fit → Brand → dilution). Authors may declare one demand label (anticipated, existing, fast-decay news, broken URL). Ideas for a new URL need funnel shape before accept; SEO-monitored types need a keyword target with real research numbers, not model guesses.

**Accept** reserves the artifact (page + locale) until an implementing edits proposal is applied or the idea is retired. It writes nothing. Follow-through edits pass `implements_proposal_id`. Brand and selling-figure ship gates run on that edits proposal, not on the idea brief. Stalled means accepted with no open or finished implementing child, listable on purpose so work does not vanish into "we agreed once."

### Revert is another proposal

Undo of an applied edits proposal files a **new** proposal that restores pre-apply values. The published version stays until that proposal passes four-eyes. Fields changed again since apply surface as conflicts; nothing is silent. Folder archaeology is not the product undo path.

### Worked chain: a new artifact

1. Author files `kind: "idea"` naming the content type in `related_entries`, with evidence and a kill line in the brief.
2. A different role **accepts** with `accepted_entry` and a concrete `next_step`. Still nothing written.
3. Author files edits with `implements_proposal_id`, `review_situations` including `new_public_content`, and field updates only for shared-template types (no invented `sections` on the entry). The proposal writes the unpublished draft now.
4. A different role reads `review_context`, scores checklists, maybe dry-runs, then **applies**, which publishes. New taxonomy still needs a principal and `confirm_new_values`.

That chain is why proposals are architecture: create, lock, draft, review, publish. Each step is a different permission and a different chance to stop invention.

### What this appendix will not dump

Refuse-code tables, every `update_proposal` action, KPI sparklines, and hub-link follow-up minutiae belong in `explain_site` playbooks and the running server. The containment lesson is smaller: **separate risk, separate seats, server-scored damage, undo that is itself reviewed.** If your HITL is a chat transcript and a thumbs-up, you are still in the prompt era.
