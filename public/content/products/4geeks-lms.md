---
title: 4geeks.com Learning Platform
kind: learning platform
metric: 60,000 learners · 2,000 enterprise MAU
tagline: The platform behind our programs and live classes, used by universities, companies and a government
since: 2016
why: Institutions and enterprises need a real learning system, not a brochure site with video embeds.
stack: "Python · Django · Postgres · Redis · Celery · RabbitMQ · Channels · Soketi · BigQuery · Heroku"
videos:
  - title: Introduction to 4Geeks.com
    url: https://www.youtube.com/watch?v=dcPPugbnbog
back:
  label: products
  url: "/products"
links:
  - kind: web
    label: 4geeks.com
    meta: live platform
    url: https://4geeks.com
  - kind: video
    label: Introduction to 4Geeks.com
    meta: platform walkthrough
    url: https://www.youtube.com/watch?v=dcPPugbnbog
  - kind: github
    label: API v2 source code
    meta: breatheco-de/apiv2
    url: https://github.com/breatheco-de/apiv2
  - kind: docs
    label: API v2 engineering architecture
    meta: problems, designs and trade-offs
    url: https://github.com/breatheco-de/apiv2/blob/main/docs/APIv2_ENGINEERING.md
  - kind: web
    label: About 4Geeks
    meta: residency + platform
    url: /4geeks
  - kind: product
    label: LearnPack
    meta: interactive authoring runtime
    url: /products/learnpack
  - kind: product
    label: Caxton
    meta: agent CMS for the marketing site
    url: /products/caxton
next:
  title: "LearnPack: interactive courses built with AI"
  url: "/products/learnpack"
leadership: "Former CPTO; owned product and technology for the learning platform"
---

[4geeks.com](https://4geeks.com) is a **SaaS learning platform** in production: curriculum delivery, live classes, and the daily workspace for learners, universities, governments and enterprise teams. The [platform walkthrough](https://www.youtube.com/watch?v=dcPPugbnbog) shows the learner room: live classes, mentorship booking, cohort progress, lessons, practices, projects, and quizzes.

**Who it is for.** Self-paced and cohort learners, university partners, government training programs, and companies buying seats for internal talent.

**Impact.** **60,000 learners** on the platform. **2,000** monthly active **enterprise seat** users. Used by **6 universities**. Official training platform for the **Bahamas government** (citizens).

**Architecture.** The platform is distributed, and [API v2](https://github.com/breatheco-de/apiv2) is its central core. Cohorts, assignments, mentorships, events, payments and certificates all live there. When something changes, the core tells everyone who needs to know.

```mermaid
flowchart LR
    clients["Web, VS Code and<br/>partner apps"] --> api["API v2<br/>Django, async"]
    api --> pg[("Postgres")]
    api --> signals["Django signals"]
    signals --> queue["RabbitMQ and<br/>Celery workers"]
    queue -- REST hooks --> auto["n8n, Zapier,<br/>any app"]
    api -- Soketi --> live["Live surveys<br/>in the browser"]
    queue -- batches --> bq[("BigQuery")]
    redis[("Redis<br/>cache and locks")] --- api
    redis --- queue
```

- **Any app can subscribe:** n8n, Zapier or your own service can subscribe to 26 events, such as a new cohort member, a reviewed assignment or a new subscription. Each academy only gets its own events. An endpoint that answers "gone" is unsubscribed automatically.
- **Apps inside the core stay separate:** they react to each other through Django signals, and the slow work goes to Celery on RabbitMQ.
- **Two real-time channels:** Django Channels carries notifications. Soketi, an open-source server that speaks the Pusher protocol, carries in-product surveys.

**Technical achievements.**

- **A cache that knows the data model:** it reads the relations between models, so saving one record clears the cached responses that depend on it.
- **Locks around money:** checkouts, renewals and automatic recharges take a Redis lock first, so two processes cannot charge for the same thing at once.
- **Activity tracking without flooding the warehouse:** each worker buffers compressed events in Redis, and background jobs send them to BigQuery in batches.
- **It checks itself:** 14 supervisors look for drift, such as a paid order that was never delivered or a mentorship without its survey. Several of them queue the fix on their own.
- **Workers chosen by benchmark:** we load-tested Gevent, Uvicorn and Hypercorn and [published the results](https://github.com/breatheco-de/apiv2/blob/main/docs/infrastructure/studies/django-workers.md).
- **Parts that became libraries:** [capy-core](https://breatheco-de.github.io/capy-core/), [celery-task-manager](https://breatheco-de.github.io/celery-task-manager-django-plugin/) and [linked-services](https://breatheco-de.github.io/linked-services-django-plugin/) started here and are now separate packages.
- **More than 6,000 tests** in the repository.

**The trade-offs.** Side effects are eventually consistent, so a request can finish before its emails and hooks do. There are two real-time systems to operate. The cache sometimes clears more than it needs to. The [engineering doc](https://github.com/breatheco-de/apiv2/blob/main/docs/APIv2_ENGINEERING.md) lists the trade-off behind each decision.

**Who built it.** I made the first commit in June 2020 and have more than 3,400 in the repo today. It is a team effort: Jeferson De Freitas built most of the caching, locking and background-task layer.

**How it sits next to other products.** [LearnPack](/products/learnpack) is the interactive authoring and practice runtime that feeds packages into the platform. [Caxton](/products/caxton) is the agent-operated CMS that runs the public marketing site. More on the residency: [/4geeks](/4geeks).
