---
title: "How to Use Claude: A Practical Guide for Work"
author: Alejandro Sánchez
date: "September 30, 2026"
minutes: 16
deck: "Short answer: To use Claude, Anthropic's AI assistant, open it at claude.ai or in the desktop or mobile app, pick a model and give it a real task with a full brief: goal, background, source material and desired format."
canonical: "https://4geeks.com/en/blog/ai-tools/how-to-use-claude"
back:
  label: writing
  url: "/writing"
---
*By [Alejandro Sánchez](/me)*

**Short answer:** To use Claude, Anthropic's AI assistant, open it at claude.ai or in the desktop or mobile app, pick a model and give it a real task with a full brief: goal, background, source material and desired format. It works best when you attach the actual files, say who the output is for and ask for revisions.

To use Claude, open it at [claude.ai](https://claude.ai) or in the desktop or mobile app, pick a model, and give it a real task from your week with the briefing you would give a new colleague: the goal, the background, the source material and the format you want back. Claude is Anthropic's AI assistant, and at work it performs best when you attach the actual files, say who the output is for, and ask for revisions instead of starting over.

![Professional at a desk using an AI assistant on a laptop to organize reports and work tasks](https://storage.googleapis.com/4geeks-academy-website/site_4geeks-com/media/blog-how-to-use-claude.jpg)

This guide on how to use Claude covers the apps, plans and models, the features that matter at work, ten tasks with prompts to copy, and free ways to learn more.

## Where to use Claude: web, desktop and mobile

You can use Claude in any browser at claude.ai, in a desktop app, or on your phone. Anthropic's [download page](https://claude.com/download) lists desktop apps for macOS, Windows and ChromeOS, a Linux beta for Ubuntu and Debian, and mobile apps for iOS and Android. According to the [Claude Help Center](https://support.claude.com/en/articles/8114491-get-started-with-claude), you must be at least 18 and in a supported location to sign up.

Install the desktop app if you work with local files: it lets you give Claude access to a folder so it can read, organize and create files there. Anthropic is also merging chat and Claude Cowork into one conversation, starting with Pro and Max plans, per this [Help Center article](https://support.claude.com/en/articles/16761823-claude-cowork-and-chat-are-one-claude); if you still see separate "Chat" and "Cowork" options, you have the previous layout.

## Claude plans: what is free and what you pay for

The prices below come from Anthropic's official [pricing page](https://claude.com/pricing) as of September 2026, and they exclude tax.

| Plan | Price | Best for | What it adds |
|---|---|---|---|
| Free | $0 | Trying Claude on real tasks | Chat on web, desktop and mobile, web search, file creation, memory, connectors, artifacts, up to 5 projects |
| Pro | $20/month, or $17/month billed annually | Individual professionals | More usage, Opus models, Research, Claude Code, Claude in Chrome and Microsoft 365, Claude Design, Slides and Docs |
| Max | From $100/month | People who work in Claude all day | 5x or 20x the usage of Pro, higher output limits, priority access at busy times |
| Team | $25 per seat/month, or $20 billed annually (standard seat) | Teams of 2 to 150 people | Shared projects, central billing, single sign-on, admin controls, no model training on your content by default |
| Enterprise | $20 per seat/month billed annually, plus usage at API rates | Large organizations | Role-based access, audit logs, custom data retention, HIPAA-ready option |

A sensible path: start on Free with one real task, and upgrade when you hit usage limits or need Opus, Research or the Chrome and Microsoft 365 extensions.

## Which Claude model should you choose?

Anthropic's [models overview](https://platform.claude.com/docs/en/about-claude/models/overview) lists four current models (checked November 11, 2026):

- **Claude Fable 5.2:** for demanding reasoning and long horizon agentic work. Anthropic released it on November 9, 2026, and still suggests starting with Opus 5.5 for most tasks ([launch post](https://www.anthropic.com/claude-fable-and-mythos-5-2)).
- **Claude Opus 5.5:** for long-running agentic coding and knowledge work; the docs suggest starting here when unsure.
- **Claude Sonnet 5.5:** the best combination of speed and intelligence.
- **Claude Haiku 5.5:** the fastest current model, good for quick, simple requests. Launched on October 7, 2026, it is the first Haiku with an adjustable effort setting, so you can trade speed for a bit more care ([Anthropic](https://www.anthropic.com/claude-haiku-5-5)).

A fifth model, Claude Mythos 5.2, is the same underlying model as Fable 5.2 but is limited to vetted organizations in Anthropic's cybersecurity and life sciences verification programs, according to [its official page](https://www.anthropic.com/claude/mythos), so it won't appear in your model picker.

Click the model name below the message box (at the top of the screen on mobile) to switch. Your plan decides the menu: Free includes Sonnet and Haiku, while Opus needs a paid plan ([pricing](https://claude.com/pricing)). Haiku 5.5 can be selected on Claude.ai on every plan, from Free to Enterprise ([Haiku page](https://www.anthropic.com/claude/haiku)). Fable 5.2 runs on pay-as-you-go usage credits on Pro, and Max plans can spend up to 50% of their weekly limits on it, per the [Help Center](https://support.claude.com/en/articles/15424964-claude-fable-models-on-your-plan). The picker also still lists Fable 5.1 and Fable 5, which follow the same plan rules, and none of them is on the Free plan. For a limited time after the launch, eligible paid plans get extra Fable usage; the details are on Anthropic's [launch offers page](https://support.claude.com/en/articles/17506494).

A practical default: Sonnet for everyday drafting and analysis, Opus for long, multi-step work across several documents. Our guide to [Claude Sonnet 5.5 for everyday work](https://4geeks.com/en/blog/ai-tools/claude-sonnet-5-5-everyday-work) shows how to set it up for daily tasks.

## The Claude features that matter at work

### File uploads

Upload the source instead of pasting fragments. Claude reads PDF, Word, CSV, Excel, JSON, plain text and image files, and one chat accepts up to 20 files of up to 500 MB each, according to the [upload guide](https://support.claude.com/en/articles/8241126-upload-files-to-claude). The [same guide](https://support.claude.com/en/articles/8241126-upload-files-to-claude) notes that Claude reads charts inside PDFs of 100 pages or fewer, while longer PDFs, up to 1,000 pages, are processed as text only.

### Projects

A project is a workspace with its own chats, a knowledge base of files, and custom instructions, such as "answer as a financial analyst writing for executives." Free accounts can create up to five projects, paid plans expand project knowledge up to 10x through retrieval, and Team and Enterprise members can share projects, as described in [What are projects?](https://support.claude.com/en/articles/9517075-what-are-projects) For recurring work, write the instructions once and every chat in the project starts with that context.

### Artifacts, documents and decks

Ask for a document, chart, prototype or visual and Claude can create it as an artifact you keep editing in the conversation; every artifact gets a link that stays private until you share it, according to [Anthropic's artifacts page](https://claude.com/features/artifacts). Claude can also produce spreadsheets with working formulas and presentations you can open in PowerPoint ([Help Center](https://support.claude.com/en/articles/16761823-claude-cowork-and-chat-are-one-claude)).

### Connectors

Connectors let Claude read from and act in apps like Google Drive, Gmail, Slack or Linear, and Claude only reaches what your own account can access, according to the [connectors guide](https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities). On Team and Enterprise plans an Owner must enable each connector first. Start with read tasks, like search and summarize, before you let Claude send or change anything.

**Where to find them now:** connectors and skills live on one **Plugins** page. The sidebar item that used to say Customize now says Plugins, and that page replaces the separate Skills, Connectors and Plugins tabs. Free, Pro, Max and Ultra plans have it now. Team plans start getting it on November 30, 2026, and Enterprise plans follow in the weeks after. Anything you already installed stays installed. To find it, click Plugins in the sidebar, open Your plugins, and filter by skills or connectors ([Help Center](https://support.claude.com/en/articles/17740565)).

**Install as app (beta):** in Claude for Mac and Windows, you can now turn an artifact into its own desktop app, with its own icon and window, and it can use your connectors. Anthropic explains how it works and what it can access in its [Help Center](https://support.claude.com/en/articles/18516354).

### Personal Finance (US beta, November 5, 2026)

On November 5, 2026, Anthropic started rolling out [Personal Finance](https://claude.com/resources/articles/introducing-personal-finance-in-claude) in Claude. It is a US beta for people on the Pro, Max and Ultra plans. Free, Team and Enterprise plans, and accounts outside the US, do not get it yet. Anthropic is rolling it out gradually, so you might not see it yet ([Help Center](https://support.claude.com/en/articles/18185620-use-personal-finance-in-claude)).

Open Personal Finance from the side menu in Claude on the web, Claude Desktop, or the iOS or Android app. From there you link bank, card, loan and investment accounts through [Plaid](https://plaid.com/blog/plaid-anthropic-financial-insights-in-claude/), a service that connects apps to banks. You sign in to your bank yourself in Plaid, so Claude does not ask for or see your bank password. Access is read only: Personal Finance cannot move, manage or invest your money.

For the accounts you choose to connect, Claude can see the bank name, the account name, type and last four digits, balances and credit limits, and up to two years of transactions. Widgets on the hub show spending, cash flow, accounts, subscriptions and upcoming bills. You can ask questions such as:

- "Where did my money go last month?"
- "Which subscriptions am I paying for?"
- "What's an APR, and what has mine cost me this year?"

Claude can categorize spending, flag duplicate charges, unexpected fees or bills that have crept up, and explain terms like APR from your own numbers.

**Privacy and limits.** Chats in the Personal Finance hub are not used to train Anthropic's models. You can unlink an account anytime, and then Claude can no longer see its data. Personal Finance is not designed to give investment advice, and Claude can make mistakes, so check important figures with your bank ([Introducing Personal Finance](https://claude.com/resources/articles/introducing-personal-finance-in-claude), [Help Center](https://support.claude.com/en/articles/18185620-use-personal-finance-in-claude)).

### Memory and Research

Claude can carry context from past conversations into new ones, and paid plans can ask it to search previous chats ([memory guide](https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context)). Research, on paid plans, runs searches that build on each other across the web and your connected apps and returns answers with citations ([Research guide](https://support.claude.com/en/articles/11088861-use-research-on-claude)).

## Claude Duet: the proactive agent app (research preview)

On October 21, 2026, Anthropic opened a research preview of [Claude Duet](https://claude.com/resources/articles/claude-duet), a separate app where Claude works as a proactive agent. A normal chat waits for you to type. Duet comes to you first.

Each morning it sends a short brief on the most important items across your connected apps. During the day it keeps an eye on those apps and messages you only when something needs you. You can also hand it tasks, from scheduling meetings to building dashboards or sales forecasts. Anthropic says it checks your accounts every few hours, not nonstop, because constant checking would use up your plan's limits faster.

Duet has its own virtual machine with a browser, so it keeps working when your laptop or phone is off. You get a notification when a task is done or needs your review. It carries over your memory, skills and connected apps from your Claude account, and you talk to it by typing or voice in one ongoing thread.

**Who can use it.** Anthropic built Duet for professionals and small business owners. As of October 26, 2026, access is by waitlist, starting with Pro and Max subscribers in the US. Duet is included in those plans and shares the same usage limits as the rest of Claude. Its background checks count toward those limits, and bigger jobs, like a financial model, use more. Anthropic designed it around Claude Opus 5.5.

**What it asks you first.** Duet reads, drafts and prepares work on its own. Before it sends a message, makes a payment, signs a document or deletes anything, it shows you exactly what it's about to do and waits for your approval. A few things stay off limits even with your approval, such as trading securities or moving money between accounts. Anthropic says Duet never directly sees your passwords or the tokens that keep you signed in, and a separate check blocks requests to share the most sensitive details, like credit card numbers and government ID. Read Anthropic's [Duet safety and privacy page](https://claude.com/resources/articles/claude-duet-safety-privacy-and-security) before you connect work accounts.

**Early limits.** Anthropic calls this an early version. It can misread a thread or misjudge what's urgent, personal errands like booking tickets are weaker than work tasks, and for now it lives in its own app, separate from the main Claude app.

If your week is mostly email, calendar and invoices, it's worth joining the waitlist and trying it on a low risk task first.

## 10 work tasks to try in Claude, with example prompts

Copy these and replace the brackets with your details.

| Work task | Example prompt | Why it works |
|---|---|---|
| Summarize a report | "I'm attaching our Q3 customer survey. Summarize it for our VP of Sales in 5 bullets, then list 3 risks it mentions but doesn't emphasize." | Names the reader |
| Reply to a tough email | "Draft a reply to this client email [paste]. Calm and firm: we can't move the deadline, but we can deliver the first module early. Under 150 words." | States the limit and the offer |
| Meeting notes to actions | "Turn these meeting notes [paste] into a table with owner, task and due date. Flag any task with no owner." | Ready for your tracker |
| Analyze a spreadsheet | "This CSV has 12 months of support tickets. Find the three fastest-growing categories, chart the trend, and explain the likely cause." | Uses file analysis |
| Build a presentation | "Turn this project update [attach] into a 10-slide deck for non-technical leaders. One idea per slide, with speaker notes." | Sets audience and length |
| Research a market | "Search the web for project management tools for small agencies. Compare pricing model, integrations and learning curve in a table, with sources." | Asks for sources |
| Rewrite for customers | "Rewrite this release note [paste] for customers. Keep every feature, drop ticket numbers, and add why each change matters to them." | Says what to keep and cut |
| Document a process | "Interview me one question at a time about how we onboard clients, then write a step-by-step SOP with a checklist." | Claude gathers the context |
| Practice a negotiation | "Act as a procurement manager at a mid-size retailer. I'm selling [product]. Push back on price like a real buyer, then critique my answers." | Role play |
| Write a formula | "In Google Sheets, column A has dates and column C has deal values. Write a formula that sums C for the current month and explain it." | Exact inputs |

Prompts from other assistants transfer too: our [ChatGPT prompts for work](https://4geeks.com/en/blog/ai-tools/chatgpt-prompts-for-work) adapt to Claude with small edits.

## How to write better Claude prompts: Anthropic's own advice

Anthropic's [prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) target developers, but these techniques work just as well in the chat window:

1. **Be clear and direct.** Treat Claude like a very capable new hire who doesn't know your norms yet. If a colleague with no background would be confused by your prompt, Claude will be too.
2. **Explain why.** "Keep it short because my manager reads it on her phone" works better than "keep it short," because Claude can generalize from the reason.
3. **Show examples.** Examples reliably steer format and tone, and the docs recommend 3 to 5 of them for best results ([best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)).
4. **Separate the parts.** Wrap instructions, context and input in tags such as `<instructions>`, `<context>` and `<input>` so Claude doesn't mix them up.
5. **Give Claude a role.** One sentence, like "You are a CFO reviewing a budget request," focuses tone and criteria.
6. **Put long documents first.** Place long inputs at the top and your question at the end; Anthropic reports this can improve response quality by up to 30% in its tests ([best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)).
7. **Say what to do, not what to avoid.** "Write in flowing paragraphs" beats "don't use bullet points."
8. **Draft, review, refine.** Ask for a draft, have Claude review it against your criteria, then revise. The docs call this self-correction.

Here is how those techniques combine in one work prompt:

```text
<context>
I lead customer success at a B2B software company. Renewals dropped last quarter.
</context>
<input>[attach the churn report]</input>
<instructions>
You are a customer success analyst. Give the three likeliest reasons for the drop,
with evidence for each, and one action per reason. For my VP: short, no jargon.
</instructions>
```

## Privacy, data and limits to check before you paste work into Claude

- **Personal plans.** On Free, Pro and Max, you choose in Privacy Settings whether your chats can be used to improve Claude, and raw content from connectors is not part of that data, according to the [Anthropic Privacy Center](https://privacy.claude.com/en/articles/10023580-is-my-data-used-for-model-training).
- **Business plans.** Team and Enterprise do not use your content for model training by default ([pricing](https://claude.com/pricing)).
- **Incognito chats.** The ghost icon starts a chat that isn't saved to your history or memory and isn't used for training, though it is retained for 30 days by default ([incognito guide](https://support.claude.com/en/articles/12260368-use-incognito-chats)).
- **Company policy.** If your employer provides a Team or Enterprise account, use it for work documents.
- **Usage limits.** The Free plan has a session-based limit that resets every five hours ([Help Center](https://support.claude.com/en/articles/8114491-get-started-with-claude)).
- **Accuracy.** Claude can write answers that look right but are wrong, and Anthropic advises against treating it as a single source of truth ([Help Center](https://support.claude.com/en/articles/8525154-claude-is-providing-incorrect-or-misleading-responses-what-s-going-on)). Check numbers, names, quotes and anything legal or financial.

## Claude AI courses and training: where to learn more

You don't need a paid Claude AI course, but structured practice helps. Anthropic's [Claude Academy](https://academy.claude.com/) offers free courses, and its [course catalog](https://academy.claude.com/courses) lists the lessons and durations below; Anthropic also maintains an [interactive prompting tutorial on GitHub](https://github.com/anthropics/prompt-eng-interactive-tutorial) with 9 chapters of exercises.

| Resource | Format | Best for |
|---|---|---|
| Claude 101 (Claude Academy) | Free, 13 lessons, about 2.5 hours | Learning the product |
| AI Fluency: Framework and foundations (Claude Academy) | Free, 14 lessons, about 4 hours | Anthropic's 4D framework for working with AI |
| AI capabilities and limitations (Claude Academy) | Free, 13 lessons, about 3.5 hours | What models can and can't do |
| Anthropic's prompting tutorial on GitHub | 9 chapters with exercises | Technical users |
| 4Geeks Prompt Engineering Course for Beginners | Free interactive exercise, about 5 hours | Practicing prompts with instant feedback |

Our free [prompt engineering course](https://4geeks.com/en/interactive-exercise/prompt-engineering-exercise-course) teaches the techniques from scratch: you write prompts and see the output in real time, each attempt is validated instantly, an AI assistant helps when you get stuck, and your progress is saved. For the wider picture beyond Claude, read our guide on [how to use AI](https://4geeks.com/en/blog/ai-tools/how-to-use-ai) at work.

To see which other tools fit your work, browse our map of [AI tools](https://4geeks.com/en/blog/ai-tools/hub-ai-tools).

## Your next step: run one recurring task through Claude this week

1. Pick a task you repeat weekly, such as a status report or client follow-up.
2. Create a project for it with instructions on audience, tone and format, plus two or three strong past examples.
3. Run this week's version and ask Claude to review its draft against your instructions.
4. Add whatever you had to fix to the instructions, so next week starts closer to done.

If you'd rather build this skill with a mentor, our AI Fluency program (separate from Anthropic's free course with a similar name) runs 4 weeks, requires no coding, and includes 1:1 mentorship, Rigobot, our 24/7 AI tutor, and a certificate. For a deeper track, take a look at our [AI Engineering program](https://4geeks.com/en/career-programs/ai-engineering) if you want to start building with AI. See both side by side on our [program comparison](https://4geeks.com/en/program-comparison) page.

Last verified November 25, 2026.
