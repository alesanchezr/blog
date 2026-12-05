---
title: 4Geeks Student
kind: vscode
tagline: Your 4Geeks account and AI models inside VS Code
since: 2026
license: free
why: Students should get coding AI without hand-editing secrets or Copilot config files.
stack: "VS Code extension"
install: Install "4Geeks Student" from the VS Code Marketplace
back:
  label: products
  url: "/products"
links:
  - kind: web
    label: 4Geeks Academy
    url: https://4geeksacademy.com
next:
  title: "4geeks.com Learning Management System"
  url: "/products/4geeks-lms"
leadership: "Built the extension that brings the 4geeks.com learning experience into the AI coding agent"
---

4Geeks Student connects a learner’s 4Geeks (BreatheCode) account to VS Code. It signs in through the browser, stores the personal LLM proxy key in the system keychain (never as plain text), and registers 4Geeks models (for example DeepSeek) inside GitHub Copilot.

It ports the 4geeks.com learning experience into the AI coding agent the student already uses. That gives students more models than the default, keeps every environment uniform, and collects telemetry on how they learn with AI.

Commands: `4geeks.login`, `4geeks.addModels`, and `4geeks.logout`. On activation it decides whether to prompt for login or only add models.

**Who it is for.** 4geeks.com LMS students who need coding AI without configuring keys by hand — especially across Codespaces where secrets change often.

**Impact.** Published under the 4Geeks Academy Marketplace publisher. Usage numbers are not public yet.
