# Content editorial policy

Long-form rules for what each content type is allowed to brag about. Product positioning lives in [product.md](product.md). Architecture lives in [engineering.md](engineering.md). Cursor rules under `.cursor/rules/` stay short and point here.

The site sells four identities. Each content type sells the proof that looks native on that surface.

---

## 1. Four identities

A visitor should leave believing Alejandro is:

| Identity | What “amazing” looks like | Native proof |
|----------|---------------------------|--------------|
| **Engineer** | Systems other developers actually run; judgment under constraints | Architecture, source, production use, install path, method |
| **DevRel / community** | Developers show up, return, and teach each other in rooms he built | Recurring events, attendance, chapters, hosting, teaching library |
| **Product** | A problem, a user, a scope, and something shipped | Why, who, tradeoff, adoption, lifecycle |
| **Curriculum** | A learner can do something new after the sequence he designed | Practice loop, sequencing, tutor/exercise design, career path, measured learning |

Same fact, different job. LearnPack on a product page is problem → why → install → who it serves. LearnPack on a talk page is the live idea. LearnPack on a paper is the learning claim. Repeating an install count on every surface turns proof into a slogan.

---

## 2. Division of labor

| Type | Primary sell | Secondary | Leave for another type |
|------|--------------|-----------|------------------------|
| **Me** | All four, as one career | Links into the proof | Lists, metrics dumps, syllabi |
| **Products** | Engineer + Product | Curriculum, when the thing is a learning system | Meetup scale, stage invitations |
| **Writing** | Engineer judgment + Product thinking | Curriculum / community opinions | Event recaps, attendance |
| **Papers** | Curriculum + Engineer rigor | Product research | Venue names, install counts |
| **Talks** | DevRel (a room invited him and he held it) | Engineer or curriculum, depending on the session | Product docs, dataset methods |
| **Community** | DevRel | Curriculum as rooms and teaching | Keynote framing |
| **Podcasts** | Curriculum empathy + developer conversation | Community voice | Architecture essays, product specs |
| **Awards** | Third-party check on Product + Curriculum | Community, when the honor is ecosystem | Self-scored engineer claims |

**Homepage first-three** (`_meta.md` `order:`) is a brand decision. A hiring manager who only opens homepage previews should still collect all four identities.

---

## 3. Pairing and folders

Most types are two files, same slug:

| Type | Index card (homepage / `/{section}`) | Detail page |
|------|--------------------------------------|-------------|
| Writing | `src/content/writing/` | `public/content/posts/` |
| Talks | `src/content/talks/` | `public/content/talks/` |
| Community | `src/content/community/` | `public/content/community/` |
| Products | `src/content/products/` | `public/content/products/` |
| Papers | `src/content/papers/` | `public/content/papers/` |
| Podcasts | `src/content/podcasts/` | `public/content/podcasts/` |
| Awards | `src/content/awards/` | none by default (`/awards` list); `public/content/awards/` only when archive.org cannot preserve the announcement |
| Me | `src/content/me/_meta.md` | that one file (`/me`) |
| Site chrome | `src/content/site.md` | homepage headline / footer |

Writing is the pairing exception: details are `/posts/{slug}`, not `/writing/{slug}`.

Index frontmatter is loaded by `src/lib/content.ts`. Preview lines are formatted in `src/lib/previewMeta.ts`. Detail chrome is type-specific (`PostPage`, `TalkPage`, `PodcastPage`, `PaperPage`, `ProductPage`; `/community/*` reuses TalkPage).

Link-only writing rows (old DEV posts without a hosted body) point straight at the external URL from `src/content/writing/` and do not get a `public/content/posts/` file.

**Legacy:** `src/content/tools/` and `public/content/tools/` are the old name. New work goes in `products`. `/tools` permanently redirects to `/products`.

**Deferred:** `bets` and `causes` stay on disk, off the homepage. No dedicated brand rules until those sections return.

---

## 4. One identity rule

When adding or rewriting a file, pick the **one identity that type is for**, then add at most one supporting identity.

- A product page may say “built for juniors who need instant feedback” (curriculum as user and design). It should link Caracas attendance, not retell it.
- A community page may say people learned in the room. It should link LearnPack, not become the LearnPack spec.
- A talk page may say he live-coded a product. It should link the product page, not become it.
- Me (and the homepage headline / one-liner on `site.md`) is the only place that braids all four in one breath.

---

## 5. What to highlight per type

### Me (`src/content/me/_meta.md`, homepage `site.md`)

