---
title: LearnPack
metric: 111,073 VS Code installs
kind: cli
tagline: Turn any topic into interactive learning packages with AI — lessons, quizzes, tutor, export
license: open source
downloads: 111,073 VS Code installs
why: Training should ship from an idea or document in minutes, not months of authoring.
stack: "Node CLI on npm · AWS · Postgres · Redis"
install: npm install -g @learnpack/learnpack
videos:
  - title: What LearnPack is
    url: https://www.youtube.com/watch?v=noKAD-d_z3c&t=91s
  - title: How to create courses with LearnPack
    url: https://www.youtube.com/watch?v=dBjKIashs4Y
back:
  label: products
  url: "/products"
links:
  - kind: web
    label: learnpack.co
    meta: live product
    url: https://learnpack.co
  - kind: docs
    label: Documentation
    meta: docs.learnpack.co
    url: https://docs.learnpack.co/
  - kind: video
    label: What is LearnPack
    meta: product walkthrough
    url: https://www.youtube.com/watch?v=noKAD-d_z3c&t=91s
  - kind: video
    label: Create courses with LearnPack
    meta: authoring walkthrough
    url: https://www.youtube.com/watch?v=dBjKIashs4Y
  - kind: github
    label: Source code
    meta: learnpack/learnpack
    url: https://github.com/learnpack/learnpack
  - kind: github
    label: LearnPack Evals
    meta: eval suite behind the rebuild
    url: https://github.com/learnpack/learnpack-evals-v2
  - kind: vs code
    label: LearnPack for VS Code
    meta: included in the 111,073 installs
    url: /products/learnpack-vscode
next:
  title: "LearnPack for VS Code"
  url: "/products/learnpack-vscode"
leadership: "CEO and CTO; owns product and curriculum delivery for the LearnPack learning platform"
---

LearnPack turns a topic, brief, or document into an interactive learning package — lessons, quizzes, challenges, and an AI tutor — that you can refine in chat and export (including SCORM) into the LMS or editor you already use.

It started as an open-source runtime for interactive, auto-graded exercises (a repo with `learn.json`, step folders, instant tests) and still runs in the browser, VS Code, Gitpod, and Codespaces. Coding tutorials are one strong use case, not the ceiling: the same engine serves corporate training, multilingual courses, and any subject you can describe.

**Why it was rebuilt from scratch.** The first AI version generated courses with a layered chain of prompts, one per aspect of a course: the syllabus, where the evaluations go, each step page. The prompts were hard to maintain, and there was no way to measure what a change did to the courses. I dropped that architecture entirely. Generation now runs on agent skills, and an automated eval suite runs on every skill change, at about $1 per package. The evals are open source: [learnpack-evals-v2](https://github.com/learnpack/learnpack-evals-v2).

Today the product lives at [learnpack.co](https://learnpack.co) with docs at [docs.learnpack.co](https://docs.learnpack.co/): generate a course from a short brief, then chat with Rigobot to add examples, exercises, translations, or last-mile edits before publishing. Rigobot also mentors learners in context without handing over the answer. Two short walkthroughs cover [what LearnPack is](https://www.youtube.com/watch?v=noKAD-d_z3c&t=91s) and [how to create courses](https://www.youtube.com/watch?v=dBjKIashs4Y).

**Who it is for.** Teams and teachers who need interactive training without a months-long authoring cycle. Learners who want practice and a tutor, not a video dump. Companies that already use it behind 4Geeks training (and the upcoming LearnPack v2).

**Impact.** As of December 2026: 111,073 VS Code Marketplace installs for learn-pack.learnpack-vscode, 102,235 npm downloads of the `@learnpack/learnpack` CLI (kept separate from installs), 4,000+ students across 6 countries, and 1,000+ open-source tutorials, plus the broader learnpack.co course-generation platform.
