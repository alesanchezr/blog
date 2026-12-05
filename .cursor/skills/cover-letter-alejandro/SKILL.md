# Alejandro Sánchez: cover letter

Hiring teams now read many letters written with the same AI. The goal is a letter only Alejandro could have written. Facts and numbers come from the `alejandro-resume` skill's verified list; never invent achievements.

## Workflow

1. **Research the company** (5 to 10 minutes of searching): product, users, recent numbers (customers, growth, funding), the hiring manager's name and background. Find one specific detail you can use.
2. **Find the one argument.** Pick the single strongest link between his proof and their problem. Example (Medley): teacher-led programs kept 92% of learners, a no-teacher program 65%, self-paced about 15%, so AI should support teachers, not replace them, which was Medley's thesis.
3. **Collect the three human ingredients.** If you don't have them, ask him in one short message (rough answers in Spanish are fine):
   - **One real story** he lived (e.g. rebuilding a syllabus for 4geeks.com's first autistic learner, teaching the opening weeks, then hiring and supervising the instructor, NBC 6, 2019).
   - **One opinion he actually holds**, ideally debatable (e.g. "I stopped reading code line by line; I review evals and diffs at the PR level, and quality went up").
   - **One specific observation about their product** that proves a person looked at it.
4. **Draft, then polish to native English** while keeping his phrasing where it sounds like him.
5. **Self-review** against the checklist below before sending.
6. **Build the PDF**, verify one page, send. Suggest he rewrite the first sentence himself.

## Structure (not a template; vary it)

- **Greeting:** "Dear {first name}," when the hiring manager or CEO is known; otherwise "Dear {Company} hiring team,".
- **Opening:** the link between him and their users or mission. Never "I am applying for the X role" and never a paraphrase of their job post.
- **Center:** the one argument, backed by his numbers.
- **Story:** one short lived moment, first person.
- **Homework:** one sentence showing he studied them (their numbers, product approach, a thing he'd change).
- **Gaps:** address honestly, but lead with the proof, then the gap. Never open a paragraph with a weakness. Offer to lean on their experts where he's thin.
- **Why this role:** say it in owner terms ("I think like an owner and want to work close to leadership"), not "I want equity". Equity is for negotiation.
- **Close:** one short line looking forward. Optionally 2 or 3 proof links (LearnPack lesson, Caxton repo, LearnPack Evals, Roleplay repo) and "Based in Miami" plus relocation openness if relevant.

## Rules

- **About 300 to 350 words, one page.** A busy reader wants to finish it in a minute.
- One idea per paragraph.
- Formal, confident, not boastful. No casual lines.
- No em-dashes. Second-person or first-person active voice, results first.
- Only verified numbers. Use the same figures as the resume for that role.
- Avoid AI tells: polished-but-empty lines ("That is the work I have been doing", "I care about the people on the other side of the screen"), the hook-proof-proof-proof-thanks rhythm, restating their job post, generic enthusiasm.
- English as a second language: mention discreetly, and only where it connects to their users (e.g. a product for second-language learners).
- Name Subway or Banco de Crédito del Perú only in materials sent to employers, never in public posts.

## Self-review checklist

If he asks "is it amazing?", give an honest score out of 10 and numbered fixes. Check:
1. Does the first line earn attention, or waste it?
2. Is the central story the right one **for this reader** (a former principal won't feel a technical story)?
3. Is there visible homework on the company?
4. Does any paragraph open with a weakness?
5. Is it over 350 words, or does a paragraph carry more than one idea?
6. Could any sentence appear in someone else's letter? Cut or replace it.

## Build

Python + ReportLab, Liberation Sans, US letter. Name 18 pt bold, contact line 9.5 pt (Miami, FL | aalejo@gmail.com | github.com/alesanchezr), thin rule, body 10.5 pt with 14.2 pt leading and 8 pt space between paragraphs. No document title or byline. File name: `Alejandro_Sanchez_Cover_Letter_<Company>_<Role>.pdf`.

Verify one page with `pypdf`, render with `pdftoppm -r 70 -png` and look at it, then send with SendUserFile. If the application form has no cover letter field, offer a 3-line version for a referral note or LinkedIn message.