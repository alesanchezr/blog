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
| `src/components/HomePage.tsx` | Personal page UI: icons, hover line, accordion list, hash deep-links; me → `/me`, awards → `/awards` |
| `src/components/MePage.tsx` | Me profile page (Me.pdf): back, mark, photo, name, headline, bio, fact rows, links, footer |
| `src/components/AwardsPage.tsx` | Awards index: back, title, intro, year/title/venue/blurb/announcement rows, footer |
| `src/components/PostPage.tsx` | Single-post chrome: back, title, meta, optional originally-published + `rel=canonical`, deck, body, next, footer |
| `src/components/TalkPage.tsx` | Single-talk chrome: back, title, venue, meta, video iframe, tl;dr, resources, next, footer |
| `src/components/PodcastPage.tsx` | Single-podcast chrome (Single_podcast.pdf): back, title, show·episode, meta, compact audio embed or scrubber, tl;dr, body/chapters, resources, next, footer |
| `src/components/PaperPage.tsx` | Single-paper chrome (Single_paper.pdf): back, title/subtitle, authors, affiliations, venue/doi, abstract, keywords, plain words, resources, cite, bibtex copy, funding, next, footer |
| `src/components/ToolPage.tsx` | Single-tool chrome (Single_tool.pdf): back, title, tagline, since/version/license/downloads, why, install, body, links, next, footer |
| `src/lib/content.ts` | `import.meta.glob` loader; groups `_meta.md` + items by folder |
| `src/lib/parseFrontmatter.ts` | YAML frontmatter parse via `yaml` |
| `src/lib/videoEmbed.ts` | YouTube URL → embed (preserves `t=`/`start=` as `?start=`); otherwise pass-through iframe src (Spotify/audio embeds too) |
| `src/content/{type}/` | One folder per section; one `.md` per item |
| `public/content/posts/` | Full posts with frontmatter (`title`, `date`, `minutes`, `deck`, optional `canonical`, `back`, `next`). Mirrors of off-site posts set `canonical` to the original URL so search engines keep the source as primary. |
| `public/content/talks/` | Full talks (`title`, `venue`, `date`, `minutes`, `stage`, `video`, optional `image`/`imageCaption`, `tldr`, `resources`, `back`, `next`) |
| `public/content/community/` | Community/organizing pages (same TalkPage chrome as talks; routes under `/community/`) |
| `public/content/podcasts/` | Full podcasts (`title`, `show`, `episode`, `date`, `minutes`, `role`, `audio`, `tldr`, `resources`, `back`, `next`) |
| `public/content/papers/` | Full papers (`title`, `subtitle`, `authors`, `affiliations`, `status`, `venue`, `pages`, `doi`, `abstract`, `keywords`, `plainWords`, `resources`, `citation`, `bibtex`, `funding`, `back`, `next`) |
| `public/content/tools/` | Full tools (`title`, `tagline`, `since`, `version`, `license`, `downloads`, `why`, `install`, `links`, `back`, `next`) |
| `public/tools/` | Tool static assets (e.g. Canis PDF guide linked from detail `links[]`) |
| `public/content/` | Other routed prose (`ventures`, 404) |
| `src/app.tsx` | Path router: `/` → HomePage; `/me` → MePage; `/awards` → AwardsPage; `/posts/*` → PostPage; `/talks/*` → TalkPage; `/podcasts/*` → PodcastPage; `/papers/*` → PaperPage; `/tools/*` → ToolPage; else markdown + breadcrumb |

**Tooling:** Preact 10, Vite 7, TypeScript 5.9, `marked`, `yaml`, Vercel static SPA rewrites (`vercel.json`).

---

## 3. Principles & patterns

- **Schema-driven content:** fixed frontmatter keys (`year`, `title`, `venue`, `url`); optional `blurb` for awards; section chrome in `_meta.md` (`label`, `hover`, optional `intro`).
- **Me page:** `/me` is a dedicated profile page (Me.pdf), not a home accordion — `src/content/me/_meta.md` holds photo/name/headline, bio (markdown body), fact rows (`now`, `based`, `ask`, `skip`, `write`), and links; exported as `me` from `content.ts`; home icon navigates; `/#me` redirects to `/me`.
- **Awards page:** `/awards` is a 3×2 card grid (Awards.pdf): ribbon mark, year, title, venue, blurb, announcement link; content from bundled `src/content/awards/*.md`; home icon navigates instead of accordion; `/#awards` redirects to `/awards`.
- **Paper detail pages:** homepage `#papers` accordion links to `/papers/{slug}`; chrome is frontmatter-only (no body prose); bibtex `copy` uses `navigator.clipboard`.
- **Convention over config:** folder name = section id; `SECTION_ORDER` is the only ordered registry in code (`me` first, then papers → talks → community → awards). `DEFERRED_SECTIONS` (`bets`, `causes`) keeps content folders off the homepage until re-enabled. `/community/*` reuses TalkPage.
- **Ports for prose:** URL path → `/content/{path}.md` adapter keeps venture/post/talk/podcast/paper/tool pages independent of the homepage model.
- **Flexible video embeds:** talk `video` frontmatter accepts YouTube or any iframe player URL; missing/`#` hides the player.
- **Podcast detail pages:** `/podcasts/{slug}` mirrors talks; `audio` uses the same embed helper; missing/`#` shows a static scrubber with duration; chapter timestamps live in the markdown body.
- **Tool detail pages:** `/tools/{slug}` mirrors talks/podcasts; `why` + mono `install` block + `links[]` (kind/label/meta/url); homepage `#tools` accordion links to detail routes.
- **Writing / post SEO mirrors:** republished 4geeks (and similar) essays live under `/posts/{slug}` with `canonical` pointing at the original; PostPage injects `<link rel="canonical">` and shows an “Originally published on …” link for external hosts. Link-only writing rows (e.g. old DEV posts without body) point straight at the external URL from `src/content/writing/`.
- **Design tokens:** `--paper`, `--ink`, `--muted`, `--rule`, `--accent` with dark default + light toggle.
- **A11y / motion:** `aria-expanded`, `aria-live` hover line, `prefers-reduced-motion` disables row rise.

---

## 4. How product modes / domain goals are enforced

- Homepage never loads `public/content/home.md`; chrome comes from `src/content/site.md`.
- Hash `#talks` opens that section on load; only one section open at a time.
- Featured line renders only when `site.featured` is present.

---

## 5. Reliability, security, operability

- Content is build-bundled via glob (no runtime filesystem listing).
- External markdown links get `target="_blank"` + `rel="noopener noreferrer"`.
- No secrets in content; placeholders remain explicit (`[YOUR EMAIL]`, `#` urls).

---

## 6. What this stack signals

- Content model that scales by file drop, not component edits.
- Faithful port of a locked HTML design into a maintainable SPA.
- Clear split between index records and long-form routes.
- Themeable paper/ink system without a CSS framework.
- Deploy-simple static hosting with SPA rewrites.

---

## Further reading

| Doc | Audience |
|-----|----------|
| [product.md](product.md) | PM product context |
| [personal-page.html](../personal-page.html) | Design reference |
