---
title: Trust-less Knowledge Verification
subtitle: A working draft for proving knowledge without a trusted third party
authors:
  - name: Alejandro Sánchez
    corresponding: true
status: preprint
venue: alesanchezr.com · working draft
abstract: |
  Verifying knowledge has come to rely almost exclusively on educational institutions serving as trusted third parties to issue diplomas or certifications. The system works to a certain degree, but it still suffers from the inherent weaknesses of centralized, trust-based models. Tests don't always measure real mastery, since they can be passed by guessing, memorization, or copying during the exam. The cost of a diploma rises with the credibility of the issuing institution, so the system can't scale without sacrificing trust. It is possible to obtain a diploma without mastering the skills or knowledge, and a certain percentage of fraud is considered unavoidable. The cost of mediation makes some kinds of knowledge too expensive to verify at all. Credibility belongs to the institution instead of the diploma, opening the door to post-verification credibility reversal. And diploma-based validation is binary, making it hard to tell people with good knowledge apart from people with superb knowledge.

  What is needed is a trust-less knowledge verification system based on cryptographic proof instead of trust. It should allow any expert to get verified without a trusted third party, and use economic incentives, bonding curves, and statistical models to drive a reliable curation market for knowledge grading.

  In this paper, we propose a system where knowledge is proven by solving challenges stored as smart contracts. Each knowledge area is governed by its own DAO that curates and grades the challenges, and every successful attempt mints a knowledge token that anyone can verify on-chain, with no institution in the middle.
keywords:
  - knowledge verification
  - credentials
  - DAO
  - smart contracts
  - tokenomics
  - assessment
plainWords: "A proposal to prove what you know by solving on-chain challenges curated by expert communities, instead of trusting a diploma from an institution."
resources:
  - kind: pdf
    label: Read the paper
    meta: PDF · 5 pages · working draft
    url: /papers/trustless-knowledge-verification.pdf
  - kind: web
    label: System overview
    meta: video · diagram walkthrough
    url: /papers/trustless-knowledge-verification.mp4
highlights:
  - name: Knowledge tokens
    body: Any real-life knowledge, from Logical Thinking to Python Programming, gets its own token, created through a public Knowledge Factory registry.
  - name: Knowledge DAO
    body: Each knowledge area is governed by a DAO that curates challenges by vote, assigns difficulty points, and mints its token.
  - name: Challenges as smart contracts
    body: Each challenge is a contract with its metadata, a time window, and counts of attempts and successes that set its difficulty.
  - name: Fraud resistance
    body: Very low challenge repetition and a timed answer window make it hard to know or look up answers in advance.
citation: |
  Sánchez, A. (2021). Trust-less Knowledge Verification: A working draft for proving knowledge without a trusted third party. https://alesanchezr.com/papers/trustless-knowledge-verification
bibtex: |
  @misc{sanchez2021trustless,
    author = {Sánchez, Alejandro},
    title = {Trust-less Knowledge Verification: A working draft for proving knowledge without a trusted third party},
    year = {2021},
    howpublished = {alesanchezr.com},
    note = {Working draft},
    url = {https://alesanchezr.com/papers/trustless-knowledge-verification}
  }
back:
  label: papers
  url: "/papers"
next:
  title: Mastering Technical Knowledge
  url: "/papers/mastering-technical-knowledge"
---
