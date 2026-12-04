# Product context

PM-facing product truth for **alesanchezr.com** (personal site). Engineering detail lives in [engineering.md](engineering.md). Editorial law for what each content type may brag about lives in [content.md](content.md).

---

## 1. What it is

A personal homepage and writing surface for Alejandro Sánchez: a quiet, icon-driven index of me, papers, writing, products, podcasts, talks, and awards, plus markdown detail pages for ventures, posts, talks (with embeddable video), podcasts (audio embed or scrubber, chapters, listen/transcript links), papers (abstract, cite, bibtex), and products (why, install, links). Bets and causes content is retained under `src/content/` but deferred from the homepage for now.

---

## 2. Why now

AI education and agent tooling are moving fast; the site should present a clear point of view and a scannable body of work without a blog-theme dashboard.

---

## 3. Value proposition

One place to meet Alejandro — name first, strong opinions second — then drill into real work by type.

The site sells four identities: **engineer**, **DevRel / community**, **product**, and **curriculum design**. The homepage and `/me` braid all four. Each other content type proves the slice that looks native there (see §6 and [content.md](content.md)).

---

## 4. Who it’s for

| Layer | Who |
|--------|-----|
| **Company buyers** | Recruiters, partners, press evaluating credibility |
| **Individual buyers/users** | Engineers, educators, founders following AI edtech |
| **Beachhead (priority)** | People landing from talks, LinkedIn, GitHub, or 4Geeks |
| **Long-tail / vision** | Archive of work that compounds SEO and LLM discoverability (prerendered HTML, `/llms.txt`, `/content/*.md`, sitemap) |

---

## 5. Jobs to be done

- Visitor: understand who Alejandro is in under ten seconds, then open one section.
- Alejandro: add a talk/paper/post by dropping one markdown file, never editing layout.
- Reader: open a linked post, talk, podcast, paper, tool, or venture page without leaving the same visual system.

---

## 6. Product principles

- Brand first: name is the hero; headline and one-liner support it.
- One composition: no cards, no stat strips, one accent used sparingly.
- Content as files: folder per type, file per item.
- Me opens as its own page (`/me`): single profile file (`me/_meta.md`) with photo, short bio, fact rows, links — not a home accordion list.
- Awards open as their own page (not a home accordion): short believable list with candid blurbs and announcement links.
- Accordion sections (`papers`, `writing`, `products`, `podcasts`, `talks`, `community`) show a quiet home preview (top 3 pinned + “see the rest →”) and a full index at `/{section}` with section-specific brag meta (products: kind/metric; writing: topics/minutes/date; papers: kind/outlet/signal; talks: event/reach; podcasts: role/show/episode/minutes; community: impact).
- Papers detail pages: abstract, resources, citation, bibtex under `public/content/papers/`. Real entry: `ai-engineer-interview-questions`.
- Podcasts detail pages: player, tl;dr, chapters under `public/content/podcasts/`.
- Products detail pages: tagline, why, install, links under `public/content/products/`. Named **products** (not tools) so product sense is visible.
- Talks are stage/panel/workshop appearances only (with video or deck when we have them).
- Community is a separate section for meetups, hackathons, organizing proof, and YouTube teaching — not mixed into talks.
- Four-skill brand: each content type has a primary sell (Me = all four; products = engineer + product; writing = engineer judgment + product thinking; papers = curriculum + engineer rigor; talks = DevRel + the session thesis; community = DevRel; podcasts = curriculum empathy; awards = third-party curriculum/product check). Folder rules and [content.md](content.md) are the editorial law. One primary identity plus at most one supporting identity per page.

---

## 7. Scope

**In:** Homepage personal-page design; section folders; themed markdown routes (`/posts`, `/talks`, `/community`, `/podcasts`, `/papers`, `/products`, `/awards`, `/4geeks`, `/sanbra`, `/learnpack`); real talks under `src/content/talks/` + `public/content/talks/`; community/organizing under `src/content/community/` + `public/content/community/`.

**Out (TBD):** Homepage bets/causes sections (content kept, deferred via `DEFERRED_SECTIONS`); real content for remaining invented placeholders (papers where still fictional); SSR of section lists; CMS.

**Podcasts:** Homepage `#podcasts` lists the two real *Code sets you free* episodes Alejandro hosted (with Tomás González). Index under `src/content/podcasts/`; detail under `public/content/podcasts/` with Spotify embed + Buzzsprout / show links.

