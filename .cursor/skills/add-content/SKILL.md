---
name: add-content
description: Adds or updates a site content entry with the two-file markdown model, type-specific frontmatter, homepage pin order, assets, and inventory updates. Use when adding a talk, post, paper, product, podcast, community page, award, or editing src/content or public/content markdown.
---

# Add content

Read [memory-bank/content.md](../../../memory-bank/content.md) and the matching `.cursor/rules/content-*.mdc` before writing.

## Checklist

```
- [ ] Pick the type and primary identity from content.md
- [ ] Index card in src/content/{type}/{slug}.md
- [ ] Detail page in the paired public folder (skip for awards, Me, link-only writing)
- [ ] Required index preview keys for that type
- [ ] KPI sync on detail (same strings as index — see below)
- [ ] _meta.md order if the item should pin on the homepage
- [ ] Assets under public/ (talks decks/photos, product PDFs, Me photo)
- [ ] Talks/community: update appearances inventory in memory-bank/product.md
- [ ] Product metrics: update product.md when inventing or changing a brief-backed number
- [ ] Metrics match product.md; no invented facts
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
| awards | `src/content/awards/{slug}.md` | none |
| me | `src/content/me/_meta.md` | none |

Link-only writing (no hosted body): index `url` is the external essay; do not add `public/content/posts/`.

Off-site essays hosted here: set `canonical` on the post to the original URL. `back.url` is `/{section}` except writing, which uses `/writing`.

## Index keys

Shared: `year`, `title`, `venue`, `url`.

- products: `kind`, `metric`
- writing: `topics`, `minutes`, `date`
- papers: `kind`, `outlet`, `signal`
- talks: `event`, `reach` (audience when known)
- podcasts: `role`, `show`, `episode`, `minutes`
- community: `impact`
- awards: `blurb`

`url` is the in-site path (`/posts/{slug}`, `/talks/{slug}`, …) unless the row is link-only.

## Detail KPI sync (list meta on the entry header)

Copy the list KPI fields onto the detail frontmatter. Detail pages render them as **badges** (split on ` · `). Strings must match the index character-for-character. No separate `kpis:` schema.

| Type | Detail fields | Header badges |
|------|---------------|---------------|
| community | `impact` | full `impact`, split on ` · ` |
| talks | `event`, `reach` | `reach` only |
| products | `kind`, `metric` (when metric exists) | `metric` only |

Products without a real metric omit the header KPI. Cite only brief-backed numbers from `memory-bank/product.md`.

## After adding

Run `npm run build`. Remind the user to check the live app (`npm run dev` if it is not already running). Do not start the dev server yourself unless they asked.
