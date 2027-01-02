---
title: From manual to automated alert triage
date: 2027-01-02
topic: reliability
emoji: 🛎️
summary: Making on-call duty a little less tedious.
intro: Making on-call duty a little less tedious.
status: Published
read_minutes: 3
order: 1
layout: cards
---

## The problem

In my workflow, access to monitoring dashboards such as [Datadog](https://docs.datadoghq.com/) requires an authorised laptop and VPN.

Even a small alert means opening dashboards, checking logs and metrics, looking for deployment changes and finding the relevant runbook. This is especially tedious outside working hours.

## How I automated it

Through my [morning routine](#post-morning), I discovered an existing Slack bot built by another team. It runs AI investigations in the cloud with authorised access to monitoring tools such as Datadog, [Sentry](https://docs.sentry.io/) and deployment history.

I connected it to a [Slack workflow](https://slack.com/help/articles/360035692513-Guide-to-Slack-workflow-builder):

{{figure:alert-flow}}

The bot reports the possible cause, impact, recovery and recommended next action, with supporting evidence.

## Before and after

| Before | After |
| --- | --- |
| Open laptop and connect VPN | Investigation starts automatically |
| Open multiple dashboards | Relevant evidence in one thread |
| Search logs and runbooks | Concise initial diagnosis |
| Manually summarise findings | Ready-to-review triage summary |

## Example alert investigation

{{figure:alert-demo}}

## What I learned

- On-call engineers get a head start without waiting to manually investigate.
- The AI can identify gaps in available evidence, but isn't always right.
- Remediation and incident decisions still belong to the engineer.

[Related: My /morning routine](#post-morning) · [BirbBot: a separate, synthetic learning design](#ai-bots)
