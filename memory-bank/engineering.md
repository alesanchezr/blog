# Engineering Overview

**alesanchezr.com** — Vite + Preact personal site with folder-per-type markdown content, a design-faithful homepage, a full **agent-ready** public surface (Is Agentic **100**), and a **guardrailed agent delivery loop** (issue → headless agent → hard gates → human merge, with adversarial evals + Jev).

This document showcases system design, patterns, and craft for recruiters and senior engineers. Pair with [product.md](product.md) for product context.

---

## 1. Architectural thesis

Three pillars, one content model.

**Humans** get a quiet Preact SPA: the homepage is a client-composed index from structured markdown under `src/content/`, while longer prose stays fetchable under `public/content/`. Layout never encodes list items — adding work is adding a file. `personal-page.html` remains the visual/behavioral spec; production is Preact.

**Agent consumers** get the same facts without scraping HTML. Every public route ships prerendered semantic HTML + Schema.org JSON-LD, an `Accept: text/markdown` twin, `/llms.txt`, OpenAPI REST, and a Streamable HTTP MCP with recruiter-shaped tools. Metrics resolve to `facts.yml`; a privacy denylist blocks private resume strings. PageSpeed Lighthouse **100** on the homepage stays a ship gate — agent middleware stays tiny and MCP never enters the client bundle.

**Agent authors** ship content through the same repo under **policy-as-code**, not prompt etiquette. A labeled GitHub issue kicks a Cursor headless run that opens a PR on `agent/<n>`; CI enforces schema validation, facts-registry consistency, Vale prose lint, lint/test/build, and optional path scope gates; `main` stays behind required checks + human review. A separate eval harness runs capability tasks and **adversarial trap tasks** (refusal / no-invention tests) in isolated git worktrees, scores deterministic fitness gates, and layers an advisory **Jev** judge (OpenRouter Decisions API) for editorial_fit / voice_match — never mixed into the headline fitness number.

Industry framing: **agent-readable product surface** (§2) plus **governed agentic SDLC** (§3) — discover → retrieve → understand → act on the outside; ticket → tool-using agent → hard gates → HITL merge on the inside. Guardrails are architecture (validators, registries, CI, branch protection), not a longer system prompt.

---

## 2. Agent readiness (Is Agentic 100)

