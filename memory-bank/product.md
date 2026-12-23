# Product context

PM-facing product truth for **alesanchezr.com** (personal site). Engineering detail lives in [engineering.md](engineering.md). Editorial law for what each content type may brag about lives in [content.md](content.md).

---

## 1. What it is

**Public Self** is the project name for this presence (see [README.md](../README.md)). A personal homepage and writing surface for Alejandro Sánchez: a quiet, icon-driven index of me, papers, writing, products, podcasts, talks, and awards, plus markdown detail pages for ventures, posts, talks (with embeddable video), podcasts (audio embed or scrubber, chapters, listen/transcript links), papers (abstract, cite, bibtex), and products (why, install, links). Bets and causes content is retained under `src/content/` but deferred from the homepage for now.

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
| **Long-tail / vision** | Archive of work that compounds SEO and **agent** discoverability — Is Agentic **100** via `/llms.txt`, markdown negotiation, OpenAPI/MCP, prerendered HTML + JSON-LD (see [engineering.md](engineering.md) §2) |

---

## 5. Jobs to be done

- Visitor: understand who Alejandro is in under ten seconds, then open one section.
- Alejandro: add a talk/paper/post by dropping one markdown file, never editing layout — or open a GitHub issue with label `agent` and let a headless agent open a PR under CI guardrails.
- Reader: open a linked post, talk, podcast, paper, tool, or venture page without leaving the same visual system.
- Agent / recruiter bot: screen or cite Alejandro from public facts via `/mcp` or `/api/v1/*` without inventing metrics.

---

## 6. Product principles

