---
title: "Beacon: A Proposal for an Effective Path to Enterprise AI Adoption"
date: "December 15, 2026"
minutes: 8
deck: "Licenses, workshops and surveys tell you who has AI. They don't tell you who is good at it. Behavior is the only way to measure competence, and AI agents finally make the behavior visible."
canonical: "https://alesanchezr.com/posts/a-proposal-for-an-effective-path-to-ai-adoption"
back:
  label: writing
  url: "/writing"
---
19% of employees with access to AI save no time with it ([Gartner](https://www.gartner.com/en/newsroom/press-releases/2026-05-13-gartner-predicts-by-2027-50-percent-of-enterprises-without-a-people-centric-ai-strategy-will-lose-their-top-ai-talent)). Only 19% of AI users have reached what Microsoft calls the "Frontier" level, and half are still at the beginning ([Work Trend Index 2026](https://microsoft.com/en-us/worklab/work-trend-index/agents-human-agency-and-the-opportunity-for-every-organization)). Here is a proposal based on hard facts, gathered over 15 years in tech education training thousands of employees on the technologies that changed how they work.

The first wave of any technology adoption in the enterprise looks the same everywhere:

```mermaid
flowchart LR
    a["Buy licenses"] --> b["Run a workshop"] --> c["Publish a policy"] --> d["Watch the dashboards"] --> e["Run a survey"]
```

The dashboards are real signals, but each one sees a single slice: one vendor, one result, one risk. The survey fills the gaps with what employees think you want to hear. And 88% of employees with an enterprise AI tool also use personal ones for work, where the dashboards see a visit, not the work (Gartner).

AI adoption is not something you have, it is something you do every day. <mark>The only way to know if adoption is real is to look at employee behavior.</mark>

Education settled this a long time ago. You don't know someone can do a thing because they attended the class, or because they say they can. You know when you watch them do it. A pilot logs flight hours. A surgeon operates under supervision.

The hard part has always been seeing the work itself, across every tool, without asking people to report on it.

That is what Beacon does. It records how people work with their AI agents: what they ask, how they steer and correct the agent, what they approve, and every action the agent takes. This covers coding agents like Cursor and Claude Code, and browser agents like claude.ai, ChatGPT and Copilot. It doesn't ask anyone anything. It watches the work.

Then it turns that activity into findings. A session is a pile of events. A finding is a sentence a leader can act on.

## Three ways of asking the same question

Every company running an AI program asks the same handful of questions. Here is what each method can honestly answer.

| The question | What the survey says | What the dashboards say | What behavior shows with Beacon |
|---|---|---|---|
| Are people using AI? | "Most of us, often." | Logins went up. | Who uses it, for which tasks, and how often it finishes the job. |
| Are they good at it? | Self-rated, usually high. | Nothing. | Whether they give context, check the output, and recover when it goes wrong. |
| Is the training working? | "The workshop was useful." | Attendance. | Whether the habits from the workshop show up in the work a month later. |
| Is it safe? | "I follow the policy." | One vendor's risk alerts. | What the agents actually touched: files, systems, data, credentials. |
| Where are we stuck? | Whatever people remember. | Nothing. | The tasks where sessions stall, loop or get abandoned. |

The first two columns aren't useless. They are just answering a different question: <mark>who has AI, not who is good at it</mark>.

## What a finding looks like

A finding is short, specific and tied to the sessions that prove it. The examples below are illustrative. They show the kind of sentence a leader should expect from this approach, not results from a specific company.

**Fluency**

- *Finance analysts paste whole spreadsheets into chat and ask for "insights." Two of them break the work into steps and check each answer. Their sessions are half as long and rarely get redone.*
- *Most of the support team uses AI only to rewrite emails. Nobody on the team has tried it for the ticket research that takes most of their day.*

**Training**

- *Three weeks after the prompt-writing workshop, the sessions of people who attended look the same as before it.*
- *The marketing team that got weekly coaching now starts most sessions with a clear goal and examples. The team that only got the workshop does not.*

That second finding matches the research. Only a third of employees say they've been properly trained, and regular use is sharply higher with five or more hours of training plus coaching ([BCG](https://www.bcg.com/publications/2025/ai-at-work-momentum-builds-but-gaps-remain)).

**Risk**

- *A coding agent read a cloud access key from a config file and used it to connect to a live server. Nobody approved that step on purpose. It happened in the flow of work.*
- *Customer names and contract amounts were pasted into a personal AI account from a company laptop.*

This isn't hypothetical. Browser data shows 18% of employees paste information into AI tools, and more than half of those pastes include company data ([LayerX](https://www.techrepublic.com/article/news-employees-share-company-secrets-on-chatgpt/)).

**Where the work happens**

- *Most real AI work in legal happens in a personal browser account, not in the licensed tool. The license dashboard shows almost no use.*

> [!note]
> A finding answers "so what?" on its own. "4,200 sessions this week" is a number. "Support only uses AI to rewrite emails" is a finding.

## One real example

The risk example above is not invented. It comes from my own coding sessions, recorded by Beacon. In one session, the agent found a cloud access token in a local config file, opened a root connection to a production server with host verification turned off, and cleared a cache.

If you had asked me that evening whether I did anything risky that day, I would have said no. I approved each step in the flow of work, one click at a time, and none of them felt like a decision.

<mark>A survey would never surface that.</mark> Not because people lie, but because people don't remember the steps they didn't think about. Behavior is recorded whether or not anyone remembers it.

> [!lesson]
> The most important things an AI agent does are often the ones its user didn't notice approving.

## Raw activity is not insight

Seeing everything has its own trap. A company with a thousand AI users produces millions of events a week. If every failed step is flagged as an alert, a "file not found" and a leaked credential look the same, and leaders stop reading.

That is why the unit that matters is the finding, not the event. The value is not in collecting more data than the dashboards. It is in reading across tools and turning thousands of sessions into a few sentences a manager can act on this week.

## Watching the work, not the people

Any proposal to observe behavior raises a fair question: is this surveillance?

It doesn't have to be, and how you run it decides whether people trust it. Education has an answer here too. A good instructor watches practice to coach, not to grade the person in front of them. The same rules apply:

- **Say it out loud.** People should know what is recorded and why before anything is recorded.
- **Look at the work, not the person's day.** The subject is how people and their agents get the task done, not keystrokes or screen time.
- **Report patterns to leaders.** Findings about teams and tasks drive training and policy. Individual sessions are for coaching, not ranking.
- **Show people their own findings first.** The fastest way to improve is to see your own habits.

> [!warn]
> If people find out after the fact, the program is over. Announce it before the pilot, not after.

## How a company can try this

This doesn't require replacing anything. Keep the licenses, the workshops, the policy and the dashboards. Add the missing view for one month and compare.

1. **Pick one team of 20 to 50 people** that mixes technical and non-technical roles. The gap between the two is where most surprises live.
2. **Run your usual survey first.** Write down what you believe about that team's AI use before you look.
3. **Record four weeks of AI activity** from their coding agents and browser AI tools, after telling them exactly what is recorded.
4. **Read the findings, not the events.** Look for fluency, training gaps, risk and where the real work happens.
5. **Put the two views side by side.** Where the survey and the behavior agree, you saved a month. Where they disagree, you found what your program was missing.
6. **Change one thing and measure again.** A new training session, a new policy, a different tool. Then check whether behavior moved.

That last step is the point. A survey tells you how people feel about AI. Behavior tells you whether what you did changed how they work.

## Closing

Companies have spent the last few years buying access to AI, and only 37% see any profit impact from it yet ([McKinsey](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai)). The next step is knowing whether people are getting good at it, and that question has one honest answer: look at the work.

I build education products for a living. Behavior is the only way to measure if someone learned, and it always has been. Until recently, watching the work of thousands of people was impossible. Their AI agents now record it for us. Beacon is one way to read that record, and I recently opened a [pull request to add grok.com](https://github.com/Asymptote-Labs/agent-beacon/pull/1759) to the browser tools it can see.

Start with one team. Compare what they say with what they do.

## Sources

- Gartner, survey of 12,004 employees, Q1 2026: [press release](https://www.gartner.com/en/newsroom/press-releases/2026-05-13-gartner-predicts-by-2027-50-percent-of-enterprises-without-a-people-centric-ai-strategy-will-lose-their-top-ai-talent) (19% save no time; 88% also use personal AI tools).
- Microsoft, [Work Trend Index 2026](https://microsoft.com/en-us/worklab/work-trend-index/agents-human-agency-and-the-opportunity-for-every-organization), 20,000 AI users (19% Frontier, about half Emergent).
- BCG, [AI at Work 2025](https://www.bcg.com/publications/2025/ai-at-work-momentum-builds-but-gaps-remain), 10,600 people (a third properly trained; regular use sharply higher with 5+ hours of training plus coaching).
- LayerX 2025, via [TechRepublic](https://www.techrepublic.com/article/news-employees-share-company-secrets-on-chatgpt/) (18% paste data into GenAI tools; over half of those pastes include corporate information).
- McKinsey, [The State of AI 2026](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai) (37% of companies see any EBIT impact from AI).
