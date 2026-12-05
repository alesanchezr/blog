---
title: Roleplay
kind: voice
tagline: Practice a hard conversation with an AI counterpart, by chat or voice, and get scored against a rubric
since: 2026
why: Projects and auto-graded challenges can be gamed. A live conversation shows what a learner can do.
stack: "TypeScript · React · Next.js · Vercel · Deepgram · ElevenLabs"
videos:
  - title: Roleplay demo
    url: https://www.veed.io/embed/0d58cec6-8cce-45a4-aee1-a7a5d61d55ac
back:
  label: products
  url: "/products"
links:
  - kind: web
    label: roleplay.4geeks.com
    meta: live player
    url: https://roleplay.4geeks.com
  - kind: video
    label: Roleplay demo
    meta: video walkthrough
    url: https://www.veed.io/view/0d58cec6-8cce-45a4-aee1-a7a5d61d55ac
  - kind: github
    label: Source code
    meta: breatheco-de/roleplay
    url: https://github.com/breatheco-de/roleplay
  - kind: web
    label: LearnPack
    meta: host for the embedded player
    url: /products/learnpack
next:
  title: "restdb"
  url: "/products/restdb"
leadership: "Designed and built the practice and assessment engine"
---

Roleplay is a practice and assessment engine. A learner rehearses a sales discovery call or a behavioral interview against an AI counterpart, by chat or by voice, and gets rubric-based feedback backed by quotes from the transcript.

It is an embeddable player for LearnPack and LMS hosts. Each exercise is a package: scenario, counterpart, rubric, and checkpoints. Methodology templates (SPIN, MEDDIC, STAR) are authoring presets, and the player never branches on methodology.

Voice runs on browser-captured audio plus HTTP speech APIs (Deepgram or ElevenLabs), not a WebRTC room. The exercise is 1:1 and turn-based, so a room was not worth its cost. Speech vendors sit behind ports and can be swapped.

**Who it is for.** Learners who need to practice a conversation before it counts, and instructors who need evidence of what a learner can do beyond a delivered project.

**Impact.** Live in early stages with one cohort of 12 learners. No outcome data yet.
