---
title: "Finally, we can measure employee AI adoption (and it isn't a survey)"
date: "December 15, 2026"
minutes: 13
deck: "Licenses, workshops and surveys tell you who has AI. They don't tell you who is good at it. Behavior is the only way to measure competence, and AI agents finally make the behavior visible."
canonical: "https://alesanchezr.com/posts/finally-we-can-measure-enterprise-ai-adoption"
back:
  label: writing
  url: "/writing"
---
By the end of this article you will know exactly how to measure two things: whether your employees have really adopted AI, and how good they are at using it. The best part is that you won't survey them or interrupt their work. Properly implemented, it happens automatically, and it is possible today.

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

That is what [Beacon](https://beacon.sh), built by [Asymptote Labs](https://asymptotelabs.ai), does. It records how people work with their AI agents: what they ask, how they steer and correct the agent, what they approve, and every action the agent takes. This covers coding agents like Cursor and Claude Code, and browser agents like claude.ai, ChatGPT and Copilot. It doesn't ask anyone anything. It watches the work.

Then it turns that activity into findings. A session is a pile of events. A finding is a sentence a leader can act on.

## Three ways of asking the same question

Every company running an AI program asks the same questions. Here is what each method can honestly answer.

| The question | What the survey says | What the dashboards say | What behavior shows with Beacon |
|---|---|---|---|
| Are people using AI? | "Most of us, often." | Logins went up. | Who uses it, for which tasks, and how often it finishes the job. |
| Are they good at it? | Self-rated, usually high. | Nothing. | Whether they describe the task well, judge the output, and own what the agent does. |
| Is it safe? | "I follow the policy." | One vendor's risk alerts. | What the agents actually touched: files, systems, data, credentials. |

The first two columns aren't useless. They are just answering a different question: <mark>who has AI, not who is good at it</mark>.

## What to measure

Education already has a name for this. Kirkpatrick's model, the standard way to evaluate training since the late 1950s, has four levels: how people felt about the training, what they learned, whether their behavior changed on the job, and what it did for the business. Most AI programs stop at level one, the survey. <mark>Adoption lives at level three.</mark>

![Kirkpatrick's four levels of training evaluation: reaction, learning, behavior and results. Most AI programs stop at level one, the survey. Adoption lives at level three, behavior.](/assets/posts/finally-we-can-measure-enterprise-ai-adoption/kirkpatrick-levels.png)

We also know which behaviors to look at. The 4D AI Fluency Framework, created by professors Rick Dakan and Joseph Feller with Anthropic, groups working well with AI into four areas:

- **Delegation:** deciding what work to do with AI, and how.
- **Description:** explaining the task to the AI clearly.
- **Discernment:** judging what the AI produces.
- **Diligence:** taking responsibility for what you and the AI do.

The framework defines 24 behaviors across those four areas. In February 2026, Anthropic published the [AI Fluency Index](https://academy.claude.com/tutorials/the-ai-fluency-index). It measured the 11 behaviors that are visible inside a conversation, across 9,830 real Claude.ai conversations, using AI classifiers and a privacy-preserving analysis with no personal data.

| Fluency behavior | Share of conversations |
|---|---|
| Iterates and refines | 85.7% |
| Clarifies the goal before asking for help | 51.1% |
| Gives examples of what good looks like | 41.1% |
| Specifies format and structure | 30.0% |
| Sets the interaction mode | 30.0% |
| Communicates tone and style | 22.7% |
| Notices when the AI might be missing context | 20.3% |
| Defines the audience | 17.6% |
| Questions reasoning that doesn't hold up | 15.8% |
| Consults the AI on the approach before executing | 10.1% |
| Checks facts and claims that matter | 8.7% |

Two findings stand out. Iteration is the gateway: conversations where people refine the output show twice as many other fluency behaviors. And polished output lowers our guard: when the AI produced code or documents, people gave clearer instructions but checked the result less.

![Polished output lowers our guard: when the AI produced code or documents, clarifying the goal rose 14.7 points, specifying format 14.5 and giving examples 13.4, while noticing missing context fell 5.2, checking facts 3.7 and questioning reasoning 3.1. Source: Anthropic AI Fluency Index.](/assets/posts/finally-we-can-measure-enterprise-ai-adoption/polished-output-lowers-our-guard.png)

This is the method this proposal needs, already tested at scale. It has limits: one week of Claude.ai users, who lean toward early adopters, measured by the company that makes Claude. But it gives every company a public baseline to compare its own teams against.

> [!note]
> Kirkpatrick tells you which level to measure. The 4D framework tells you which behaviors. The index shows it can be done from the conversations themselves.

Beacon records the raw material for all 11: every prompt, every reply, and the order they came in, for coding agents and for browser AI. It also sees something a chat log can't: the tests and commands an agent runs, so for coding work, checking facts and questioning reasoning show up in actions, not just in words.

But Beacon was built to make AI agents better and safer, not to measure AI adoption and mastery on teams. It has no education features yet. Recording the work is the hard part, and Beacon already does it automatically. Scoring can be automated too, with one AI check per behavior, the same way Anthropic built the index. Three things make that work:

- **The text has to be kept.** In metadata-only mode, only iteration can be estimated, from the number of turns.
- **The checks have to be set up.** One per behavior, run on every session or on a sample, reported at the team level.
- **Coverage has to be verified.** It only measures the tools it is set up on.

The fastest way to start, before the checks exist, is by hand: someone trained on the 11 behaviors reads a sample of sessions, the way an instructor reviews practice.

## How to turn it into a number

Adoption and skill are two different questions, so measure them with two different numbers.

**📈 1. Adoption rate: are they using it?** A person has adopted AI when they use it on real work every week. A team's adoption rate is the share of people who did that in each of the last four weeks. Beacon's session history answers this on its own, even in metadata-only mode. Leave out empty or trivial sessions, the way Anthropic screened out greetings.

**🎯 2. Fluency: are they good at it?**

1. Take a sample of about 50 real work sessions per team.
2. Mark each of the 11 behaviors as present or absent in each session.
3. Report the percentage of sessions that show each behavior, next to Anthropic's baseline.
4. Add one summary number: the average count of fluency behaviors per session.

| | Team | Anthropic baseline |
|---|---|---|
| Clarifies the goal | ? | 51.1% |
| Checks facts that matter | ? | 8.7% |
| *(one row per behavior)* | | |

> [!note]
> A team can score high on adoption and low on fluency. A survey will never show you the difference.

## What a finding looks like

A finding is short, specific and tied to the sessions that prove it. The examples below are illustrative, grouped by the four areas. They show the kind of sentence a leader should expect from this approach, not results from a specific company. Beacon already produces findings like the Diligence ones. The others need the scoring described above.

![The four areas of AI fluency: Delegation, deciding what work to do with AI; Description, explaining the task clearly; Discernment, judging what the AI produces; Diligence, taking responsibility for what you and the AI do. Each with an illustrative finding.](/assets/posts/finally-we-can-measure-enterprise-ai-adoption/four-d-fluency-map.png)

**🧭 Delegation**

- *Most of the support team uses AI only to rewrite emails. Nobody on the team has tried it for the ticket research that takes most of their day.*
- *Most real AI work in legal happens in a personal browser account, not in the licensed tool. The license dashboard shows almost no use.*

**💬 Description**

- *Three weeks after the prompt-writing workshop, attendees describe their tasks to the AI no better than before it.*
- *The marketing team that got weekly coaching now starts most sessions with a clear goal and examples. The team that only got the workshop does not.*

That second finding matches the research. Only a third of employees say they've been properly trained, and regular use is sharply higher with five or more hours of training plus coaching ([BCG](https://www.bcg.com/publications/2025/ai-at-work-momentum-builds-but-gaps-remain)).

**🔍 Discernment**

- *Finance analysts accept the first "insight" the AI gives them on a spreadsheet. Two of them check each number against the source, and their reports rarely get redone.*
- *When the AI returns a finished-looking proposal, the sales team sends it with no edits.*

**🛡️ Diligence**

- *A coding agent read a cloud access key from a config file and used it to connect to a live server. Nobody approved that step on purpose. It happened in the flow of work.*
- *Customer names and contract amounts were pasted into a personal AI account from a company laptop.*

This isn't hypothetical. Browser data shows 18% of employees paste information into AI tools, and more than half of those pastes include company data ([LayerX](https://www.techrepublic.com/article/news-employees-share-company-secrets-on-chatgpt/)).

Seeing everything has its own trap. A thousand AI users produce millions of events a week, and if every failed step is an alert, leaders stop reading. The value is in turning thousands of sessions into a few sentences a manager can act on this week.

> [!note]
> A finding answers "so what?" on its own. "4,200 sessions this week" is a number. "Support only uses AI to rewrite emails" is a finding.

## One real example

The first Diligence example above is not invented. It comes from my own coding sessions, recorded by Beacon. In one session, the agent found a cloud access token in a local config file, opened a root connection to a production server with host verification turned off, and cleared a cache.

If you had asked me that evening whether I did anything risky that day, I would have said no. I approved each step in the flow of work, one click at a time, and none of them felt like a decision.

<mark>A survey would never surface that.</mark> Not because people lie, but because people don't remember the steps they didn't think about. Behavior is recorded whether or not anyone remembers it.

> [!lesson]
> The most important things an AI agent does are often the ones its user didn't notice approving.

## ⚠️ The risks, and how to handle them

Observing behavior is powerful, and that is exactly why it can backfire. A good instructor watches practice to coach, not to grade, and students can tell the difference. Here are the risks I see, and how to handle each one.

**🙈 1. People hide the work.** If employees feel watched, they move their AI use to a personal phone or a home laptop, and the shadow AI you wanted to understand grows.

*How to handle it:* tell people what is recorded and why before anything is recorded, and show each person their own sessions before any leader sees them. Beacon already gives each person that view. A team rollout should make "you see it first" the default.

**🔐 2. The recording becomes sensitive data.** Prompts contain customer names, contracts, code and sometimes passwords.

*How to handle it:* record the least you need. Beacon keeps data on the employee's machine unless you forward it, scrubs emails and API keys, and has a metadata-only mode that drops the text. Its browser default keeps the full text, so choose these settings on purpose. What it doesn't do yet is de-identify the content itself: replace names, customers and amounts with placeholders while keeping the conversation readable enough to score. GDPR already names that technique, pseudonymization, as a safeguard. It is the feature I would ask for first, so I [opened a feature request](https://github.com/Asymptote-Labs/agent-beacon/issues/1833) for it.

**📊 3. Measures turn into targets.** Rank teams by AI sessions and you will get more sessions, not better work.

*How to handle it:* no leaderboards, and no findings in performance reviews. Team patterns decide training and policy. Individual sessions are for coaching. This is a company rule, not a product feature, and it matters most. The law is moving the same way: California will ban firing or disciplining someone based only on an automated system from 2027.

**❓ 4. Findings can be wrong.** A finding is a reading of the work, often written by an AI. A short session can mean an expert or someone who gave up.

*How to handle it:* treat a finding as a question, not a verdict, and open the sessions behind it. Beacon ties each finding to its sessions and lets people mark it as helpful or not.

**🕳️ 5. Gaps look like answers.** A team with no recorded browser use may not be avoiding AI. It may be using it somewhere you aren't looking.

*How to handle it:* check coverage before reading findings. Beacon still needs a simple report per team showing which tools are seen and which are silent.

**⚖️ 6. The law may require more than a memo.** In the EU, GDPR requires collecting only what you need, telling people, and assessing the privacy impact of systematic monitoring. In Germany, the works council must agree before any system that can monitor employee behavior goes live. New York and [Connecticut](https://www.workplaceprivacyreport.com/2026/09/articles/monitoring-2/deadline-imminent-for-connecticuts-expanded-electronic-monitoring-law/) require written notice. And the EU AI Act will treat AI that evaluates workers as high-risk from [December 2027](https://www.pinsentmasons.com/out-law/news/rules-high-risk-ai-delayed-under-eu-omnibus-deal).

*How to handle it:* involve legal and, where they exist, worker representatives before the pilot.

> [!warn]
> If people find out after the fact, the program is over. Announce it before the pilot, not after.

## 🧪 How a company can try this

This doesn't require replacing anything. Keep the licenses, the workshops, the policy and the dashboards. Add the missing level for one month and compare.

1. **Pick one team of 20 to 50 people** that mixes technical and non-technical roles. The gap between the two is where most surprises live.
2. **Write down what you expect.** Before you look, note what leaders believe about that team's AI use. If you already have survey results, use those. There's no need to run a new one.
3. **Measure level three.** Record four weeks of AI activity from their coding agents and browser AI tools, after telling them exactly what is recorded. Calculate the adoption rate and the fluency numbers, and read Beacon's findings for Diligence risks.
4. **Put the two side by side.** Where expectations and behavior agree, you saved a month. Where they disagree, you found what your program was missing.
5. **Change one thing and measure level three again.** A new training session, coaching, a new policy, a different tool. Then check whether the behaviors moved.

```mermaid
flowchart LR
    a["Pick one team"] --> b["Write down what you expect"] --> c["Level 3: record and score behavior"] --> d["Compare the two"] --> e["Change one thing"]
    e -- "measure again" --> c
```

That last step is the point. A survey tells you how people feel about AI. Behavior tells you whether what you did changed how they work.

## Closing

Companies have spent the last few years buying access to AI, and only 37% see any profit impact from it yet ([McKinsey](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai)). The next step is knowing whether people are getting good at it, and that question has one honest answer: look at the work. Move the measurement from level one to level three.

I build education products for a living. Behavior is the only way to measure if someone learned, and it always has been. Until recently, watching the work of thousands of people was impossible. Their AI agents now record it for us. Beacon is one way to read that record, and I recently opened a [pull request to add grok.com](https://github.com/Asymptote-Labs/agent-beacon/pull/1759) to the browser tools it can see.

Start with one team. Compare what they say with what they do.

## Sources

- Gartner, survey of 12,004 employees, Q1 2026: [press release](https://www.gartner.com/en/newsroom/press-releases/2026-05-13-gartner-predicts-by-2027-50-percent-of-enterprises-without-a-people-centric-ai-strategy-will-lose-their-top-ai-talent) (19% save no time; 88% also use personal AI tools).
- Microsoft, [Work Trend Index 2026](https://microsoft.com/en-us/worklab/work-trend-index/agents-human-agency-and-the-opportunity-for-every-organization), 20,000 AI users (19% Frontier, about half Emergent).
- BCG, [AI at Work 2025](https://www.bcg.com/publications/2025/ai-at-work-momentum-builds-but-gaps-remain), 10,600 people (a third properly trained; regular use sharply higher with 5+ hours of training plus coaching).
- LayerX 2025, via [TechRepublic](https://www.techrepublic.com/article/news-employees-share-company-secrets-on-chatgpt/) (18% paste data into GenAI tools; over half of those pastes include corporate information).
- Anthropic, [AI Fluency Index](https://academy.claude.com/tutorials/the-ai-fluency-index), February 2026, 9,830 Claude.ai conversations (the 11 fluency behaviors and their rates).
- McKinsey, [The State of AI 2026](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai) (37% of companies see any EBIT impact from AI).
