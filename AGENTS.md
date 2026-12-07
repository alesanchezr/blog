# Agents

Personal site for Alejandro Sánchez (`alesanchezr.com`). Project name: **Public Self**. Vite + Preact. Content is markdown, not a CMS.

## Read first

- Humans: [README.md](README.md) — how to interact with Public Self (site, agents, updates)
- [memory-bank/product.md](memory-bank/product.md) — positioning, inventory, metrics
- [memory-bank/engineering.md](memory-bank/engineering.md) — architecture
- [memory-bank/content.md](memory-bank/content.md) — what each content type may brag about

Cursor rules in `.cursor/rules/` apply the same policy by folder.

## Content model

Two files per item (same slug), except Me and most awards:

| Type | Index | Detail |
|------|-------|--------|
| writing | `src/content/writing/` | `public/content/posts/` |
| talks | `src/content/talks/` | `public/content/talks/` |
| community | `src/content/community/` | `public/content/community/` |
| products | `src/content/products/` | `public/content/products/` |
| papers | `src/content/papers/` | `public/content/papers/` |
| podcasts | `src/content/podcasts/` | `public/content/podcasts/` |
| awards | `src/content/awards/` | none by default; `public/content/awards/` only when archive.org cannot preserve the announcement |
| me | `src/content/me/_meta.md` | `/me` |

Awards announcement `url` prefers the live original when it still works, with `archiveUrl` as a timestamped `web.archive.org` snapshot. Use the archive as `url` when the original is dead. Self-host `/awards/{slug}` only when Wayback cannot capture usable proof.

New products go in `products/`, not `tools/`. Adding an entry: follow `.cursor/skills/add-content/SKILL.md`.

## Build

After content changes that add or rename routes, run `npm run build`. Dev server is the user’s; do not start it unless asked.

Do not invent facts. Talks and community must match the inventory in `memory-bank/product.md`.
