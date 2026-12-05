---
title: Canis and Slim Canis
kind: framework
tagline: A PHP MVC framework from 2010 — historical, discontinued
since: 2010
license: discontinued
why: Proof that building infrastructure for other developers started long before LearnPack.
stack: "PHP · Doctrine 2"
back:
  label: products
  url: "/products"
links:
  - kind: download
    label: Canis complete guide (PDF)
    meta: Spanish · 14 pages
    url: /products/guia-canis.pdf
  - kind: github
    label: Canis
    meta: deprecated
    url: https://github.com/alesanchezr/canis
  - kind: github
    label: Slim Canis
    meta: lightweight REST variant
    url: https://github.com/alesanchezr/slimcanis
next:
  title: "LearnPack v2"
  url: "/products/learnpack-v2"
leadership: "Sole creator; built it to speed up development at 4Geeks Developer Community"
---

Canis was my first major shared contribution: a PHP MVC framework for rapid development, built in 2010 before Laravel and Symfony dominated the ecosystem. It used Doctrine 2 as the ORM and a `Bindings.xml` file as the main controller. [Slim Canis](https://github.com/alesanchezr/slimcanis) was the lighter variant for RESTful APIs.

**Who it was for.** PHP developers who needed a full structure — ORM, routes, controllers — when many projects still shipped without a framework.

**Status.** Not recommended today. The README points people to WordPress for sites, Slim PHP for APIs, and Laravel for custom MVC. Last push July 2017; marked deprecated and discontinued. Hard to maintain alone while other frameworks grew fast.

**Impact.** I built it alone to speed up development at 4Geeks Developer Community. It became the company's main framework, cut our development time by half, and standardized how the teams built software at a time when PHP had almost no shared conventions. Download the original Spanish guide below for project structure, install, and configuration notes from that era.