- Name the four in headline and bio: software, how people learn it, rooms for developers, products from that loop.
- One proof link per identity, then stop.
- Voice: operator who has done the work. `ask` is stronger than a stack dump.

### Products

Primary: engineer + product. Curriculum only when the product is a learning system.

- Engineer: architecture, constraints, source, where it runs.
- Product: user, job, tradeoff, adoption, status (active / under development / personal use / discontinued / failed).
- Curriculum: practice runtime (lessons, quizzes, auto-grade, tutor) on LearnPack-class products.
- Preview meta: `kind · metric · status`. Kind is engineering shape; metric is the product brag; status is lifecycle and is hidden on the list when `active`. Cite only brief-backed numbers from [product.md](product.md).
- `status` is required on the index: `active`, `under development`, `personal use`, `discontinued`, or `failed`. A failed product is proof too: state it plainly and explain why in a `**Why it failed.**` block. Lifecycle never goes in `metric`. `validate:content` fails a `metric` badge with no number or with lifecycle words.

**Dual-file KPI:** when `metric` exists, put the same `kind` and `metric` on the detail frontmatter (`public/content/products/{slug}.md`). List preview is `kind · metric`; detail header shows **`metric` only** as badge(s) (split on ` · `). Keep `downloads` aligned with `metric` when they express the same install figure.

Detail keys: `title`, `tagline`, `kind`, `metric` (when available), optional `since` / `version` / `license` / `downloads`, `why` (required), `stack` (required, or `none`), `install` when relevant, optional `videos[]` (`title`, `url`; shown side by side above the body), `links[]`, `back`, `next`.

**Reader shape (enforced by `validate:content`):** every live product detail has `why` (the problem), `stack`, a `**Who it is for.**` block, and an `**Impact.**` or `**Status.**` block. Software products also carry an `**Architecture.**` and a `**Technical achievements.**` block whenever there is a source to read (editorial rule, not enforced by the validator; steps in `.cursor/skills/add-content/SKILL.md` § Product technical section). `leadership` renders as the role line on the products list and detail header, hidden when `none`.

### Writing

Primary: how he thinks. Engineer architecture claims with a real system as evidence. Product: what to ship, what to refuse, who the artifact is for.

- Topics on the preview name the *idea*. Minutes and date are chrome.
- Off-site essays hosted here set `canonical` to the original URL so this site does not steal SEO.
- Detail keys: `title`, `author`, `date`, `minutes`, `deck`, optional `canonical`, `back`, `next`.
- Index keys: `year`, `title`, `venue`, `url`, `date`, `minutes`, `topics`.
- **Author:** every hosted post sets `author: Alejandro Sánchez` and opens the body with `*By [Alejandro Sánchez](/me)*` so organic landers see who wrote it (JSON-LD already points at `/me#person`; this is the visible byline until post chrome reads frontmatter).

Keep at least one literacy or community essay eligible for the first three when pinning, so writing does not read as a pure infrastructure blog.

#### Visual rhythm (hosted posts)

Long posts (`minutes >= 8`) must not ship as a wall of plain paragraphs. Break the scan with markdown devices that already render on this site. Do not invent facts, metrics, or quotes just to decorate.

**Early visual:** after the opening paragraph (the byline does not count), prefer a real visual before the next long prose block: image, graph, diagram, illustration, mermaid figure, or a short evidence table. Skip only when no honest visual exists; do not invent screenshots or fake charts. Hero-image-first posts already satisfy this. Reference: `public/content/posts/what-broke-when-18-agents-ran-our-website.md`, `public/content/posts/ai-literacy.md`.

| Device | Markdown | Use for |
|--------|----------|---------|
| Highlight | `<mark>key phrase</mark>` | One short stake phrase (a few words), sparingly |
| Lesson | `> [!lesson]` then the line | The takeaway after a failure story |
| Note | `> [!note]` then the line | A definition or aside the reader should scan |
| Warn | `> [!warn]` then the line | A risk or “do this before you ship” |
| Quote | plain `>` | Real quotations only |
| Structure | lists, tables, figures with captions, short bold lead-ins | Evidence the eye can grab |

Allowlisted callout tags only: `lesson`, `note`, `warn`. Reference craft: `public/content/posts/what-broke-when-18-agents-ran-our-website.md`.

### Papers

Primary: curriculum design with engineering rigor.

- Curriculum: what an AI engineer is hired to know; whether tutors help; engagement; feedback latency; retention.
- Engineer: method, labels, validators, reproducible repo, open license.
- Product research as the quiet third: these papers decide what to teach and what to drop.
- Preview meta: `kind · outlet · signal`. Signal is the curriculum + method proof (method, data size, curriculum claim — not installs or attendance).

