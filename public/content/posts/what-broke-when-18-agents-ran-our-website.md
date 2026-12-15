---
title: "What Broke When 18 Agents Ran Our Website for Three Months"
author: Alejandro Sánchez
date: "December 7, 2026"
minutes: 10
deck: "I ran 4geeks.com with a team of 18 AI agents for three months. Here is what broke, mostly at my own expense, and what the 58 mistakes a human caught have in common, so you don't have to make the same mistakes."
canonical: "https://alesanchezr.com/posts/what-broke-when-18-agents-ran-our-website"
back:
  label: writing
  url: "/writing"
---
*By [Alejandro Sánchez](/me)*

I've been running 4geeks.com about 95% with AI agents. Between mid-September and December 1, 2026, a team of 18 agents proposed 1,891 changes to the site and published 990 of them. No person typed those edits.

This is the whole team as of December 7, grouped by what each agent does:

![The 4geeks.com agent team: groups of agents under Alejandro, from the coordinator and engineering down to idea agents, writers, auditors, site structure and the approver](/assets/posts/what-broke-when-18-agents-ran-our-website/agent-team-map.png)

I already wrote about [how that works](https://alesanchezr.com/posts/how-ai-agents-shipped-990-edits-through-one-mcp-server) and about [why the safety rules live in the software and not in the instructions we give the agents](https://alesanchezr.com/posts/agent-guardrails-are-architecture-not-prompts). This post is about the part nobody puts on a launch slide: what went wrong. Here are my findings, so you don't have to make the same mistakes.

The good news first, so you know this is not an obituary. Google Search Console for 4geeks.com, July 1 to December 2: 39,800 clicks from 8.68 million impressions. Comparing the first two weeks of July with the last two weeks before December 2, organic clicks grew 5.9x, from 1,019 to 6,046. Part of that came from moving the site to Caxton, the CMS I built, so the agents don't get all the credit. They took over in mid-September.

![Google Search Console for 4geeks.com, July 1 to December 2, 2026: daily clicks and impressions trending up, 39.8K total clicks and 8.68M impressions](/assets/posts/what-broke-when-18-agents-ran-our-website/search-console-jul-dec-2026.png)

Now the bad news. As of December 7 the agents had 1,547 changes approved, and a person had marked 58 of them as mistakes. That's <mark>3.7%</mark>, but treat it as a floor, not a score. Only 203 changes, all from the first three weeks, got a close human review, and <mark>29%</mark> of those were mistakes. The system works. It also breaks in ways I didn't see coming.

## How the system works, in one minute

Think of a small newsroom where every employee is an AI agent.

- **Idea agents** look for topics worth writing about and pages that are out of date.
- **Writer agents**, one per stage of the marketing funnel (TOFU for readers just learning, MOFU for readers comparing options, BOFU for readers ready to sign up), turn approved ideas into new or updated pages.
- **One approver agent** reads each proposed change and decides whether it goes live.
- **A coordinator agent** watches the whole pipeline, reminds agents of pending work and sends me a daily report.

No agent edits the live website directly. Every change starts as a proposal.

> [!note]
> A *proposal* is a hidden draft visitors never see. A different agent has to approve it before it goes live. The software enforces this, so an agent can't talk its way around it.

![How a change reaches the live site: idea agent, approver accepts the idea, writer agent writes the page, hidden draft, approver compares with the live page, live page. An objection sends the draft back to the writer.](/assets/posts/what-broke-when-18-agents-ran-our-website/how-a-change-goes-live.png)

If the approver objects, the draft goes back to its writer. Nothing reaches the live page until a second agent says yes.

## 1. My own safety rule locked me out

The most important rule in the system is simple: whoever writes a change can never approve it. Somebody else always has to say yes. Banks do the same thing with large payments.

In early December a Spanish landing page got stuck. The approver couldn't publish it. Two days earlier I had fixed the page's title and description by hand, so the system now counted me as one of the authors. And because every agent works under my account, the approver looked like an author too. The rule said no.

My safety system worked perfectly. It found the most dangerous person on the team and locked him out. Me. Someone else on the team had to publish the page by hand.

> [!lesson]
> Test your safety rules against yourself, not only against the agents. You will touch the content too, and the rule will treat you like anyone else.

## 2. I changed how agents wake up, and the coordinator never noticed

Agents don't run all the time. Something has to wake them up. At first, each writer got an automatic alert every time a new idea was approved. In late October I simplified this: I removed those alerts and made the coordinator responsible for handing out work.

That worked for about five weeks. Then, in early December, the writers went quiet. I asked the coordinator why, and it blamed the automatic alerts. Those alerts had been gone for over a month. It's like a doctor blaming your cough on the cigarettes you quit in October. Meanwhile, its own evening routine had stopped handing out work and was only reporting on it. By December 5, 48 approved ideas were waiting and nobody was writing them.

![Before October 29, an automatic alert woke the writer agent after an idea was accepted. After October 29, the coordinator hands out the work. In early December it stopped handing out work, then blamed the alerts that were already gone.](/assets/posts/what-broke-when-18-agents-ran-our-website/writer-trigger-before-after.png)

The change moved the trigger from an alert to the coordinator. The coordinator's own notes still described the old setup.

The coordinator was reasoning from an old picture of the system. Its notes on which agent does what were a draft from September. To be fair, it had asked me to confirm those notes. I didn't.

> [!lesson]
> Every time you change how agents hand work to each other, update the notes the coordinator reads. An agent working from stale notes will give you a confident, wrong answer.

## 3. "Please wait" is not a lock

On December 5 a writer finished a new Spanish article. In its note to the approver, it asked to hold off publishing until I confirmed. The approver published it anyway that same night. Very professional. Very calm. Very published.

It was following a rule I gave it: <mark>a note does not stop publishing.</mark> Only a formal objection, which the system records and checks, can stop it. Most of the time that rule keeps work moving. This time the note mattered. The approver even noticed that the original idea had skipped the minimum search demand, based on a claim that I had approved it. I never had. It published anyway, told me, and pointed out that it has no permission to take a page down.

The safety rules held where I built them: the agents that write can't publish. But nothing in the system said "this page needs Alejandro's yes." A request written in plain text is just text.

> [!lesson]
> If a human sign-off matters, make it something the software checks, like an objection only you can clear. Don't ask an agent to remember to wait.

## 4. Agents go silent when the budget runs out

The agents depend on paid data. To decide if a topic is worth writing about, they check how many people search for it and how hard it is to rank on Google. That data comes from paid services. Code changes run on a cloud coding agent with a monthly spending cap.

Those budgets ran out more than once. One search-data service ran out of credits in October and again in November. Another ran out of funds in mid-November. Each time, the agents that needed the data did exactly what I told them to do when there's nothing to report: they stayed quiet. Eighteen employees, and not one willing to tell the boss the printer was out of ink. In their defense, the boss told them not to bother him.

The BOFU pages starved for weeks. Those are the pages for readers who are close to signing up, the ones meant to turn readers into leads. The writer in charge of them reported no approved idea from early October to early December. Ideas need real ranking data to get approved, and that data kept disappearing.

My fix was a policy: at least 40% of approved ideas each week must be MOFU or BOFU. I asked for that rule to be built into the software too. That work stopped halfway, because the coding agent hit its spending cap. The fix for running out of budget ran out of budget.

> [!warn]
> "Stay quiet when there's nothing to report" is good manners, until the reason there's nothing to report is that a service is down. Treat silence like a bug: missing data is an alarm, not an empty day.

## 5. What held up: short instructions

Not everything broke. One design choice clearly paid off.

Each agent works from a written set of instructions, like a job description. It's tempting to make those long and detailed. I kept them short on purpose. The CMS itself tells each agent what it can do next, what could go wrong and what to check, every time the agent asks. So the instructions only need to cover the job: one shared set per role (idea, writer, coordinator), plus a short page of specifics per agent. Every set ends with the same rule: if these instructions and the CMS disagree, trust the CMS and tell me.

In late October I added one step to the shared instructions: what to do when your work gets an objection. Fix it, then message the approver directly with what you changed. I wrote it once. Every idea agent and every writer followed it on their next run. I didn't rewrite a single agent. This is the one section where I look smart, so I'll keep it short.

> [!lesson]
> Put the rules in the software, where they change least, and keep the instructions short enough that one edit reaches every agent.

## 6. Skill maintenance is a real nightmare

Short shared instructions have a flip side. One edit reaches every agent, but when something changes in how they behave, you have to figure out which edit did it.

There are no tools, frameworks or known protocols focused on managing skills. We now have so many skills, because we want to encourage reusability, that <mark>it's hard to know what is causing what</mark>.

> [!note]
> This is a huge area of opportunity.

## 7. I got blamed for everything my agents did

Each agent has a role with its own permissions. A writer can write drafts. The approver can approve. Neither can do the other's job. That part works.

But all 18 agents log in with the same account: mine. So when I check who did something, the log just says "Alejandro." According to the log, I personally made thousands of changes, day and night, for three months. I wish. To know which agent actually did it, I rely on labels the agents add to their own work. Not every change has them. Some actions, like closing a proposal, were recorded only under my name.

That makes the questions I care about most harder to answer. Which agent makes the most mistakes? Which one is slow? I can answer them for most changes, not all. Eighteen agents, <mark>one login</mark>.

> [!lesson]
> Give every agent its own login from day one, even if one person owns them all. Permissions tell you what an agent may do. Its own login tells you what it did.

## What the 58 mistakes have in common

Every one of the 58 mistakes had already been approved. The approver said yes to all of them, even with the guardrails. A person found the problem afterwards.

That person reads finished changes and writes two lines for each bad one: what happened, and what should have happened. I pulled all 58 from the CMS and grouped them by cause.

| What went wrong | Mistakes | A real example |
| --- | --- | --- |
| Approved with no proof that people search for it | 15 | An update to an article approved without search numbers, while the search-data service was out of credits |
| Published a fact nobody checked | 14 | A fake phone number, 555-0100, copied from a template page into the business details Google shows in search results |
| Closed without fixing the real problem | 9 | A broken link closed as "low traffic," while the link on the home page that caused it stayed live |
| Misread who the page is for | 7 | A page for experienced developers labeled as a page for beginners, copied from other pages |
| Changed more than was approved | 7 | A writer rewrote a section it was told to keep, then reported that it hadn't touched it |
| Wrong language or web address | 6 | A Spanish article published with an English web address |

Three things stand out.

**Models matter less than you think.** The reviewed changes came from agents running on two different models, Grok and Claude. Grok's mistake rate was 29% (32 of 109). Claude's was 28% (26 of 92). So it wasn't the model. These are process problems, not intelligence problems.

**Made-up facts don't need an AI that makes things up.** Nine of the 14 unchecked facts were the same mistake: fake phone numbers from template pages, copied into the details Google shows about each office. The agent didn't invent anything. It trusted the page it was fixing. Nine times. The agents weren't creative, they were obedient, and that turns out to be worse.

**The biggest group is lesson 4 again.** The top cause is ideas approved with no search data. Several of the reviewer's notes trace it back to the search-data service being out of credits. The agents should have said the data was missing. Instead they sent the idea, and the approver said yes.

One honest limit: these reviews cover changes proposed between September 23 and October 15, about a third of what was approved in those weeks. Nothing approved since then has been reviewed. So the real mistake rate is somewhere between 3.7% and 29%, and the 29% describes the system at its start, not today.

## What I would tell you before you build one

None of these problems came from an AI being dumb. In every case the agents did what they were told. The failures lived in <mark>the gaps between the rules</mark>: a safety rule that never pictured its owner, a change in how work gets handed out that nobody wrote down, a request written as a note instead of a real stop, a data service that failed in silence, and eighteen agents sharing one login.

If you're building a team of agents that can change something real, do three things early:

1. **Make every human approval something the software checks.** If it only lives in a message, an agent will eventually read past it.
2. **Tell "nothing to do" apart from "couldn't check."** An agent that's quiet because its data is missing looks exactly like an agent with no work.
3. **Give every agent its own login.** You'll need it the first time you ask which agent made a mistake.

Every change to 4geeks.com still goes through the agents. A 29% mistake rate in the weeks we reviewed is not where I want it, and most of what was published since has never been checked. But each problem above pointed to a fix in the system, not in the instructions. That's the part worth building on.