| Year | Episode | Show | Links |
|------|---------|------|-------|
| 2024 | The struggles when learning to code (Ep. 2) | Code sets you free | [Spotify](https://open.spotify.com/episode/7kloX4CA7VBBLsZS4eeROE) · [Buzzsprout](https://www.buzzsprout.com/2309390/episodes/14604775-the-struggles-when-learning-to-code) |
| 2024 | Your enemies while learning to code (Ep. 1) | Code sets you free | [Spotify](https://open.spotify.com/episode/3zmcEOY5PyZCaA2iY3aQgc) · [Buzzsprout](https://www.buzzsprout.com/2309390/episodes/14461036-your-enemies-while-learning-to-code) |

Show hub: [learn.4geeks.com/podcast](https://learn.4geeks.com/podcast) · [Spotify show](https://open.spotify.com/show/4jOf9ngqajCcVgOEXmtiNW)

**Awards:** `/awards` lists six real 4Geeks recognitions curated for Alejandro’s curriculum / CTO / product lens (Forbes AI-Focused, Fortune Spanish Speakers, South Florida Tech Hub Education Champion, Excellence in Education Best Coding Bootcamp / Most Innovative / Career Oriented) — not the full institutional awards page.

**Writing:** Homepage `#writing` lists real essays. Hosted mirrors under `/posts/*` carry a `canonical` to the original URL (usually 4geeks.com) so this site does not steal SEO from the source; two older DEV posts are link-only.

**Products:** Homepage `#products` previews the first three pinned products with kind/metric; `/products` is the full index (index under `src/content/products/`, detail under `public/content/products/`). Assets such as the Canis guide live under `public/products/`. Old `/tools` URLs permanently redirect to `/products`.

| Slug | Status |
|------|--------|
| `learnpack` | Active — CLI + learnpack.co |
| `learnpack-vscode` | Active — VS Code extension |
| `4geeks-student` | Active — VS Code extension |
| `caxton` | Active — agent-operated CMS |
| `mcp-server-standards` | Published as design pattern / article |
| `onhundred` | In personal use |
| `canis` | Discontinued (2010–2017); PDF guide at `/products/guia-canis.pdf` |
| `learnpack-v2` | In design |
| `restdb` | In design |

Cite only brief-backed metrics (e.g. LearnPack 88,268 VS Code installs mid-2025); omit pending usage numbers.

---

## 8. Success

Visitors recognize the design language immediately; adding content is a file drop; build stays green.

---

## 9. Appearances inventory

Corrected source of truth for talks and community proof (shipped on the site). Do not invent missing years or venues.

### Talks and panels (with video or confirmed stage)

| Year | Title | Venue | Link / note |
|------|-------|-------|-------------|
| 2025 | Vibe Coding with AI Warm-up Party | 4Geeks bilingual livestream · Windsurf FDE guest · 567 attendees | https://www.youtube.com/live/yDjMlrKaiN4 |
| 2025 | AI Unleashed: Build, Design, and Ship in Half an Hour with Vibe Coding | SoFlo DevCon 2025 · Carl DeSantis / NSU Davie · **May 17, 3:40–4:40 PM · Room 3032** (Session 6 / schedule I19) | [agenda](https://tickets.joinshowup.io/event/soflo-devcon-2025-celebrating-30-years-of-techno-nbsbv1) · listed on [past speakers](https://soflodevcon.net/) · promo `/talks/soflo-devcon-2025.jpg` · no public recording/slides found |
| 2024 | Skills de un programador para los próximos 10 años | Blindma1den Hack & Code, Spain (Spanish) | https://www.youtube.com/live/_qe-sCiuI14 · deck `/talks/junior-devs-para-el-futuro-blindma1den-2024.pdf` (*El Rol del Desarrollador Junior Para los próximos 15 años*, 32 slides) |
| 2022 | From Junior to Senior (*Pero sin la quemazón*) | SoFloDevCon, Fort Lauderdale | Deck: `/talks/from-junior-to-senior-soflo-devcon-2022.pdf` (42 slides); confirmed by Alejandro |
| 2024 | Co-founder Explains Philosophy & Approach | 4Geeks Academy (member interview) | https://youtu.be/HUSi4cVX5vc |
| 2021 | Las 10 cosas que quisiera que me hubieran dicho cuando estaba aprendiendo | GeekCon 2021 | deck `/talks/geekcon-2021.pdf` (60 slides) |
| 2021 | Tips para una buena entrevista | GeekCon 2021 · online (same [#GeekCON 2021](https://www.youtube.com/live/dyn4-h1Dlx8) stream) | https://www.youtube.com/live/dyn4-h1Dlx8?t=10372 · deck `/talks/tips-buena-entrevista-geekcon-2021.pdf` (23 slides) |
| 2021 | De programador junior a senior | **Nuwe** (not Chile Node) · June 2021 · `#BDTHackathon` | https://youtu.be/tmM8fdjAeYA · deck `/talks/de-junior-a-senior-nuwe-2021.pdf` |
| 2021 | Data Science Salon panel | Miami ML/AI Meetup Week · Sep 16, 2021 | https://www.youtube.com/live/1qPZmuap9JQ |
| 2021 | Workshop \| Intro to Python | South Florida Tech Hub Lunch & Learn (you instructing) | https://youtu.be/f7-2P_9rQK4 |
| 2018 | React.js workshop | ShellHacks 2018 · FIU PG-6 Tech Station, Miami (Sep 14–16; 700+ students) | deck `/talks/react-js-shellhacks-2018.pdf` (14 slides) · CodeSandbox `my7xnjnx8x` |
| 2018 | How To Make Your Site Fast For Your Users And SEO | WordCamp Miami 2018 · FIU School of Business (Mar 17) | https://youtu.be/UjL_05k-IuA · [WordPress.tv](https://wordpress.tv/2019/01/23/alejandro-sanchez-how-to-make-your-site-fast-for-your-users-and-seo/) · [slides](https://docs.google.com/presentation/d/1497dUw5ED3G-SxNF2Vhm1zMAh6G2YqhqQDe-k9nKMKM/edit) · photo `/talks/wordcamp-miami-2018.jpg` |
| 2013 | Ser developer | JOINCIC 2013 · Aula Magna, **UCAB**, Caracas (29 May–1 Jun; USB co-organized) | deck `/talks/ser-developer-joincic-2013.pdf` (57 slides) · [Slideshare](https://www.slideshare.net/slideshow/presentation-joincic2013/22257500) |

### Community / organizing / teaching (homepage `community` section — not talks)

- **Caracas Tech Meetup / The TechMeetup / The Tech Meeting:** founded and hosted in Caracas — **12 monthly editions**, **526-seat amphitheater**; chapters in **Mexico City**, **Santiago (with Start-Up Chile)**, and **3 other cities**. Run attested **2013–2014** ([CCS Tech MeetUp](https://www.youtube.com/watch?v=z1vKJwkCUtM) Sep 2013 on old 4Geeks channel; May 2014 edition also documented). LinkedIn self-report: **20,000+ attendees** aggregate for “The Tech Meeting.” 4Geeks history names The TechMeetup as the monthly Caracas ecosystem event. **Still missing:** names of the 3 other chapter cities; per-city attendance. Note: today’s [ccstechmeetup.com](https://ccstechmeetup.com/) is a *different* Caracas meetup (Ecosistema Startup Venezuela organizers) — do not conflate with Alejandro’s 2013–2014 run.
- **4Geeks events:** mostly under your supervision — 21,000+ RSVPs, 3,400 attendees (broader academy-era program; distinct from the Tech Meetup series total).
- **Windsurf Miami meetup:** organized as Windsurf community representative.
- **eMerge Miami hackathon:** co-organizing the next edition (listed as 2026 on site).
- **YouTube teaching** (`/community/youtube-teaching`): curated top tutorials Alejandro published on 4Geeks Academy channels (thumbnail + description list). Verified standouts: Gitpod explainer (`mwXUhqOHjzY`, ~11k), LearnPack (`noKAD-d_z3c`, ~7.2k), React interactive intro (`yRjmuLAH25s`, ~5.6k), HTML/CSS intros, scalable React architecture (`qqvJR1tTBbs`, 37 min), Vite React start, landing-page live class. Older “~55k React / ~25k subs” claim not verified against current public view counts — do not reinflate.

### Corrections and open gaps

- A prior note calling `tmM8fdjAeYA` a Chile Node.js community talk was **wrong** — YouTube metadata is Nuwe, June 2021.
- `f7-2P_9rQK4` is a Tech Hub Lunch & Learn Python workshop with Alejandro instructing, **not** a SoFloDevCon organizers reel.
- SoFloDevCon confirmed years on record: **2022** (From Junior to Senior + deck) and **2025** (AI Unleashed / vibe coding). Resume “annual speaker” may be fairer now but still needs any other years before claiming every year on the site.
- Still missing: Chile’s largest Node.js community name and talk year (no verified link yet); other SoFloDevCon years beyond 2022/2025 if any.
