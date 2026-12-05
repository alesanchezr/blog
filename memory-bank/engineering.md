# Engineering Overview

**alesanchezr.com** — Vite + Preact personal site with folder-per-type markdown content and a design-faithful homepage.

This document showcases system design, patterns, and craft. Pair with [product.md](product.md) for product context.

---

## 1. Architectural thesis

The homepage is a client-composed index driven by structured markdown under `src/content/`, while longer prose pages stay fetchable markdown under `public/content/`. Layout never encodes list items — adding work is adding a file. `personal-page.html` remains the visual/behavioral spec; production is Preact.

---

## 2. System at a glance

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
| `public/content/` | Other routed prose (`ventures`, 404) |
| `src/app.tsx` | Path router: `/` → HomePage; `/me` → MePage; `/awards` → AwardsPage; exact `/{previewSection}` → SectionIndexPage; `/posts/*` → PostPage; `/talks/*`|/community/*` → TalkPage; `/podcasts/*` → PodcastPage; `/papers/*` → PaperPage; `/products/*` → ProductPage; else markdown + breadcrumb |
| `src/lib/pageMeta.ts` | Client `setPageMeta` — updates title/description/canonical/OG/JSON-LD on SPA navigations |
| `src/lib/jsonLd.ts` | Shared Schema.org JSON-LD builders (`schemaType` resolve, Person/WebSite/BlogPosting/Event/…) used by prerender + SPA |
| `scripts/lib/routes.mjs` | Build-time public route inventory from `src/content` + `public/content` |
| `scripts/generate-seo.mjs` | Writes `dist/robots.txt`, `dist/sitemap.xml`, `dist/content/index.md` |
| `scripts/generate-markdown-twins.mjs` | Accept-negotiation markdown twins (`dist/**/index.md`) beside prerendered HTML |
| `scripts/generate-mcp-data.mjs` | Writes MCP catalog + copies `angles.yml` / `experience.yml` / `facts.yml` into `dist/mcp-data` and `api/mcp-data` |
| `scripts/prerender.mjs` | Per-route `dist/**/index.html` + `dist/404.html` with real body HTML + `page-json-ld` for crawlers |
| `public/llms.txt` | Agent-oriented site map (copied into `dist/` by Vite) |
| `middleware.ts` | PageSpeed-safe `Accept: text/markdown` negotiation (narrow matcher, no I/O on HTML fast path, `Vary: Accept`) |
| `api/lib/recruiter-api.ts` | Shared catalog load, privacy denylist, `runTool`, RFC 9457 `problem()` helpers for MCP + REST (import with `.js` extensions) |
| `api/site-mcp.ts` | Streamable HTTP MCP (8 recruiter-shaped tools); POST `/mcp` rewritten here from middleware (vercel.json cannot match methods); GET with MCP Accept headers via vercel rewrite; `vercel.json` `functions.includeFiles` packages build-time `api/mcp-data/**`; not in the client bundle |
| `api/v1/[...path].ts` | Public REST twin under `/api/v1/*` (OpenAPI at `/openapi.json`, api-catalog at `/.well-known/api-catalog`); same tools as MCP; problem+json errors; IETF `RateLimit` headers (60/min/IP) |
| `angles.yml` / `experience.yml` | Public positioning angles + career spine for MCP |

**Tooling:** Preact 10, Vite 7, TypeScript 5.9, `marked`, `yaml`, Vercel static `dist` + Routing Middleware + one serverless MCP function (`vercel.json` `framework: vite`, redirects/rewrites + markdown headers; no SPA catch-all — unknown paths use `404.html`). Project must stay **Vite / Node 24+** on Vercel — Hugo (Go) breaks Node middleware with `proxy_runtime_mismatch`.

**PageSpeed:** Homepage Lighthouse **100** is a ship gate. Middleware must stay tiny (no fetch/catalog/MCP). MCP stays on `/mcp` POST / API only — never imported into client JS. `CiStatus` defers its GitHub fetch off first paint and hides itself on failure so a dead API cannot clutter the chrome.

- **CI status chrome:** Site-wide fixed control (with `ThemeToggle`) reads the latest `main` run of `.github/workflows/ci.yml` via the public Actions API. Pending runs poll ~20s; this is CI status, not Vercel production READY.

---

## 3. Principles & patterns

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
- **Bot / SEO / agent pipeline:** `npm run build` runs validate → `vite build` → `generate-seo.mjs` → `generate-markdown-twins.mjs` → `generate-mcp-data.mjs` → `prerender.mjs`. Every public HTML route ships title, description, canonical, OG/Twitter, Schema.org JSON-LD (`#page-json-ld`), and semantic body text inside `#app` for crawlers. Client boot clears `#app` (`replaceChildren`) then mounts Preact — prerender markup does not match the SPA tree, so we do not hydrate. SPA navigations re-apply the same JSON-LD builders via `setPageMeta`. Agents: `/llms.txt`, `Accept: text/markdown` negotiation, `/content/index.md`, `/content/{path}.md`, trust pages (`/about` reuses Me bio), `/docs`, and Streamable HTTP MCP at `/mcp` (8 tools; public facts only; rate-limited).
- **Leadership meta:** products + community require `leadership` (line or `none`) dual-synced index/detail; MCP reads it with KPIs + `experience.yml`. Validator + privacy denylist block private resume strings.
- **Schema.org:** Detail pages may set `schemaType` (allowlisted). Community details **require** it. Defaults: posts → `BlogPosting` (mirrors keep external `canonical` as structured `url`), podcasts → `PodcastEpisode`, products → `SoftwareApplication`, papers → `Dataset`/`Article` from index `kind`, talks/awards → `CreativeWork`. `Event` fails validation without a parseable single-day `date`. Policy: [content.md](content.md) § Schema.org.
- **Social share (OG):** defaults in `index.html`; prerender overwrites per route. Share image: `https://alesanchezr.com/og.png`. Validate after deploy with LinkedIn Post Inspector / X Card Validator.
- **A11y (WCAG 2.2 AA intent):** SPA shell ships skip link + `<main id="main">`, route focus moves to `h1`/`main`, polite route title announcements, loading/`role="status"` + error/`role="alert"`, breadcrumb `<ol>` + `aria-current`, section indexes as lists, labeled award announcement links, bibtex copy status, global `:focus-visible` + non-color link underlines, `prefers-reduced-motion` for entrances/theme/skip. Lint: `eslint-plugin-jsx-a11y`; smoke: `vitest` + `axe-core` (`npm run lint` / `npm test`).

---

## 4. How product modes / domain goals are enforced

- Homepage never loads `public/content/home.md`; chrome comes from `src/content/site.md`.
- Hash `#talks` opens that section on load; only one section open at a time.
- Featured line renders only when `site.featured` is present.

---

## 5. Reliability, security, operability

- Content is build-bundled via glob (no runtime filesystem listing).
- External markdown links get `target="_blank"` + `rel="noopener noreferrer"`.
- No secrets in content; unfinished placeholders use `draft: true` (skipped by build + relaxed in the validator).
- **Content validator:** `npm run validate:content` (`scripts/validate-content.mjs`) runs inside `npm run build` and in GitHub Actions CI. Checks schema, pairing, placeholders, award/internal links, homepage pins, and `facts.yml` registry consistency. See [docs/branch-protection.md](../docs/branch-protection.md).
- **Facts registry:** [`facts.yml`](../facts.yml) is the machine-readable list of every metric the site may cite (key or exact value). `memory-bank/product.md` remains the human inventory; the validator keeps selected figures in sync.
- **Voice / prose lint:** [memory-bank/voice.md](voice.md) is the guide. Vale (`.vale.ini`, `.vale/styles/Ale`) lints `src/content/` in CI (`vale src/content` / `npm run lint:prose`). No em-dashes; banned AI filler. Essay bodies under `public/content/` are not in the Vale scope yet.
- **Agent intake:** Issue label `agent` (or `/agent` comment) → `.github/workflows/agent-task.yml` runs Cursor headless on `agent/<n>`, retries `validate:content` up to 3×, opens a PR. Agent writes `agent-traces/calibration.json`; workflow applies/clears PR label `calibrate` from that recommendation. See [docs/agent-intake.md](../docs/agent-intake.md).
- **Evals:** `evals/tasks/` + `npm run eval` / `eval:compare` / `eval:calibrate`; reports under `public/evals/reports/`; public page `/evals`. Advisory judge is Jev via OpenRouter Decisions API (`OPENROUTER_API_KEY`, optional `OPENROUTER_MODEL` default `typesafe/jev-1.14`). Calibration import (`eval:calibrate:import`) only pulls closed/merged agent PRs labeled `calibrate`. Actions: `.github/workflows/evals.yml`. See [docs/guardrails-roadmap.md](../docs/guardrails-roadmap.md).

---

## 6. What this stack signals

- Content model that scales by file drop, not component edits.
- Faithful port of a locked HTML design into a maintainable SPA.
- Clear split between index records and long-form routes.
- Themeable paper/ink system without a CSS framework.
- Deploy-simple static hosting with prerendered HTML and real 404s.

---

## Further reading

| Doc | Audience |
|-----|----------|
| [product.md](product.md) | PM product context |
| [content.md](content.md) | Editorial rules by content type |
| [docs/guardrails-roadmap.md](../docs/guardrails-roadmap.md) | Phases 3–5 (voice, intake, evals) |
| [docs/branch-protection.md](../docs/branch-protection.md) | GitHub branch protection checklist |
| [personal-page.html](../personal-page.html) | Design reference |
