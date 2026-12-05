# Public Self

[alesanchezr.com](https://alesanchezr.com) · [Is Agentic 100](https://is-agentic.com/scan/alesanchezr.com) · [CI](https://github.com/alesanchezr/blog/actions/workflows/ci.yml)

Alejandro Sánchez’s **digital presence** and personal knowledge base: site, voice, facts, and an agent-readable public surface. Not a blog CMS.

## What this is

Public Self is the source of truth for who I am online: work, awards, talks, products, papers, community, values, and how I write.

I update it often. It holds tone, judgment, and design preferences so I can draft social posts, essays, books, and other public writing from the same place. Recruiters can screen fit; colleagues can evaluate partnerships; agents can read the same public facts without inventing metrics.

The live product is [alesanchezr.com](https://alesanchezr.com). This repository is that presence as files, plus the engineering that keeps humans and agents aligned.

## Who it’s for

| Audience | Job |
|----------|-----|
| Recruiters and hiring partners | Decide fit from public proof |
| Colleagues and collaborators | Evaluate partnership and shared standards |
| Engineers studying the stack | Learn the agent-ready site and guardrailed content loop |
| Agents | Discover, retrieve, and cite via `/llms.txt`, markdown, MCP, REST |

This is an **informative / study-only** repository. It is not accepting external contributions.

## How to interact

### Humans

Browse [alesanchezr.com](https://alesanchezr.com). Start at [`/me`](https://alesanchezr.com/me), open a section index (writing, talks, products, papers, podcasts, community, awards), then a detail page. Reach out via [contact](https://alesanchezr.com/contact).

### Agents and tools

Public facts only. Prefer `unknown` over inventing metrics, years, or URLs.

1. Start at [`/llms.txt`](https://alesanchezr.com/llms.txt) for the agent site map.
2. Request markdown on any page with `Accept: text/markdown`.
3. Call MCP at `POST https://alesanchezr.com/mcp`, or the REST twin under `/api/v1/*`.

Call orders, tool list, and curl examples live on [`/docs`](https://alesanchezr.com/docs) and [`/mcp`](https://alesanchezr.com/mcp). OpenAPI: [`/openapi.json`](https://alesanchezr.com/openapi.json).

## How to update this presence

Preferred path: open a GitHub issue in plain language, add the **`agent`** label, and review the PR on `agent/<issue-number>`. Full loop: [docs/agent-intake.md](docs/agent-intake.md).

Or edit the markdown pairs under `src/content/` and `public/content/` (same slug) per [AGENTS.md](AGENTS.md). Ship numbers only through [`facts.yml`](facts.yml) with `source` and `as_of`; unfinished or unsourced work stays `draft: true`.

Do not invent facts, years, attendance, or KPIs.

## What’s inside

| Area | Where |
|------|--------|
| Content (index + detail pairs) | `src/content/`, `public/content/` (see [AGENTS.md](AGENTS.md)) |
| Facts registry | [`facts.yml`](facts.yml) |
| Product / engineering / editorial law / voice | [`memory-bank/`](memory-bank/) |
| Agent surface | `/llms.txt`, `/mcp`, `/api/v1/*`, `/docs` |
| Guardrails and evals | [`docs/`](docs/), [`evals/`](evals/), [`/evals`](https://alesanchezr.com/evals) |

## Documentation map

| Doc | Role |
|-----|------|
| [memory-bank/product.md](memory-bank/product.md) | Positioning, inventory, personas |
| [memory-bank/engineering.md](memory-bank/engineering.md) | Architecture (agent surface + delivery loop) |
| [memory-bank/content.md](memory-bank/content.md) | What each content type may claim |
| [memory-bank/voice.md](memory-bank/voice.md) | Tone and writing rules |
| [AGENTS.md](AGENTS.md) | Content model for coding agents |
| [docs/agent-intake.md](docs/agent-intake.md) | Issue → agent → PR |
| [docs/branch-protection.md](docs/branch-protection.md) | `main` ruleset |
| [docs/guardrails-roadmap.md](docs/guardrails-roadmap.md) | Evals and secrets |
| [evals/tasks/README.md](evals/tasks/README.md) | Eval task set |

## Local study

To read the stack locally: **Node.js 24+**, then `npm ci`, `npm run dev`, `npm run build`. Evals and API keys: [docs/guardrails-roadmap.md](docs/guardrails-roadmap.md).

## Study policy (not accepting contributions)

- **No pull requests** for features, refactors, or content edits from outside this presence.
- **Welcome:** read the code, run it locally, study the architecture, cite the live site.
- **Issues:** only to report a **factual error** on [alesanchezr.com](https://alesanchezr.com). No patch series attached.

## License

- **Application code** (app, scripts, CI, tooling in this repo): [MIT](LICENSE).
- **Personal content** (`src/content/`, `public/content/`, `facts.yml`, and memory-bank narrative about Alejandro): **all rights reserved**. Study and cite the live site; do not republish it as your own corpus.

## Contact

Prefer the site: [alesanchezr.com/contact](https://alesanchezr.com/contact).

Email: [aalejo@gmail.com](mailto:aalejo@gmail.com) · [LinkedIn](https://linkedin.com/in/alesanchezr) · [GitHub](https://github.com/alesanchezr)
