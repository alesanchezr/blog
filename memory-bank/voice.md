# Voice

How content on this site should sound. Agents read this first for tone; Vale enforces the mechanical subset in CI. Alejandro’s edits in review become before/after pairs below.

## Reference pieces

Start set (add 2–5 more when Alejandro picks them):

| Piece | Path | Why it counts |
|-------|------|----------------|
| R.I.P. Ruby on Rails | `public/content/posts/rip-ruby-on-rails.md` | Direct, opinionated, short paragraphs, evidence then punchline |
| Mastering Technical Knowledge | `public/content/papers/mastering-technical-knowledge.md` (full essay on 4geeks.com) | Curriculum rigor; abstract names four metrics, then the framework essay shows formulas and classroom consequence |
| 4Geeks open-sources its content | `public/content/posts/4geeks-open-sources-all-its-content.md` | Operator announcement: promise, catalog, why, cost of the real product |
| Candidate | `public/content/posts/agent-guardrails-are-architecture-not-prompts.md` | Recent thesis voice — “a rule only in prose is a wish” |
| What Broke When 18 Agents Ran Our Website | `public/content/posts/what-broke-when-18-agents-ran-our-website.md` | Visual craft for long posts: `<mark>`, `[!lesson]` / `[!note]` callouts, lists, tables, figures |

Older essays can break today’s Vale rules (e.g. academic “leverages”). New and edited copy must follow this guide.

## How it sounds

- **Operator who has done the work.** First person when it is his claim; “we” when it is the company shipping.
- **Concrete before abstract.** Number, product, or classroom moment before the framework name.
- **Short openings.** First sentence states the stake or the claim. No throat-clearing (“In today’s rapidly evolving…”).
- **Sentence length.** Prefer under ~30 words. Stack short sentences when arguing. One longer sentence is fine when listing proof.
- **Punctuation.** No em-dashes (`—`). Use a period, comma, colon, or parentheses.
- **Humor is dry, rare, and aimed at the idea** (Rails is “so 2007”), never at the reader.
- **Punchlines and lessons are visible.** Prefer a short `<mark>…</mark>` or a `> [!lesson]` callout over burying the takeaway in a longer paragraph. Syntax and when to use each device: [content.md](content.md) § Writing → Visual rhythm.

## Words

### Prefer

| Instead of | Use |
|------------|-----|
| leverage / utilize | use, run, ship, apply |
| delve into | look at, open, measure |
| seamless / robust / cutting-edge | say what broke or what shipped |
| passionate about | drop it; show the work |
| empower / unlock / elevate | name the user outcome |
| landscape / ecosystem (filler) | the specific market, room, or stack |
| 4Geeks Academy (company/product) | **4geeks.com** on public product surfaces |

### Never (Vale errors)

`delve`, `seamless`, `passionate`, `utilize`, `cutting-edge`, `game-changer`, `unlock`, `empower`, `synergy`, `holistic` (except when quoting the mastering framework’s own abstract historically — do not add new uses).

`leverage` / `leverages`: avoid in new copy (warning in Vale).

## Openings (patterns from the references)

1. **Bio stake:** “I’ve been a developer since I was 13 years old.”
2. **Institutional stake:** “We are a programming school founded by programmers…”
3. **Problem stake:** “Today’s traditional teaching methods… neglect… hands-on… experience.”

Avoid: “In this blog post I will…”, “It is no secret that…”, “AI is transforming…”

## Per-identity terminology

Use the same industry terms recruiters expect. Do not invent parallel jargon.

| Identity | Prefer | Avoid on that surface |
|----------|--------|------------------------|
| **Engineer** | architecture, production, source, install path, API, runtime, validators | meetup headcount as the brag |
| **DevRel / community** | attendees, RSVPs, check-ins, chapters, host, teaching library | “thought leadership” |
| **Product** | why, who it’s for, tradeoff, lifecycle (active / under development / personal use / discontinued / failed), metric | stage invitations as the product proof |
| **Curriculum** | practice loop, feedback latency, retention, mastery, syllabus, prep kit | install counts as the learning claim |

Same fact, different job: LearnPack on a product page is problem → why → install. On a talk page it is the live idea. On a paper it is the learning claim.

## Before / after (edit loop)

When Alejandro rewrites a sentence in review, append the pair here.

```
# YYYY-MM-DD · PR #N · slug
Before: …
After: …
```

*(none yet — fill from the first content PR edits)*

## Blind test

Phase 3 calibration: 10 paragraphs Alejandro wrote mixed with 10 an agent wrote. The guide works when neither Alejandro nor the voice judge can reliably tell them apart. Run once after Vale is green; record the date and outcome under this heading.