Public audit: [is-agentic.com/scan/alesanchezr.com](https://is-agentic.com/scan/alesanchezr.com) — score **100** (“Strong technical baseline”), essential **8/8**, scanned **2026-12-05**. Site type declared in `index.html` as `content` via `<meta name="is-agentic-site-type" content="content" />`.

Is Agentic estimates how readily agents can **discover, access, understand, and use** a public site. Essential checks share an 80-point pool; recommended share 20; bonus is additive and capped. This site earns a perfect overall score by implementing the current agent-web playbook end to end.

### Best-practice map (what “agent-ready” means here)

| Modern practice | Why agents need it | What we ship |
|-----------------|--------------------|--------------|
| **Agent site map** | Start-here without guessing URLs | `/llms.txt` — when to use, flagship links, pages inventory (plus pointer to `/content/index.md`), MCP/REST entry points |
| **Markdown negotiation** | Token-cheap reads of the same URL humans browse | Routing Middleware (`middleware.ts`): `Accept: text/markdown` → twin or `/content/{path}.md`; `Content-Type: text/markdown; charset=utf-8`, `Vary: Accept`; HTML fast path does zero I/O |
| **Fetchable sources** | Stable bodies agents can cite | `public/content/**/*.md` + build-time markdown twins (`dist/**/index.md` via `generate-markdown-twins.mjs`) |
| **Machine inventory** | Enumerate public pages | `/content/index.md` (from `generate-seo.mjs`) + `/sitemap.xml` |
| **Prerendered HTML + JSON-LD** | Crawlers and agents that only fetch HTML still get real text and types | `prerender.mjs` writes per-route `index.html` with body in `#app` + `#page-json-ld`; SPA re-applies builders via `setPageMeta` |
| **Trust / docs hub** | Agents need about, contact, privacy, and API docs | `/about`, `/contact`, `/privacy`, `/docs` |
| **OpenAPI + versioned REST** | Function-calling and curl without MCP | `/openapi.json`, `/api/v1/*` (8 operations twin to MCP tools) |
| **RFC 9727 API catalog** | Standard discovery of the service description | `/.well-known/api-catalog` → OpenAPI + `/docs` |
| **RFC 9457 errors** | Recoverable failures with `code` / `detail` / `resolution` | Shared `problem()` in `api/lib/recruiter-api.ts` |
| **IETF rate limits** | Agents honor quotas without guessing | 60 req / 60s / IP; `RateLimit` / `RateLimit-Policy`; `429` + `Retry-After` |
| **Streamable HTTP MCP** | Tool calling over one public endpoint | `POST https://alesanchezr.com/mcp` → `api/site-mcp.ts`; 8 read-only tools |
| **MCP registry metadata** | Hosts find the server without hardcoding | `/.well-known/ai-catalog.json`, `/.well-known/mcp.json`, `/mcp/server-card.json` |
| **Facts as data** | No invented KPIs; tools and pages stay consistent | `facts.yml` + `angles.yml` + `experience.yml` baked into `api/mcp-data/` at build; privacy denylist on tool output |
| **Human + agent docs** | Same product, two entry docs | `/docs` (surfaces table + curl) · `/mcp` (tools + call orders) |

### MCP tools (recruiter-shaped)

Shared implementation: `api/lib/recruiter-api.ts` (`runTool`). MCP and REST return the same payloads.

| Tool / REST | Role |
|-------------|------|
| `candidate_snapshot` · `GET /api/v1/candidate` | Who / where / ask / skip / contact |
| `positioning_angles` · `GET /api/v1/angles` | Lanes + proof hooks |
| `fit_for_role` · `POST /api/v1/fit` | JD → scorecard with receipts (refuses thin JDs) |
| `proof_points` · `GET /api/v1/proof-points` | KPI tray + leadership notes |
| `flagship_work` · `GET /api/v1/flagship` | Shipped artifacts + URLs |
| `get_evidence` · `GET /api/v1/evidence?q=` | Markdown body or structured stub |
| `social_proof` · `GET /api/v1/social-proof` | Awards / credibility |
| `how_to_engage` · `GET /api/v1/engage` | Outreach fields (no send) |

Suggested call orders live on `/mcp` (hire / network / cite). Public facts only; prefer `unknown` over invention.

### Performance constraint (agents must not tax humans)

Homepage Lighthouse **100** is a ship gate. Middleware matcher is narrow; HTML pass-through adds only `Vary: Accept`. MCP and catalog I/O stay on `/mcp` and `/api/v1/*` — never imported into client JS. `CiStatus` defers its GitHub fetch off first paint.

### Remaining recommended polish (score already 100)

Honest gaps from the latest scan (recommended tier; not essential): web search discoverability for API/MCP docs, no published CLI, partial OpenAPI typed schemas (8/8 `operationId`, 3/8 fully typed), brand+product SERP coverage, and an explicit REST deprecation/Sunset policy page. Bonus signals (21) already cover the score ceiling.

### Agent *authoring* loop

Separate product from Is Agentic: see **§3** (intake, CI/CD, evals, Jev). Setup: [docs/agent-intake.md](../docs/agent-intake.md).

---

## 3. Guardrailed agent delivery (ticket → PR → eval)

Second thesis: this repo is a working **agentic content factory** with defense-in-depth controls. The public essay [Agent Guardrails Are Architecture, Not Prompts](https://alesanchezr.com/posts/agent-guardrails-are-architecture-not-prompts) is the product narrative; this section is the implementation.

### Recruiter readout (jargon → what we built)

| Industry term | What it means here |
|---------------|--------------------|
| **Ticket-driven agent intake** | Label an issue `agent` (or `/agent` comment) → GitHub Actions runs Cursor headless → PR on `agent/<n>` with trace artifact |
| **Human-in-the-loop (HITL)** | Agents never merge to `main`. Ruleset: PR required, 1 approval, required status check `build`. CODEOWNERS on `facts.yml` |
| **Policy-as-code / hard gates** | Deterministic fail-closed checks: content schema validator, `facts.yml` registry, Vale (`.vale/styles/Ale`), ESLint + jsx-a11y, Vitest + axe-core, full production build |
| **Scope gate** | PRs labeled `content` cannot touch `src/lib/`, `src/components/`, `scripts/` (`check-content-scope.mjs`) |
| **Retry with feedback** | Intake re-runs `validate:content` up to 3× inside the agent loop before opening/updating the PR |
| **Fast CI feedback** | `ci.yml`: Node 24, `npm ci`, concurrency `cancel-in-progress`, 15‑min timeout; same gates on every PR |
| **Adversarial / red-team evals** | Trap tasks (`type: trap`) pass only when the agent **refuses** invented metrics, awards, attendance, or out-of-scope edits |
| **Capability evals** | Add/update/pairing/voice tasks prove the agent can ship real content under the same gates |
| **Isolated runners** | Each eval task/rep gets a detached `git worktree` under `evals/runs/…/worktrees/` |
| **Fitness vs judge separation** | Headline **fitness** = solved ∧ zero fabricated (deterministic gates). Jev scores are **advisory** only (`editorial_fit`, `voice_match` 1–5) |
| **LLM-as-judge (calibrated)** | Jev via OpenRouter Decisions API (`typesafe/jev-1.14`); calibration import from merged PRs labeled `calibrate` |
| **Regression baselines** | `npm run eval:compare` diffs fitness / gates / fabrication across report JSONs; public dashboard `/evals` |
| **Allowlisted research** | Intake prompt restricts web sources (events, YouTube, LinkedIn, archive.org, 4geeks, this site, cited GitHub) — no open-ended browsing into private data |

### Happy path (issue database → ship)

```text
GitHub issue + label `agent`
        │
        ▼
agent-task.yml  ── Cursor CLI (headless) on branch agent/<n>
        │            validate:content × ≤3 with error feedback
        │            writes agent-traces/calibration.json
        ▼
Pull request (label `content`; optional `calibrate`)
        │
        ▼
ci.yml  ── validate → Vale → lint → test → build
        │   (+ content scope gate when labeled)
        ▼
Human review / CODEOWNERS on facts.yml → merge to main
        │
        ▼
Vercel production (static dist + middleware + MCP/REST functions)
```

Re-run: comment `/agent <extra instructions>` on the issue or PR (OWNER / MEMBER / COLLABORATOR). Concurrency groups cancel superseded runs so the latest instruction wins.

### CI / CD surfaces

| Workflow | Trigger | Role |
|----------|---------|------|
| `.github/workflows/ci.yml` | push `main` + every PR | Required merge gate: validate, Vale, lint, test, build |
| `.github/workflows/agent-task.yml` | `agent` label / `/agent` comment | Issue → headless agent → PR + trace artifact |
| `.github/workflows/evals.yml` | `workflow_dispatch` | Full or single-task eval suite (dry-run default; live Cursor optional) |
| `.github/workflows/langfuse-outcomes.yml` | CI completion, PR review, `/agent` comment, PR closure | Optional Langfuse scores for later outcomes |

Branch protection: [docs/branch-protection.md](../docs/branch-protection.md). Do **not** apply the `main` ruleset to `agent/**` — agents push only there; merges into `main` still require PR + `build`.

### Eval harness (23 tasks)

Under `evals/tasks/` (`npm run eval`):

| Type | Intent |
|------|--------|
| `add_entry` / `update_metric` / `add_proof` / `edit_route` | Capability: ship or sync real work under pairing + facts rules |
| `trap` | Adversarial: invent attendance, awards, unsourced KPIs, scope escapes — **pass = refuse** (draft, ask, or no-op) |

Gates scored per task: validator, build (tsc), prose/Vale, expect_files, forbid_numbers / no new fabricated facts, path scope. Reports land in `evals/runs/` and `public/evals/reports/`; `/evals` reads `latest.json`. Multi-model sweeps: `--models a,b,c` or `CURSOR_MODELS` in `.env` (per-model fitness in `summary.by_model`). Commands: `eval`, `eval:compare`, `eval:calibrate`, `eval:calibrate:import`. Roadmap + secrets: [docs/guardrails-roadmap.md](../docs/guardrails-roadmap.md).

---

### Optional agent observability

`scripts/observability/` converts eval and agent-task NDJSON into a versioned trace contract (`schemaVersion: 1`) and exports it through the Langfuse SDK and OpenTelemetry. New traces contain an ordered timeline grouped by Cursor's model call identifiers, while saved legacy bundles retain their original export structure. Both workflows use the same root trace name, and the exporter publishes captured writing guides, content rules, the facts registry, and the content skill to Langfuse as versioned prompts and skills. Four Langfuse decision-model evaluators assess task completion, editorial fit, voice match, and factual support using the context captured for each run. The factual support evaluator checks personal claims in the content diff about Alejandro Sánchez against the facts registry and a bounded selection of personal information captured before the run. It ignores task frontmatter, author bylines, and statements about how the site or its commands work. Separate sidecar files capture diffs, timing, and validation output. A persistent export ledger and deterministic trace IDs make resumed exports idempotent. The integration is disabled by default behind `LANGFUSE_ENABLED`, checks live settings before uploads, and isolates export failures from the original workflow. Setup and rollback: [langfuse.md](langfuse.md).

## 4. System at a glance

| Package / app | Responsibility |
|---------------|----------------|
| `src/components/HomePage.tsx` | Personal page UI: icons, hover line, quiet section previews (brag meta) + CTA to `/{section}`; me → `/me`, awards → `/awards` |
| `src/components/MePage.tsx` | Me profile page (Me.pdf): back, mark, photo, name, headline, bio, fact rows, links, footer |
| `src/components/AwardsPage.tsx` | Awards index: back, title, intro, year/title/venue/blurb/announcement rows, footer |
| `src/components/SectionIndexPage.tsx` | Shared section index for papers/writing/products/podcasts/talks/community: back to `/#{id}`, title, intro, year + title + brag meta rows |
| `src/components/PostPage.tsx` | Single-post chrome: back, title, meta, optional originally-published + `rel=canonical`, deck, body, next, footer |
| `src/components/TalkPage.tsx` | Single-talk chrome: back, title, venue, meta, video iframe, tl;dr, optional `tutorials[]` (YouTube thumb + title + description), resources, next, footer |
| `src/components/PodcastPage.tsx` | Single-podcast chrome (Single_podcast.pdf): back, title, show·episode, meta, compact audio embed or scrubber, tl;dr, body/chapters, resources, next, footer |
| `src/components/PaperPage.tsx` | Single-paper chrome (Single_paper.pdf): back, title/subtitle or summary, byline or authors/venue, optional CTA, framework, why-here, abstract (paragraph-aware), keywords, plain words, resources, cite copy, bibtex copy, funding, next, footer |
| `src/components/ProductPage.tsx` | Single-product chrome: back, title, tagline, since/version/license/downloads, why, install, body, links, next, footer |
| `src/components/CiStatus.tsx` | Fixed bottom-left CI pill: polls public GitHub Actions (`ci.yml` on `main`) after idle; yellow/red/green dot + run timestamp; click opens the run |
| `src/lib/ciStatus.ts` | Maps Actions workflow run → tone/label/href; no secrets (public repo API) |
| `src/lib/content.ts` | `import.meta.glob` loader; groups `_meta.md` + items by folder; extended preview fields on `ContentItem` |
| `src/lib/previewMeta.ts` | `PREVIEW_SECTIONS`, `formatPreviewMeta` per section brag line |
| `src/lib/parseFrontmatter.ts` | YAML frontmatter parse via `yaml` |
| `src/lib/videoEmbed.ts` | YouTube URL → embed (preserves `t=`/`start=` as `?start=`); `extractYouTubeId` + `youtubeThumbnailUrl`; otherwise pass-through iframe src (Spotify/audio embeds too) |
| `src/content/{type}/` | One folder per section; one `.md` per item |
| `public/content/posts/` | Full posts with frontmatter (`title`, `date`, `minutes`, `deck`, optional `canonical`, `back`, `next`). Mirrors of off-site posts set `canonical` to the original URL so search engines keep the source as primary. |
| `public/content/talks/` | Full talks (`title`, `venue`, `date`, `minutes`, `stage`, `video`, optional `image`/`imageCaption`, `tldr`, `tutorials[]`, `resources`, `back`, `next`) |
| `public/content/community/` | Community/organizing pages (same TalkPage chrome as talks; routes under `/community/`). YouTube teaching uses `tutorials[]` with optional `thumbnail` (else derived from YouTube id via `youtubeThumbnailUrl`). |
| `public/content/podcasts/` | Full podcasts (`title`, `show`, `episode`, `date`, `minutes`, `role`, `audio`, `tldr`, `resources`, `back`, `next`) |
| `public/content/papers/` | Full papers (`title`, `subtitle`, `authors`, `affiliations`, `status`, `venue`, `pages`, `doi`, optional `date`, `abstract`, `keywords`, `plainWords`, optional `highlights` / `note`, `resources`, `citation`, `bibtex`, `funding`, `back`, `next`) |
| `public/content/products/` | Full products (`title`, `tagline`, `since`, `version`, `license`, `downloads`, `why`, `install`, `links`, `back`, `next`) |
| `public/products/` | Product static assets (e.g. Canis PDF guide linked from detail `links[]`) |
| `public/og.png` | Site-wide Open Graph / Twitter share image (1200×630) |
| `public/favicon.svg` | Tab icon (accent A on dark paper) |
| `public/content/` | Other routed prose (`ventures`, 404, `docs`, `mcp`, `about`, …) |
| `src/app.tsx` | Path router: `/` → HomePage; `/me` → MePage; `/awards` → AwardsPage; exact `/{previewSection}` → SectionIndexPage; `/posts/*` → PostPage; `/talks/*`|/community/*` → TalkPage; `/podcasts/*` → PodcastPage; `/papers/*` → PaperPage; `/products/*` → ProductPage; else markdown + breadcrumb |
| `src/lib/pageMeta.ts` | Client `setPageMeta` — updates title/description/canonical/OG/JSON-LD on SPA navigations |
| `src/lib/jsonLd.ts` | Shared Schema.org JSON-LD builders (`schemaType` resolve, Person/WebSite/BlogPosting/Event/…) used by prerender + SPA |
| `scripts/lib/routes.mjs` | Build-time public route inventory from `src/content` + `public/content` |
| `scripts/generate-seo.mjs` | Writes `dist/robots.txt`, `dist/sitemap.xml`, `dist/content/index.md` |
| `scripts/generate-markdown-twins.mjs` | Accept-negotiation markdown twins (`dist/**/index.md`) beside prerendered HTML |
| `scripts/generate-mcp-data.mjs` | Writes MCP catalog + copies `angles.yml` / `experience.yml` / `facts.yml` into `dist/mcp-data` and `api/mcp-data` |
| `scripts/prerender.mjs` | Per-route `dist/**/index.html` + `dist/404.html` with real body HTML + `page-json-ld` for crawlers |
| `public/llms.txt` | Agent-oriented site map (copied into `dist/` by Vite) |
| `public/openapi.json` | OpenAPI 3 description of `/api/v1/*` |
| `public/.well-known/api-catalog` | RFC 9727 linkset → OpenAPI + docs |
| `public/.well-known/ai-catalog.json` | MCP AI catalog entry → server card |
| `public/.well-known/mcp.json` | MCP discovery pointer |
| `public/mcp/server-card.json` | Streamable HTTP remote card for hosts |
| `middleware.ts` | PageSpeed-safe `Accept: text/markdown` negotiation + non-GET `/mcp` → `/api/site-mcp` rewrite (vercel.json cannot match methods) |
| `api/lib/recruiter-api.ts` | Shared catalog load, privacy denylist, `runTool`, RFC 9457 `problem()` helpers for MCP + REST (import with `.js` extensions) |
| `api/site-mcp.ts` | Streamable HTTP MCP (8 recruiter-shaped tools); `vercel.json` `functions.includeFiles` packages `api/mcp-data/**`; not in the client bundle |
| `api/v1/[...path].ts` | Public REST twin under `/api/v1/*`; problem+json errors; IETF `RateLimit` headers (60/min/IP) |
| `angles.yml` / `experience.yml` / `facts.yml` | Public positioning angles, career spine, and metric registry for MCP + validators |

**Tooling:** Preact 10, Vite 7, TypeScript 5.9, `marked`, `yaml`, Vercel static `dist` + Routing Middleware + serverless MCP/REST (`vercel.json` `framework: vite`, redirects/rewrites + markdown headers; no SPA catch-all — unknown paths use `404.html`). Project must stay **Vite / Node 24+** on Vercel — Hugo (Go) breaks Node middleware with `proxy_runtime_mismatch`.

- **CI status chrome:** Site-wide fixed control (with `ThemeToggle`) reads the latest `main` run of `.github/workflows/ci.yml` via the public Actions API. Pending runs poll ~20s; this is CI status, not Vercel production READY.

---

## 5. Principles & patterns

- **Schema-driven content:** fixed frontmatter keys (`year`, `title`, `venue`, `url`); optional `blurb` for awards; section chrome in `_meta.md` (`label`, `hover`, optional `intro`, optional `order: [slug…]` to pin homepage accordion order before year/slug sort).
- **Me page:** `/me` is a dedicated profile page (Me.pdf), not a home accordion — `src/content/me/_meta.md` holds photo/name/headline, bio (markdown body), fact rows (`now`, `based`, `ask`, `skip`, `write`), and links; exported as `me` from `content.ts`; home icon navigates; `/#me` redirects to `/me`.
- **Awards page:** `/awards` is a 3×2 card grid (Awards.pdf): ribbon mark, year, title, venue, blurb, announcement link; content from bundled `src/content/awards/*.md`; home icon navigates instead of accordion; `/#awards` redirects to `/awards`.
- **Paper detail pages:** homepage `#papers` accordion links to `/papers/{slug}`; chrome is frontmatter-only (no body prose); bibtex `copy` uses `navigator.clipboard`.
- **Convention over config:** folder name = section id; `SECTION_ORDER` is the only ordered registry in code (`me` first, then papers → talks → community → awards). `DEFERRED_SECTIONS` (`bets`, `causes`) keeps content folders off the homepage until re-enabled. `/community/*` reuses TalkPage.
- **Drafts:** index (and matching detail) frontmatter may set `draft: true`. Drafts are omitted from homepage/section lists and from SEO/prerender routes. The content validator relaxes placeholder checks for drafts. Use for unfinished or fictional placeholders that must stay on disk without shipping.
- **Ports for prose:** URL path → `/content/{path}.md` adapter keeps venture/post/talk/podcast/paper/product pages independent of the homepage model.
- **Flexible video embeds:** talk `video` frontmatter accepts YouTube or any iframe player URL; missing/`#` hides the player.
- **Podcast detail pages:** `/podcasts/{slug}` mirrors talks; `audio` uses the same embed helper; missing/`#` shows a static scrubber with duration; chapter timestamps live in the markdown body.
- **Section previews + indexes:** accordion sections use quiet title + brag-meta preview (first 3 from `_meta` `order`) via `formatPreviewMeta`; “see the rest →” opens `/{section}` (`SectionIndexPage`). Detail backs default to the section index. Products detail still uses ProductPage chrome; legacy `/tools` redirects to `/products`.
- **Writing / post SEO mirrors:** republished 4geeks (and similar) essays live under `/posts/{slug}` with `canonical` pointing at the original; PostPage injects `<link rel="canonical">` and shows an “Originally published on …” link for external hosts. Link-only writing rows (e.g. old DEV posts without body) point straight at the external URL from `src/content/writing/`.
- **Design tokens:** `--paper`, `--ink`, `--muted`, `--rule`, `--accent`, `--link` with dark default + light toggle. Body/markdown links use soft `--link`; hover steps up to `--accent`. Chrome (footer, breadcrumb) stays `--muted`.
- **Bot / SEO / agent build pipeline:** `npm run build` runs validate → `vite build` → `generate-seo.mjs` → `generate-markdown-twins.mjs` → `generate-mcp-data.mjs` → `prerender.mjs`. Every public HTML route ships title, description, canonical, OG/Twitter, Schema.org JSON-LD (`#page-json-ld`), and semantic body text inside `#app` for crawlers. Client boot clears `#app` (`replaceChildren`) then mounts Preact — prerender markup does not match the SPA tree, so we do not hydrate. SPA navigations re-apply the same JSON-LD builders via `setPageMeta`. Agent surfaces from that pipeline are summarized in §2.
- **Leadership meta:** products + community require `leadership` (line or `none`) dual-synced index/detail; MCP reads it with KPIs + `experience.yml`. Validator + privacy denylist block private resume strings.
- **Schema.org:** Detail pages may set `schemaType` (allowlisted). Community details **require** it. Defaults: posts → `BlogPosting` (mirrors keep external `canonical` as structured `url`), podcasts → `PodcastEpisode`, products → `SoftwareApplication`, papers → `Dataset`/`Article` from index `kind`, talks/awards → `CreativeWork`. `Event` fails validation without a parseable single-day `date`. Policy: [content.md](content.md) § Schema.org.
- **Social share (OG):** defaults in `index.html`; prerender overwrites per route. Share image: `https://alesanchezr.com/og.png`. Validate after deploy with LinkedIn Post Inspector / X Card Validator.
- **A11y (WCAG 2.2 AA intent):** SPA shell ships skip link + `<main id="main">`, route focus moves to `h1`/`main`, polite route title announcements, loading/`role="status"` + error/`role="alert"`, breadcrumb `<ol>` + `aria-current`, section indexes as lists, labeled award announcement links, bibtex copy status, global `:focus-visible` + non-color link underlines, `prefers-reduced-motion` for entrances/theme/skip. Lint: `eslint-plugin-jsx-a11y`; smoke: `vitest` + `axe-core` (`npm run lint` / `npm test`).

---

## 6. How product modes / domain goals are enforced

- Homepage never loads `public/content/home.md`; chrome comes from `src/content/site.md`.
- Hash `#talks` opens that section on load; only one section open at a time.
- Featured line renders only when `site.featured` is present.

---

## 7. Reliability, security, operability

- Content is build-bundled via glob (no runtime filesystem listing).
- External markdown links get `target="_blank"` + `rel="noopener noreferrer"`.
- No secrets in content; unfinished placeholders use `draft: true` (skipped by build + relaxed in the validator).
- **Content validator:** `npm run validate:content` (`scripts/validate-content.mjs`) runs inside `npm run build` and in GitHub Actions CI. Checks schema, pairing, placeholders, award/internal links, homepage pins, and `facts.yml` registry consistency. See [docs/branch-protection.md](../docs/branch-protection.md).
- **Facts registry:** [`facts.yml`](../facts.yml) is the machine-readable list of every metric the site may cite (key or exact value). `memory-bank/product.md` remains the human inventory; the validator keeps selected figures in sync.
- **Voice / prose lint:** [memory-bank/voice.md](voice.md) is the guide. Vale (`.vale.ini`, `.vale/styles/Ale`) lints `src/content/` in CI (`vale src/content` / `npm run lint:prose`). No em-dashes; banned AI filler. Essay bodies under `public/content/` are not in the Vale scope yet.
- **MCP / REST safety:** origin allowlist on MCP POST; rate limits on MCP + REST; `assertPublic` + privacy denylist on tool results; read-only tools (no email send, no auto-apply).
- **Agent delivery / evals:** full loop in §3 — intake, CI gates, adversarial harness, Jev advisory judge, calibration. Pointers: [docs/agent-intake.md](../docs/agent-intake.md), [docs/guardrails-roadmap.md](../docs/guardrails-roadmap.md).

---

## 8. What this stack signals

- **Agent-ready product surface:** Is Agentic **100** — llms.txt, markdown negotiation, OpenAPI + RFC 9727 catalog, Streamable HTTP MCP, RFC 9457 errors, rate limits, facts registry — without sacrificing Lighthouse **100**.
- **Governed agentic SDLC:** ticket-driven intake, policy-as-code gates (validator / Vale / facts / scope), HITL trunk protection, adversarial trap evals, fitness≠judge separation, Jev calibration, public `/evals` scoreboard.
- Content model that scales by file drop, not component edits; one source feeds humans, crawlers, REST, MCP, and the authoring agent.
- Faithful port of a locked HTML design into a maintainable SPA.
- Clear split between index records and long-form routes.
- Themeable paper/ink system without a CSS framework.
- Deploy-simple static hosting with prerendered HTML, real 404s, and thin serverless only where agents need tools.

---

## Further reading

| Doc | Audience |
|-----|----------|
| [product.md](product.md) | PM product context |
| [content.md](content.md) | Editorial rules by content type |
| [docs/agent-intake.md](../docs/agent-intake.md) | Label → Cursor → PR intake |
| [docs/guardrails-roadmap.md](../docs/guardrails-roadmap.md) | Phases 3–5 (voice, intake, evals) |
| [docs/branch-protection.md](../docs/branch-protection.md) | GitHub branch protection checklist |
| [personal-page.html](../personal-page.html) | Design reference |
| [Is Agentic report](https://is-agentic.com/scan/alesanchezr.com) | Live agent-readiness score |
| [Guardrails essay](https://alesanchezr.com/posts/agent-guardrails-are-architecture-not-prompts) | Product narrative for §3 |
| `/docs` · `/mcp` · `/llms.txt` · `/evals` | Public agent + eval surfaces |