- Brand first: name is the hero; headline and one-liner support it.
- One composition: no cards, no stat strips, one accent used sparingly.
- Content as files: folder per type, file per item.
- Me opens as its own page (`/me`): single profile file (`me/_meta.md`) with photo, short bio, fact rows, links — not a home accordion list.
- Awards open as their own page (not a home accordion): short believable list with candid blurbs. Announcement `url` prefers the live original when it still works (`archiveUrl` keeps the Wayback snapshot); archive as `url` when the original is dead; self-hosted `/awards/{slug}` only when Wayback cannot preserve the proof.
- Accordion sections (`papers`, `writing`, `products`, `podcasts`, `talks`, `community`) show a quiet home preview (top 3 pinned + “see the rest →”) and a full index at `/{section}` with section-specific brag meta (products: kind/metric; writing: topics/minutes/date; papers: kind/outlet/signal; talks: event/reach; podcasts: role/show/episode/minutes; community: impact).
- Papers detail pages: abstract, resources, citation, bibtex under `public/content/papers/`. Real entries: `ai-engineer-interview-questions` (**What the Market Expects from AI Engineers** — open study of 1,988 labeled questions + companion prep kit at `/papers/ai-engineering-interview-student-kit.pdf`); `mastering-technical-knowledge` (**Mastering Technical Knowledge** — curriculum framework on Memory Retention, Feedback Quality, Learning Mastery, and Motivation; full essay on [4geeks.com](https://4geeks.com/en/blog/ai-powered-learning/mastering-technical-knowledge); old `/posts/…` redirects to `/papers/…`).
- Podcasts detail pages: player, tl;dr, chapters under `public/content/podcasts/`.
- Products detail pages: tagline, why, install, links under `public/content/products/`. Named **products** (not tools) so product sense is visible.
- Talks are stage/panel/workshop appearances only (with video or deck when we have them).
- Community is a separate section for meetups, hackathons, organizing proof, and YouTube teaching — not mixed into talks.
- Four-skill brand: each content type has a primary sell (Me = all four; products = engineer + product; writing = engineer judgment + product thinking; papers = curriculum + engineer rigor; talks = DevRel + the session thesis; community = DevRel; podcasts = curriculum empathy; awards = third-party curriculum/product check). Folder rules and [content.md](content.md) are the editorial law. One primary identity plus at most one supporting identity per page.

---

## 7. Scope

**In:** Homepage personal-page design; section folders; themed markdown routes (`/posts`, `/talks`, `/community`, `/podcasts`, `/papers`, `/products`, `/awards`, `/4geeks`, `/sanbra`, `/learnpack`); real talks under `src/content/talks/` + `public/content/talks/`; community/organizing under `src/content/community/` + `public/content/community/`.

**Out (TBD):** Homepage bets/causes sections (content kept, deferred via `DEFERRED_SECTIONS`, marked `draft: true`); fictional placeholder papers kept on disk as `draft: true` (not listed or prerendered); SSR of section lists; CMS.

**Shipped (guardrails):** Voice (Vale + `voice.md`), agent intake (issue → Cursor → PR), and evals v1 (23 tasks, fitness gates, Jev advisory judge, `/evals`) — see [engineering.md](engineering.md) §3 and [docs/guardrails-roadmap.md](../docs/guardrails-roadmap.md). Open: full multi-model Cursor suites + finishing Jev calibration (≥17/20 within 1pt).

**Podcasts:** Homepage `#podcasts` lists the two real *Code sets you free* episodes Alejandro hosted (with Tomás González). Index under `src/content/podcasts/`; detail under `public/content/podcasts/` with Spotify embed + Buzzsprout / show links.

| Year | Episode | Show | Links |
|------|---------|------|-------|
| 2024 | The struggles when learning to code (Ep. 2) | Code sets you free | [Spotify](https://open.spotify.com/episode/7kloX4CA7VBBLsZS4eeROE) · [Buzzsprout](https://www.buzzsprout.com/2309390/episodes/14604775-the-struggles-when-learning-to-code) |
| 2024 | Your enemies while learning to code (Ep. 1) | Code sets you free | [Spotify](https://open.spotify.com/episode/3zmcEOY5PyZCaA2iY3aQgc) · [Buzzsprout](https://www.buzzsprout.com/2309390/episodes/14461036-your-enemies-while-learning-to-code) |

Show hub: [learn.4geeks.com/podcast](https://learn.4geeks.com/podcast) · [Spotify show](https://open.spotify.com/show/4jOf9ngqajCcVgOEXmtiNW)

**4geeks.com (SaaS learning platform, production):** Product page `/products/4geeks-lms`. Call it **Learning Platform**, never "Learning Management System" or "LMS", in anything we publish (Alejandro, Dec 22 2026); the URL slug and the `fourgeeks_lms` fact key keep the old name so links do not break. Online learning platform (SaaS + live classes) — not a “coding school” on public surfaces. Frame as **4geeks.com**, not “4Geeks Academy,” when talking company/product. Verified scale (Alejandro, Dec 4, 2026): **60,000 learners**; official training platform for the **Bahamas government** (citizens); used by **6 universities**; **2,000** monthly active **enterprise seat** users. Index/detail metric: `60,000 learners` (enterprise MAU / Bahamas / universities in body). Resume split still valid when needed: 60,000+ users ≈ 10,000+ long-form paid + 50,000+ short-form — never tie learner counts to Stripe. Platform ops proof also includes prior −46% maintenance cost / −75% maintenance time (resume skill). Distinct from LearnPack (authoring runtime) and Caxton (agent CMS that runs the marketing site). Backend: [breatheco-de/apiv2](https://github.com/breatheco-de/apiv2), the central core of the distributed platform; architecture source: [APIv2_ENGINEERING.md](https://github.com/breatheco-de/apiv2/blob/main/docs/APIv2_ENGINEERING.md), figures in `facts.yml` under `breathecode_api`.

**Awards:** `/awards` lists seven recognitions; card `url` prefers the live original when it still works, with `archiveUrl` as Wayback fallback. Inventory:

- Forbes AI-Focused — [live](https://www.forbes.com/advisor/education/bootcamps/best-full-stack-developer-bootcamp/#4Geeks_academy_full_stack_developer_with_ai_bootcamp) · [archive](https://web.archive.org/web/20261124193911/https://www.forbes.com/advisor/education/bootcamps/best-full-stack-developer-bootcamp/)
- Fortune Spanish Speakers — [live](https://fortune.com/education/articles/best-software-engineering-bootcamps/#4Geeks-Academy) · [archive](https://web.archive.org/web/20260806195925/https://fortune.com/education/articles/best-software-engineering-bootcamps/)
- South Florida Tech Hub Education Champion — original announcement is a 404; [archive](https://web.archive.org/web/20260827170702/https://techhubsouthflorida.org/tech-hub-announces-the-2nd-annual-golden-palm-gala-award-2024-honorees/) remains primary
- Excellence Best Coding Bootcamp 2022 PDF — [live](https://premiosexcelenciaeducativa.org/wp-content/uploads/2022/03/PALMAR%C3%89S-EXCELENCIA-2022.pdf) · [archive](https://web.archive.org/web/20260827170659/http://premiosexcelenciaeducativa.org/wp-content/uploads/2022/03/PALMAR%C3%89S-EXCELENCIA-2022.pdf)
- Excellence Most Innovative / Career Oriented 2020 PDF — [live](https://premiosexcelenciaeducativa.org/wp-content/uploads/2016/05/PALMARE%CC%81S-EXCELENCIA-2020-1.pdf) · [archive](https://web.archive.org/web/20260519224832/http://premiosexcelenciaeducativa.org/wp-content/uploads/2016/05/PALMARE%CC%81S-EXCELENCIA-2020-1.pdf)
- **Gitpod Community Hero** (May 19, 2022) — self-hosted proof at [`/awards/gitpod-community-hero`](/awards/gitpod-community-hero) with local screenshots + prize photos under `public/awards/gitpod-community-hero/`; announcement [live](https://x.com/ona_hq/status/1527312132689104896) / [archive](https://web.archive.org/web/20220519153703/https://twitter.com/gitpod/status/1527312132689104896); prize-kit [live](https://x.com/alesanchezr/status/1527703259670249473) / [archive](https://web.archive.org/web/20220520173100/https://twitter.com/alesanchezr/status/1527703259670249473). Card `url` is the in-site detail (live + archive tweet links in `resources`).

Not the full institutional awards page.

**Writing:** Homepage `#writing` lists real essays. Hosted mirrors under `/posts/*` carry a `canonical` to the original URL (usually 4geeks.com) so this site does not steal SEO from the source; two older DEV posts are link-only.

**Products:** Homepage `#products` previews the first three pinned products with kind/metric; `/products` is the full index (index under `src/content/products/`, detail under `public/content/products/`). Assets such as the Canis guide live under `public/products/`. Old `/tools` URLs permanently redirect to `/products`.

| Slug | Status |
|------|--------|
| `4geeks-lms` | Active — [4geeks.com](https://4geeks.com) SaaS learning platform · metric **60,000 learners** (body also: 2,000 enterprise MAU · Bahamas government · 6 universities) · homepage pin |
| `learnpack` | Active — [learnpack.co](https://learnpack.co) + [docs](https://docs.learnpack.co/) · product video [noKAD-d_z3c](https://www.youtube.com/watch?v=noKAD-d_z3c&t=91s) · authoring video [dBjKIashs4Y](https://www.youtube.com/watch?v=dBjKIashs4Y) · CLI · metric **111,073 VS Code installs** (npm CLI downloads kept separate: **102,235**) |
| `learnpack` rebuild | First AI version used a layered prompt chain (one prompt per course aspect). Dropped entirely: hard to maintain, impact of changes not measurable. Replaced by agent skills plus an automated eval suite on every skill change, about $1 per package ([learnpack-evals-v2](https://github.com/learnpack/learnpack-evals-v2)). Source: Alejandro, Dec 2026 |
| `learnpack-vscode` | Active — VS Code extension · metric **111,073 installs** (same Marketplace base as LearnPack) |
| `4geeks-student` | Active — VS Code extension for 4geeks.com students; ports the learning experience into the AI coding agent (more models, telemetry) (Alejandro, Dec 5 2026) · live for 4Geeks students · no metric (no inventory Marketplace install count yet) |
| `caxton` | Active — agent-operated CMS · metric **100% of site edits by agents · 5.9× organic clicks in 5 months · PageSpeed 35 → 96** |
| `mcp-server-standards` | Published as design pattern / article |
| `onhundred` | In personal use. A protocol and publication, not a product yet (Alejandro, Dec 5 2026). Draft paper entry at `papers/onhundred`; move it out of products and redirect `/products/onhundred` once the protocol PDF, quick start and consent contracts are in `public/papers/` |
| `canis` | Discontinued (2010–2017). Sole creator; became the main framework at 4Geeks Developer Community, cut development time by half, standardized development techniques (Alejandro, Dec 5 2026); PDF guide at `/products/guia-canis.pdf` |
| `societs` | Failed. Societs.com residential-community platform; Wayra Venezuela cohort (selected Dec 2011; accelerated 2012 in Caracas). Founder role: product + technology. Stack: PHP web, Blackberry app, Python API; team of 6. Screenshots at `/products/societs/`. Failed after installs in several buildings: almost no day-to-day use; HOA/junta GTM was a weak priority channel. No verified building/user metric; omit `metric`. |
| `learnpack-v2` | Under development |
| `restdb` | Failed experiment (Alejandro, Dec 5 2026). metric **0.004 ms lookup vs 51.5 ms over the API in a 2026 rebuild** (from the reconstruction, always labeled as a rebuild). Idea: point it at any REST API, get a SQL database that stays fresh, by recursively following resource URLs and monitoring them for invalidation. Origin: Caxton's API-backed databases poll and cache to avoid rate limits. Killed because it had too many limitations, was too big a build, and the problem was not important enough. Built a beta in Rust and tested it for performance (goal: instant SQL-style queries); it worked only against his own API built for it. Code deleted. Reconstruction and benchmark (Dec 5 2026, not the original code) at [alesanchezr/restdb](https://github.com/alesanchezr/restdb): 4,021 resources at 25 ms per request, 51.5 ms live lookup vs 0.004 ms local, 16 ms local aggregate vs about 7 s over the API, 6.99 s to revalidate everything |
| `dataflow` | Discontinued (2022–2025), repo archived. GitOps ETL engine: pipelines as unit-tested pandas steps in git, Celery task chain, Postgres/CSV/BigQuery adapters, batch + streaming on one Heroku app. Designed and written by Alejandro Sep 2022; Charly Chacón maintained 2023–2025. Archived and replaced internally by Prefect, which sells the same idea (plain Python, engine owns the "negative engineering") (Alejandro, Dec 20 2026). metric **15 production pipelines · 6 pipeline projects · 34 months in production** (source: [engineering.md](https://github.com/breatheco-de/dataflow/blob/main/memory-bank/engineering.md)) |
| `roleplay` | Active, early stage. [roleplay.4geeks.com](https://roleplay.4geeks.com) · repo [breatheco-de/roleplay](https://github.com/breatheco-de/roleplay) · one cohort of 12 learners (Alejandro, Dec 2026) · no metric until a number is in `facts.yml` |

Cite only brief-backed metrics (e.g. LearnPack **111,073** VS Code installs as of 2026-12-06); omit pending usage numbers. Do not sum Open VSX, npm, or `4geeks.4geeks-student` into the LearnPack installs headline.

**Caxton KPIs** (Alejandro, Dec 4, 2026 + case study mid-Sep → Dec 1, 2026; post `how-ai-agents-shipped-990-edits-through-one-mcp-server`): header metric **`100% of site edits by agents · 5.9× organic clicks in 5 months · PageSpeed 35 → 96`** (990 page edits stays in the body). **100%** of production CMS writes go through agents (no human CMS clicking). Case study: **1,891** proposals · **1,425** approvals · **990** page edits live · **468** validation issues resolved (last 60 days) · **63** reopens · Sep 5-day **229** verified fixes / **4.4%** reopen. SEO: PageSpeed **35→96** · organic clicks **5.9×** and impressions **7.9×** (Jul 1–14 vs Nov 19–Dec 2 2026: 1,019 → 6,046 clicks, 195,215 → 1,537,586 impressions; month over month July vs November is 3.15× clicks, the earlier "tripled" figure) · GSC **8.68M** impressions / **39.8K** clicks (Jul 1–Dec 3 2026, export of Dec 5 2026) · Promptwatch AI visibility **4%→15%**. Runs 4geeks.com + learning.mdc.edu.

---

## 8. Success

Visitors recognize the design language immediately; adding content is a file drop; build stays green.

---

## 9. Appearances inventory

Corrected source of truth for talks and community proof (shipped on the site). Do not invent missing years or venues.

### Talks and panels (with video or confirmed stage)

| Year | Title | Venue | Link / note |
|------|-------|-------|-------------|
| 2026 | Build It: Your Way Into the AI Jobs That Pay 62% More | 4Geeks three-night AI intensive · Night 2 livestream · Nov 4 · 60 min | [workshop](https://4geeks.com/en/workshops/your-way-into-the-ai-jobs-that-pay-62-more) · [Luma](https://luma.com/yg5ilybl) · site `/talks/4geeks-ai-jobs-build-it-2026` · recording of Night 2 (Alejandro's talk): https://www.youtube.com/watch?v=OUXOmKoQy3E (Alejandro, Dec 5 2026). The series page now features the Night 3 recording, which is not his talk |
| 2026 | Hablemos de IA: Miedos, Mitos y Realidades | 4Geeks LATAM · Spanish livestream with Marcelo Ricigliano · Oct 18 · 60 min | [workshop](https://learn.4geeks.com/workshops/miedos-mitos-y-realidades-miedos-mitos-y-realidades-latam) · [YouTube](https://www.youtube.com/live/LWuXAhxtVro) · [LinkedIn](https://www.linkedin.com/posts/4geeks-academy-latino_la-ia-est%C3%A1-cambiando-la-forma-en-que-trabajamos-activity-7516638427581300736-sUe5) · site `/talks/hablemos-de-ia-mitos-2026` |
| 2026 | Build an AI Customer Support Agent | 4Geeks livestream workshop · Jul 30 · **63** went (Luma) · 60 min | [Luma](https://luma.com/dv9sa5yp) · [LinkedIn](https://www.linkedin.com/posts/4geeksacademy_see-you-today-at-build-an-ai-customer-activity-7488644659125100544-RH9W) · site `/talks/build-ai-customer-support-agent-2026` · recording https://www.youtube.com/watch?v=yEqQnP9ISBI (4Geeks Academy channel; title matches) |
| 2025 | Vibe Coding with AI Warm-up Party | 4Geeks bilingual livestream · Windsurf FDE guest · 567 attendees | https://www.youtube.com/live/yDjMlrKaiN4 |
| 2025 | AI Unleashed: Build, Design, and Ship in Half an Hour with Vibe Coding | SoFlo DevCon 2025 · Carl DeSantis / NSU Davie · **May 17, 3:40–4:40 PM · Room 3032** (Session 6 / schedule I19) · **1,000+ attendees** (event scale; SherlockTalent / Tech Hub promo copy) | [agenda](https://tickets.joinshowup.io/event/soflo-devcon-2025-celebrating-30-years-of-techno-nbsbv1) · listed on [past speakers](https://soflodevcon.net/) · promo `/talks/soflo-devcon-2025.jpg` · no public recording/slides found |
| 2024 | Skills de un programador para los próximos 10 años | Blindma1den Hack & Code, Spain (Spanish) | https://www.youtube.com/live/_qe-sCiuI14 · deck `/talks/junior-devs-para-el-futuro-blindma1den-2024.pdf` (*El Rol del Desarrollador Junior Para los próximos 15 años*, 32 slides) |
| 2022 | From Junior to Senior (*Pero sin la quemazón*) | SoFloDevCon, Fort Lauderdale · **1,000+ attendees** (Tech Hub post-event: “upwards of 1,000”; pre-event listings also cited 1,600+ registered) | Deck: `/talks/from-junior-to-senior-soflo-devcon-2022.pdf` (42 slides); confirmed by Alejandro |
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
- **4Geeks events:** mostly under your supervision — **277** finished public events (Oct 2020–Nov 2026). Published program floor, set by Alejandro on Dec 4, 2026: **18,530+** registrations and **4,134+** check-ins (at least 50% above the BreatheCode tally). Measured BreatheCode counts for the same catalog: **12,353** registrations, **2,756** marked check-ins (`DONE`) from `GET /v1/events/all?status=FINISHED&all_time=true` plus `GET /v1/events/event/<id>/checkin` (Fake Test Academy excluded). Luma and Eventbrite also held guests, so the platform tally undercounts. Do not publish a doubled total until Luma + Eventbrite are counted. Catalog notes: 112 events have an Eventbrite URL; 113 have `eventbrite_sync_status=ERROR`. Broader academy-era program; distinct from the Tech Meetup series total. Top 10 on `/community/4geeks-community-events` use the same +50% floor, rounded up.
- **Windsurf Miami meetup:** same night as the **Vibe Coding with AI Warm-up Party** (May 13, 2025) — organized as Windsurf community representative with a Windsurf FDE guest. Counts match the talk inventory / 4Geeks program floor for BreatheCode event `#2005`: **567 attendees**, **576+ RSVPs**, **95+ check-ins**; recording https://www.youtube.com/live/yDjMlrKaiN4 (**469** YouTube views measured Dec 4, 2026). Community preview: `567 attendees · 576+ RSVPs`. Not a separate in-person Miami meetup beyond this warm-up.
- **eMerge Miami hackathon:** Alejandro volunteered on every past edition; co-organizing the upcoming one (site year pin 2026). Preview: `volunteer every edition · co-organizing next`. Parent brand is eMerge Americas conference (since 2014; ~20k+ attendees in recent conference editions — not hackathon headcount). Verified hackathon scale scraps: 2016 **125+** coders (Miami Herald); recent AI editions promoted/recapped at **400+** / **500+** builders. No verified cumulative hackathon-participant total across years — do not invent one.
- **YouTube teaching** (`/community/youtube-teaching`): public classroom on 4Geeks Academy channels (English `@4GeeksAcademy_` / `UCitU2n403UUU6MFkrYRWaRQ`, Español `UC1ZyAx5eyV9gTFWpHPs9-GA`, older 4Geeks `UC3HS2aPNR-S2X1GAc9vBxBA`). Measured Dec 4, 2026 from public videos/Shorts/lives + player view counts: **705** engineering tutorials (coding lessons, interactive exercises, concept explainers, project builds, live classes — ads/testimonials/podcasts/humor excluded) totaling **1,155,019** views (English 354 / 613,063; Español 334 / 539,264; 4Geeks 11 / 1,756). Dates span Sep 2008–Nov 2026. Channel headers: English 3K subs / 374 videos; Español 6.18K subs; 4Geeks 883 subs. Homepage/community preview: `705 tutorials · 1,155,019 views`. Detail page still a curated selection until the top-10 pass; older “~55k React / ~25k subs” claim remains unverified — do not reinflate.
- **Starter repos to increase tech adoption** (`/community/templates-boilerplates`): [4GeeksAcademy/Templates-Boilerplates](https://github.com/4GeeksAcademy/Templates-Boilerplates) hub by @alesanchezr + contributors; docs [start.4geeksacademy.com](https://start.4geeksacademy.com). Job: maintained starter repos so juniors skip webpack/Vite/Flask setup and practice real stacks — adoption via fork. Measured Dec 4, 2026: hub **2,107 stars** / **158** forks; **16** templates listed (**14** unique child repos after redirects) totaling **661 stars** / **14,766** forks. Preview stars = hub + children: **2,768 stars** · child **14,766** forks → `16 templates · 2,768 stars · 14,766 forks`. No public lifetime clone/download total — forks are the adoption proxy.
- **Interactive coding tutorials** (`/community/interactive-coding-tutorials`): [4GeeksAcademy/Interactive-Tutorials](https://github.com/4GeeksAcademy/Interactive-Tutorials) hub by @alesanchezr + contributors. Measured Dec 4, 2026: hub **2,141 stars** / **76** forks; **35** GitHub-linked tutorial repos totaling **2,632 stars** / **17,412** forks (README also points at a few external practice sites). Preview stars = hub + children: **4,773 stars** · child **17,412** forks → `35 tutorials · 4,773 stars · 17,412 forks`. Combined hub+child stars across both catalogs: **7,541 stars**; combined child forks **32,178**. Do not invent download counts.

### Corrections and open gaps

- A prior note calling `tmM8fdjAeYA` a Chile Node.js community talk was **wrong** — YouTube metadata is Nuwe, June 2021.
- `f7-2P_9rQK4` is a Tech Hub Lunch & Learn Python workshop with Alejandro instructing, **not** a SoFloDevCon organizers reel.
- SoFloDevCon confirmed years on record: **2022** (From Junior to Senior + deck; **1,000+ attendees** post-event) and **2025** (AI Unleashed / vibe coding; **1,000+ attendees** event-scale copy). Resume “annual speaker” may be fairer now but still needs any other years before claiming every year on the site. Site preview uses conference headcount, not room-session headcount.
- Still missing: Chile’s largest Node.js community name and talk year (no verified link yet); other SoFloDevCon years beyond 2022/2025 if any.
