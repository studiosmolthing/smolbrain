---
title: How I design RFCs with AI
date: 2027-01-02
topic: ai
emoji: 🐣
summary: An experiment in AI-assisted technical discovery.
intro: An experiment in AI-assisted technical discovery.
status: Published
read_minutes: 5
order: 2
layout: cards
---

## My RFC workflow

I’m experimenting with a different way to design RFCs. I practised the workflow while building Tiny CEO, my personal learning project.

1. Define the product requirements, expected behaviour and non-goals.
2. Provide the [RFC template](#skill/rfc), requirements, existing architecture, relevant code and context.
3. Ask AI to draft the design, compare approaches and explain trade-offs.
4. Use [/buddy](#skill/buddy) to start a fresh agent session to review independently.
5. Fix findings and repeat for up to one hour or until significant issues are resolved.
6. Verify the design myself and finalise the decisions.

{{figure:review-flow}}

↻ Repeat fix and review until the quality gate is met.

## What I noticed

The first draft was very wordy. It lacked diagrams, had a messy structure and missed important sections.

I guided the first few review rounds, then improved my reusable skills:

- [RFC skill](#skill/rfc): Clear structure, short explanations and design alternatives.
- [Diagram skill](https://mermaid.js.org/): Architecture, sequence and failure scenarios.
- **Formatting:** [Pageless documents](https://support.google.com/docs/answer/11528737) for a more seamless reading experience.

I find it better to spend the first 30–60 minutes checking that the agents understand the requirements and review criteria before letting the loop run longer.

## Implementation breakdown

AI is particularly useful for turning the RFC into a delivery plan.

| Phase | What to build |
| --- | --- |
| 1 | Contracts and database |
| 2 | Frontend and backend in parallel |
| 3 | Routing and event processing |
| 4 | Integration, testing and deployment |

Each phase includes dependencies, [small PRs](https://docs.github.com/en/pull-requests) and acceptance criteria.

## BirbBot: three RFC versions

I tried the same design three times: a Slack bot that triggers an AI investigation in GitHub Actions.

| Version | What changed |
| --- | --- |
| V1 · AI draft | Useful starting point; assumptions not technically validated. |
| V2 · RFC skill | Standard outline, vendor-contract checks, a local SQLite state-model test; still too wordy. |
| V3 · Concise review | Shorter, decision-focused and retains the important design contracts, diagram and acceptance criteria. |

### What validation uncovered

- **Slack acknowledgement:** The default Bolt receiver acknowledges events early. Commit a durable job before acknowledging.
- **GitHub runner:** Save the actual dispatch run ID; wait briefly if the runner calls back before it is bound. Verify the signed OIDC identity and the expected run.
- **Ambiguous API response:** An unknown dispatch or initial reply outcome must be reconciled, not blindly retried.
- **Slack thread:** Store the original thread root separately from the bot's reply timestamp.

### Why the skill still produced a long RFC

The [RFC skill](https://github.com/studiosmolthing/smolbrain/blob/main/skills/rfc/SKILL.md) initially asked for concise writing and many required sections without a concrete readability gate.

My improvement: target around 1,000 words for a high-level RFC, use point form and bold keywords, link verified technical references, explain each decision once, and review readability separately from correctness. Preserve failure rules and acceptance tests even when shortening.

The original drafts remain private. All three are proposals: the local state-model test is not an end-to-end test, and full Slack/GitHub integration and independent review of BirbBot are still pending.

[See BirbBot's public architecture and implementation plan →](#ai-bots)

## My next experiment

I've noticed that higher reasoning settings sometimes overthink straightforward designs. Next, I'll give the same requirements to two reasoning settings, then compare accuracy, completeness, readability and time taken.

AI-generated RFCs can become unnecessarily long. Summarisation helps, but I'd rather make them easy to read in the first place.

I'm still learning. **AI assists with design; humans own the decisions.**

[Read my Tiny CEO RFC](#tiny-ceo)

Further reading: [Research on the limitations of AI self-correction](https://arxiv.org/abs/2310.01798). It supports using external feedback, though independent agents can still make mistakes.