One standard detail template. Frontmatter only (no body prose): title + subtitle → authors + affiliations → status/venue/pages/DOI → primary resource button → **Abstract** → keywords → plain words → optional `highlights` (`{name, body}` list) → optional `note` → remaining resources → citation + bibtex → next. Include optional `date` (citation date; falls back to index `year`) and `funding` when available. Resources are ordered with the first item as the main CTA. Page description and Scholar `citation_*` tags are derived; do not hand-type `summary`, `byline`, `cta`, `abstractLabel`, `whyHere`, `description`, `ogDescription`, or `citationMeta`.

Placeholder or unfinished papers: `draft: true` on index + detail; stay out of homepage pins. Do not invent findings. Agent workflow: `.cursor/rules/content-papers.mdc`.

### Talks

Primary: DevRel. A room invited him; he held it; he taught a hard idea live. The session topic then borrows engineer or curriculum.

- Venue, audience type, stage or mic, artifact (video, deck, photo).
- Engineer on builder sessions (vibe coding, site performance, React architecture).
- Curriculum on career-path sessions (junior to senior, interview tips, what he wished he had been told).
- Product only as the thesis of the talk, never a feature list.

Preview meta: `event · reach`. Event is the DevRel proof. Reach should be audience when known (`567 attendees`), not duration alone. Duration is logistics.

**Dual-file KPI:** put the same `event` and `reach` on the detail frontmatter (`public/content/talks/{slug}.md`). List preview is `event · reach`; detail header shows **`reach` only** as badge(s) (split on ` · `). Strings must match the index character-for-character.

Workshops stay in talks when he is the instructor on a stage. Recurring organizing stays in Community.

Talks and community facts must match the appearances inventory in [product.md](product.md).

### Community

Primary: DevRel, unapologetic about people.

- Rooms founded or hosted, and the ritual that made people return.
- Expansion as community craft: chapters, local hosts, same format in a new city.
- Series scale with honest bounds. Do not conflate Caracas Tech Meetup / The Tech Meeting with today’s unrelated `ccstechmeetup.com`.
- YouTube teaching lives here as a public classroom (distribution), not a keynote.
- Preview meta: `impact` only. Quantified people proof (`12 Caracas editions · 526 seats · 20k+ attendees across cities`), never cryptic codes. Bare city lists as fake KPIs (`Mexico · Santiago`) stay banned; a city may qualify which editions a number counts.

**Dual-file KPI:** copy the same `impact` onto the detail frontmatter (`public/content/community/{slug}.md`). The detail header shows that string as badge(s) (split on ` · `). Do not invent a separate `kpis:` schema.

**`schemaType` (required on community detail):** every `public/content/community/{slug}.md` must set `schemaType` to an allowlisted Schema.org type. Community is a mixed bucket (one-night meetups, multi-year series, GitHub catalogs, YouTube libraries), so path alone must not imply `Event`. See § Schema.org below.

Curriculum design of tutorial series is argued on Products and Writing, then linked.

### Podcasts

Primary: curriculum empathy and developer conversation.

- Host role, show, episode, duration.
- Learner blockers (where people stall).
- Long unscripted talk as DevRel.
- Engineer / product stay off episode pages unless a future episode is actually about architecture or shipping.

Preview meta: `role · show · episode · minutes`. Guest spots, if added later, are a different claim (invited into someone else’s room) and should say so in `role`.

### Awards

Primary: third-party check, mostly curriculum and product.

- Each `blurb` names which identity the honor tracks.
- Institutional 4Geeks trophies prove the education system he helped design. They prove engineer-him only if the blurb points at a product or system choice.
- Keep the list short and believable. Do not import the full institutional awards page.
- **Announcement URLs:** prefer the live original as index `url` when that page still works; keep a concrete `https://web.archive.org/web/{timestamp}/…` snapshot in `archiveUrl`. If the original is dead or unusable, set `url` to the Wayback snapshot. Never invent timestamps. Self-host `/awards/{slug}` (`public/content/awards/` + assets under `public/awards/`) only when archive.org cannot capture usable proof.

---

## 6. Integrity

- Never invent years, venues, attendance, installs, awards, view counts, or URLs.
- If a number is pending, omit it. Reconcile the same metric everywhere it appears (Me, product frontmatter, detail `downloads`, [product.md](product.md)).
- Talks and community: do not invent missing SoFloDevCon years, the Chile Node.js community name, or the three unnamed Tech Meetup chapter cities.
- YouTube view counts: use verified current public numbers from the product inventory. Do not reinflate older claims.
- LearnPack VS Code installs: use the brief-backed figure recorded in [product.md](product.md). If Me, index `metric`, and detail `downloads` disagree, stop and align them to that source before shipping a number change. This docs pass does not rewrite existing copy; later content work must not widen the drift.
- Canonical URLs for mirrored essays stay on the original publisher.

