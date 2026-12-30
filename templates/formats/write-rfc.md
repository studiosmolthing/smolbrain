---
name: write-rfc
description: Draft or revise a concise engineering RFC using short feature sections, numbered diagrams, API examples and testable implementation steps.
---

# Write an RFC

Read the current PRD, RFC and constraints; preserve agreed decisions. Show material changes for review.

Use Background → Glossary → Goals & non-goals → Tools & technology → Proposal (overall, frontend, backend, data architecture and Approach) → Rollout → Discussion notes.

For each feature use Description → How it works → Endpoints/contracts → Numbered diagram → Implementation steps → Edge cases → References. Link official API docs and relevant design patterns. Keep detailed race and test matrices in appendices. Use short bullets and explicit proposed vs approved decisions. Separate Pros and Cons under the approach. A design review does not prove implementation tests have passed.

## Explanation style

- **What it does:** One plain sentence describing the feature or component.
- **How it works:** Short, numbered steps in execution order; name the actor, action and result (e.g. customer submits a ticket → platform saves it → worker routes it → UI updates).
- **Implementation:** Keep technical details, API contracts, code examples, numbered diagrams, rules and references below the simple walkthrough. Use bullets, selective bold keywords and a small scenario instead of dense paragraphs.
- Preserve all substantive technical decisions, constraints and security checks when simplifying wording. Do not duplicate the walkthrough in multiple sections.
