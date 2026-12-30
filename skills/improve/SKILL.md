---
name: improve
description: Review a completed task and turn recurring mistakes or feedback into scoped improvements to skills, workflows and templates.
---

# Post-task improvement

Review the conversation, decisions, corrections and outcome. Identify what worked, what caused rework, and which small workflow change would help next time. When relevant, give constructive personal feedback privately, grounded in specific examples.

1. Record the failing case, evidence, impact and root cause.
2. Fix the artifact and add a test or review check.
3. If this is a recurring issue, propose a small change to the relevant skill; one-off decisions belong in a project log.
4. Test the proposed skill against the original failure and at least one normal case.
5. Explain what improves and what remains uncertain. Ask before changing shared preferences, permissions or publishing anything.

## Clear technical explanations

When readability causes rework, apply this approved pattern to the relevant template:

- Start with **what it does** in one plain sentence.
- Explain **how it works** in short, numbered steps or bullets. Use familiar verbs, concrete actors and an example.
- Put implementation details, edge cases, configuration and code after the walkthrough. Preserve exact behavior, security rules, contracts, diagrams and references.
- Bold only responsibilities, actions or key outcomes. Avoid dense paragraphs, unnecessary jargon and duplicate explanations.
- Show one before-and-after sample before a broad style rewrite. Verify that the revised explanation has the same meaning and that technical details remain intact.

Example: instead of “the relay publishes from the transactional outbox and the consumer deduplicates deliveries,” say:

1. Save the ticket and its event together in the database.
2. Publish the event to Kafka.
3. Process it and retry safely without repeating the same action.

Keep the transaction and deduplication rules in the implementation section. See [RFC format](../../templates/formats/write-rfc.md).

Report what improved and the next action. Keep only reusable, non-sensitive guidance in public files; never include personal feedback there.