### KPI labels (`impact` / `metric` / `reach`)

Badges split on ` · `. **Each badge must make sense alone to a stranger** who never opened the page.

**Format:** `{number} {noun}` — what the number counts. Good: `12 Caracas editions · 526 seats · 20k+ attendees across cities`, `567 attendees`, `111,073 installs`, `18,530+ RSVPs`.

**Never write:**
- Multiply / algebraic shorthand that needs a legend (`12×526`, bare `3×` without saying *what* grew)
- Place names as if they were metrics (`Mexico · Santiago`)
- Role, status, or filler in the KPI field (`volunteer every edition`, `under development`, `failed`, `talk`, `personal use`) when those belong in `venue`, `kind`, `stage`, or body
- Codes, abbreviations, or insider ritual jargon as the metric itself

**By field:**
- Community `impact` — people, editions, RSVPs, views, stars. Expansion cities go in venue or body.
- Talks `reach` — audience first (`700+ attendees`). Duration alone is logistics; use only when attendance is unknown. Omit `reach` when both are unknown. Never `reach: talk`.
- Products `metric` — adoption or outcome numbers from [product.md](product.md). Lifecycle words are not metrics; put them in `status` and omit `metric` when there is no verified number (enforced by `validate:content`).

---

## 7. Index frontmatter keys

Shared: `year`, `title`, `venue`, `url`.

| Type | Extra preview keys | Also on detail (must match) |
|------|--------------------|-----------------------------|
| Products | `kind`, **`status`**, `metric`, **`leadership`** | `kind`, `metric` (header when metric set), **`leadership`** |
| Writing | `topics`, `minutes`, `date` | — |
| Papers | `kind`, `outlet`, `signal` | — |
| Talks | `event`, `reach` | `event`, `reach` |
| Podcasts | `role`, `show`, `episode`, `minutes` | — |
| Community | `impact`, **`leadership`** | `impact`, **`leadership`**, **`schemaType` (required)** |
| Awards | `blurb` (and announcement `url`) | — |

### Leadership (`leadership` on products + community)

Agent-authored meta (same discipline as KPIs / `schemaType`), consumed by the public recruiter MCP. On products it is also shown to visitors as the role line (list and detail header).

- **Required** on every live products and community index entry (and matching detail): a short leadership line, or the literal `none`.
- Use a real line when the entry proves leading people or orgs (team ownership, founding/organizing, CPTO/CEO scope). Use `none` when it does not.
- Dual-file sync: index and detail strings must match character-for-character (including `none`).
- Do not put leadership blurbs into `metric` / `impact` / `reach`.
- Numbers inside `leadership` must resolve to [`facts.yml`](../facts.yml).
- Writing / podcasts / talks / papers: omit unless the piece clearly asserts team/org leadership (then set and sync like products).

Section chrome in `_meta.md`: `label`, `hover`, optional `intro`, optional `order: [slug…]`.

---

## 7b. Schema.org (`schemaType` on detail pages)

JSON-LD is emitted at build and on SPA navigation from detail frontmatter plus section defaults. See [engineering.md](engineering.md).

**Allowlist:** `BlogPosting` | `Article` | `CreativeWork` | `Event` | `PodcastEpisode` | `SoftwareApplication` | `SoftwareSourceCode` | `Dataset`.

| Detail family | `schemaType` |
|---------------|--------------|
| Community | **Required** on every detail page |
| Posts | Default `BlogPosting` (mirrors stay BlogPosting; structured `url` follows `canonical`) |
| Podcasts | Default `PodcastEpisode` |
| Products | Default `SoftwareApplication` |
| Papers | Default `Dataset` when index `kind: dataset`, else `Article` |
| Talks / self-hosted awards | Default `CreativeWork` |

**`Event`:** only when detail `date` parses to a specific calendar day. Fuzzy ranges (`2013–2014`), `ongoing`, month-year-only, and year-only fail `validate:content`. Do not invent ISO dates to unlock Event.

Same-night talk + community pages may both be `Event` if each page opts in and each date parses. No uniqueness check across sections.

---

## 8. Adding an entry

Follow the project skill `add-content`: index card, detail page (when the type has one), `_meta.md` `order` if it should pin, assets under `public/`, inventory updates in [product.md](product.md) for talks/community, then `npm run build`.
