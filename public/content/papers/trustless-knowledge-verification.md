---
title: Trust-less Knowledge Verification
subtitle: Proving what you know with AI-graded assessments, community-governed rubrics, and on-chain settlement
authors:
  - name: Alejandro Sánchez
    corresponding: true
status: preprint
version: 2
date: 2026-12-18
changes: Rewritten around AI graders, live roleplay assessments, KYC-bound identity, on-chain settlement, and cross-DAO audits.
revisions:
  - version: 1
    date: "2021"
    summary: Original working draft. Knowledge tokens minted by DAOs through on-chain quiz challenges.
venue: alesanchezr.com
abstract: |
  Verifying knowledge relies almost exclusively on educational institutions acting as trusted third parties that issue diplomas and certifications. The system works to a certain degree, but it suffers from the weaknesses of every centralized, trust-based model: tests can be passed by guessing, memorizing, or copying; credibility gets more expensive the more you need it; fraud is accepted as a cost of doing business; and the result is binary, a diploma you either have or don't.

  AI made this worse. Any static test can now be answered by a model in seconds, and a diploma says less every year about what its holder can actually do. Previous attempts to decentralize credentials moved the diploma onto a blockchain, but they kept the same assessment underneath. A tamper-proof record of a weak test is still a weak test.

  What's needed is a verification system where credibility lives in the evidence, not in the institution that issued it. It should grade on a scale instead of pass or fail, cost little enough to verify any kind of knowledge, and hold up against people who use AI to fake their answers.

  In this paper, we propose a system built on four pieces. Knowledge DAOs, communities of verified experts, govern the rubrics and evals that define mastery in their field. AI graders, run by independent staked operators, score every attempt against those rubrics and must pass the DAO's evals to keep grading. Live roleplay assessments, where an AI plays a counterpart in a real-time scenario, verify the highest levels, where faking is hardest. A smart contract settles every result and mints a non-transferable knowledge token, bound to a verified person, that anyone can check without trusting the grader or a school.
keywords:
  - knowledge verification
  - credentials
  - AI grading
  - rubrics
  - roleplay assessment
  - DAO
  - smart contracts
plainWords: "A design for proving what you know: experts write the rubrics, AI grades every attempt, a live roleplay proves the person, and a smart contract records the result."
resources:
  - kind: pdf
    label: Read the paper
    meta: PDF · 9 pages · version 2
    url: /papers/trustless-knowledge-verification.pdf
highlights:
  - name: Rubrics and evals, governed by experts
    body: Each knowledge area has a DAO whose members define mastery as rubrics and keep a golden set of expert-graded submissions that every AI grader must match.
  - name: Three assessment tiers
    body: Challenges generated per attempt, projects with process evidence, and live roleplay calls for the top levels, where faking is hardest.
  - name: Independent AI graders
    body: Staked operators running different models score each rubric criterion, commit their scores before revealing them, and lose stake when hidden evals catch them.
  - name: On-chain settlement
    body: The model judges off-chain and a smart contract decides, checking stake, consensus and thresholds before it mints a non-transferable token.
  - name: Cross-DAO audits
    body: Graders from other DAOs regrade a random sample of each DAO's attempts, and repeated mismatch suspends its minting.
citation: |
  Sánchez, A. (2026). Trust-less Knowledge Verification: Proving what you know with AI-graded assessments, community-governed rubrics, and on-chain settlement (Version 2). https://alesanchezr.com/papers/trustless-knowledge-verification
bibtex: |
  @misc{sanchez2026trustless,
    author = {Sánchez, Alejandro},
    title = {Trust-less Knowledge Verification: Proving what you know with AI-graded assessments, community-governed rubrics, and on-chain settlement},
    year = {2026},
    howpublished = {alesanchezr.com},
    note = {Version 2. Version 1: 2021 working draft},
    url = {https://alesanchezr.com/papers/trustless-knowledge-verification}
  }
back:
  label: papers
  url: "/papers"
next:
  title: Mastering Technical Knowledge
  url: "/papers/mastering-technical-knowledge"
---
