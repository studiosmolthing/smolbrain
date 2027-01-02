---
title: Building Tiny CEO
date: 2027-01-02
topic: design
emoji: 🐥
summary: Learning system design by building a tiny birb office.
intro: Learning system design by building a tiny birb office.
status: Published
read_minutes: 3
order: 3
layout: cards
---

## What I'm building

Tiny CEO started as a fun interview preparation project. I wanted to build something that demonstrates what I've learned about software engineering, technical design and AI-assisted development.

A pixel-art office where birbs handle customer tickets.

- Recruit birbs and assign workstations.
- Route tickets based on availability and capacity.
- Handle chat, email, idle timeouts and disconnections.

{{figure:routing-office}}

## The technology

| Layer | Technology |
| --- | --- |
| Frontend | [React](https://react.dev/), [Phaser](https://phaser.io/), [PWA](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps) |
| API | [GraphQL](https://graphql.org/), REST, [gRPC](https://grpc.io/) |
| Backend | [Java](https://dev.java/), [Vert.x](https://vertx.io/) |
| Data | [MySQL](https://dev.mysql.com/doc/), [Liquibase](https://docs.liquibase.com/) |
| Events | [Kafka](https://kafka.apache.org/), [Debezium](https://debezium.io/) |
| Infrastructure | [Docker](https://docs.docker.com/), [Kubernetes](https://kubernetes.io/docs/home/) design, [CI](https://docs.github.com/en/actions) |

The project lets me practise real engineering problems, such as event-driven architecture, concurrency, routing, reliability and scalability.

## How I work

- Write requirements and a design RFC.
- Break down implementation into small, independently testable PRs.
- Use separate agents to build and conduct independent reviews.
- Fix review findings, run tests and merge only after approval.

Skills: [/rfc](#skill/rfc) · [/buddy](#skill/buddy) · [/review](#skill/review) · [/improve](#skill/improve)

## Explore the project

- [Product requirements, architecture RFC and motion studio](#tiny-ceo)
- [GitHub repository](https://github.com/studiosmolthing/smolservices)

🚧 Still a work in progress. I'll keep improving the project as I learn.
