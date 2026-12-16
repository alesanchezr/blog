---
name: add-content
description: Adds or updates a site content entry with the two-file markdown model, type-specific frontmatter, homepage pin order, assets, and inventory updates. Use when adding a talk, post, paper, product, podcast, community page, award, or editing src/content or public/content markdown.
---

# Add content

Read [memory-bank/content.md](../../../memory-bank/content.md), [memory-bank/voice.md](../../../memory-bank/voice.md), and the matching `.cursor/rules/content-*.mdc` before writing. For papers, follow [content-papers.mdc](../../rules/content-papers.mdc) in full (abstract-first template, no legacy chrome fields, `next` chain).

## Checklist

```
- [ ] Pick the type and primary identity from content.md
- [ ] Index card in src/content/{type}/{slug}.md
- [ ] Detail page in the paired public folder (skip for Me, link-only writing; awards only when archive fails — see below)
- [ ] Required index preview keys for that type
- [ ] Products: index `status` set; no lifecycle words in `metric`
- [ ] Products detail: `why`, `stack` (sourced, or `none`), `**Who it is for.**`, and `**Impact.**` or `**Status.**`
- [ ] KPI sync on detail (same strings as index — see below)
- [ ] Community detail: required schemaType (allowlisted Schema.org type; Event needs a parseable single-day date)
- [ ] Other details: optional schemaType (section defaults apply — see below)
- [ ] _meta.md order if the item should pin on the homepage (never pin drafts)
- [ ] Unfinished/fictional entries: draft: true on index + detail (build skips them; validator relaxes placeholders)
- [ ] Assets under public/ (talks decks/photos, product PDFs, Me photo, award fallback media)
- [ ] Talks/community: update appearances inventory in memory-bank/product.md
- [ ] Awards: sync announcement URLs into memory-bank/product.md
- [ ] Product metrics: update product.md + facts.yml when inventing or changing a brief-backed number
- [ ] Metrics match facts.yml / product.md; no invented facts
- [ ] Writing hosted detail: `author: Alejandro Sánchez` + body opens with `*By [Alejandro Sánchez](/me)*`
- [ ] Writing hosted body (`minutes >= 8`): visual rhythm pass (`<mark>`, `[!lesson|note|warn]`, lists/tables/figures) per content.md § Writing
- [ ] Writing hosted body: prefer a real visual (image, graph, diagram, illustration, mermaid, or short evidence table) after the opening paragraph; skip only when none exists honestly
- [ ] npm run build
```

## Pairing

| Type | Index | Detail |
|------|-------|--------|
| writing | `src/content/writing/{slug}.md` | `public/content/posts/{slug}.md` |
| talks | `src/content/talks/{slug}.md` | `public/content/talks/{slug}.md` |
| community | `src/content/community/{slug}.md` | `public/content/community/{slug}.md` |
| products | `src/content/products/{slug}.md` | `public/content/products/{slug}.md` |
| papers | `src/content/papers/{slug}.md` | `public/content/papers/{slug}.md` |
| podcasts | `src/content/podcasts/{slug}.md` | `public/content/podcasts/{slug}.md` |
| awards | `src/content/awards/{slug}.md` | none by default; `public/content/awards/{slug}.md` only when archive.org cannot preserve the proof |
| me | `src/content/me/_meta.md` | none |

Link-only writing (no hosted body): index `url` is the external essay; do not add `public/content/posts/`.

Off-site essays hosted here: set `canonical` on the post to the original URL. `back.url` is `/{section}` except writing, which uses `/writing`.

Hosted writing details always name the author: frontmatter `author: Alejandro Sánchez`, and the first body line `*By [Alejandro Sánchez](/me)*` (organic landers may not know whose site this is). After that byline and the opening paragraph, prefer a real visual before the next long prose block.

### Awards announcement URLs

Prefer the live original when it still works. Keep a Wayback snapshot as fallback. Self-host only when archive is impossible.

1. Check whether the original announcement URL still returns a usable page (not a soft 404).
2. If live: set index `url` to that original URL, and set `archiveUrl` to a concrete `https://web.archive.org/web/{timestamp}/…` snapshot (`web.archive.org/save/` or CDX). Never invent timestamps.
3. If the original is dead or unusable: set index `url` to the Wayback snapshot (omit `archiveUrl`, or keep it matching).
4. Only if archive.org cannot capture usable proof (login walls, failed saves, media missing): add `public/content/awards/{slug}.md`, set `url: /awards/{slug}`, store assets under `public/awards/{slug}/`, and put any partial Wayback links in detail `resources`.

## Index keys

Shared: `year`, `title`, `venue`, `url`.

- products: `kind`, **`status`** (`active` / `under development` / `personal use` / `discontinued` / `failed`), `metric` (only with a verified number), **`leadership`** (line or `none`)
- writing: `topics`, `minutes`, `date` (hosted detail also needs `author`)
- papers: `kind`, `outlet`, `signal`
- talks: `event`, `reach` (audience when known)
- podcasts: `role`, `show`, `episode`, `minutes`
- community: `impact`, **`leadership`** (line or `none`)
- awards: `blurb`

### Leadership (products + community)

Before opening the PR, decide: does this entry prove leading people or orgs?

- If yes: set `leadership:` to one short public-safe line on **index and detail** (same string). Numbers must already be in `facts.yml`.
- If no: set `leadership: none` on **index and detail**.
- Do not stuff leadership into `metric` / `impact`. Do not invent headcount.

`url` is the in-site path (`/posts/{slug}`, `/talks/{slug}`, …) unless the row is link-only. Awards `url` is the live publisher announcement when it still works (with `archiveUrl` Wayback fallback), else a timestamped archive.org snapshot, or `/awards/{slug}` only when the self-host fallback applies.

## Detail `schemaType` (Schema.org JSON-LD)

Set on **detail** frontmatter only (`public/content/...`). Allowlist: `BlogPosting`, `Article`, `CreativeWork`, `Event`, `PodcastEpisode`, `SoftwareApplication`, `SoftwareSourceCode`, `Dataset`.

| Type | Rule |
|------|------|
| community | **Required.** Pick deliberately (e.g. one-night meetup → `Event` with a single-day `date`; GitHub catalog → `SoftwareSourceCode`; series / aggregate / YouTube library → `CreativeWork`). |
| talks / awards detail | Optional; default `CreativeWork`. Use `Event` only with a parseable single-day `date`. |
| posts / podcasts / products / papers | Optional; defaults are `BlogPosting`, `PodcastEpisode`, `SoftwareApplication`, and `Dataset`/`Article` from paper `kind`. |

`Event` with a fuzzy date fails the build. Off-site writing mirrors stay `BlogPosting` with `canonical` as the structured URL. Talk + community for the same night may both be `Event`.

## Detail KPI sync (list meta on the entry header)

Copy the list KPI fields onto the detail frontmatter. Detail pages render them as **badges** (split on ` · `). Strings must match the index character-for-character. No separate `kpis:` schema.

| Type | Detail fields | Header badges |
|------|---------------|---------------|
| community | `impact` | full `impact`, split on ` · ` |
| talks | `event`, `reach` | `reach` only |
| products | `kind`, `metric` (when metric exists) | `metric` only |

Products without a real metric omit the header KPI. Cite only brief-backed numbers from `memory-bank/product.md`.

### Choosing KPI text

Each badge must be readable alone. Use `{number} {noun}` — never a code a stranger has to decode.

| Good | Bad (do not ship) |
|------|-------------------|
| `12 monthly editions · 526 seats · 20k+ attendees` | `12×526 Caracas · Mexico · Santiago` |
| `567 attendees · 576+ RSVPs` | `567 · Windsurf` |
| `111,073 installs` | `111k` with no unit |
| `700+ attendees` | `reach: talk` or minutes-only when attendance is known |

**Rules:** no `N×M` shorthand; no city/chapter names as KPIs; no role/status filler (`volunteer`, `under development`, `failed`, `personal use`, `talk`) in `impact`/`metric`/`reach`. Put places and roles in `venue` / `stage` / body. Talks: audience before duration; omit `reach` when attendance and duration are both unknown. Products: lifecycle goes in index `status`; omit `metric` when there is no verified number. The validator rejects a product `metric` badge without a number.

## After adding

Run `npm run build`. Remind the user to check the live app (`npm run dev` if it is not already running). Do not start the dev server yourself unless they asked.
