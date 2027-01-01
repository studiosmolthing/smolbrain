# SmolBrain agent guide

## Purpose
- Learn by building; share concise, practical engineering knowledge and original examples.
- Preserve the existing design and scope. Prefer small, reviewable changes.

## Writing & design
- Follow the **[Smol style guide](https://studiosmolthing.github.io/smolbrain/#styleguide)**: Smol Page Layout, Palette Library, Shortcut Row, Code Block and Numbered Diagram.
- Start with one clear sentence. Use short headings, bullets/sub-bullets, selective **bold keywords** and examples. Avoid long paragraphs, filler and repeated sections.
- Use tables for comparisons, requirements, schema, API contracts and plans. Keep cells short; avoid long paragraphs or nested bullets in tables.
- Use syntax-highlighted, copyable code blocks with a language label; explain what the example does.
- Draw numbered Mermaid diagrams with the pastel palette. Store editable `.mmd` and rendered `.png` together; add numbered explanations and source links.
- Keep grey-blue styling, light/dark themes, responsive pages and accessible labels. Reuse existing components; do not invent another visual language.

## Where to edit
| Content | Source |
| --- | --- |
| Blog post | `blog/posts/<slug>.md` |
| Knowledge/learning note | `learning/<topic>/notes/<slug>.md`; overview in `README.md` |
| Reusable skill | `skills/<skill>/SKILL.md` |
| Writing/diagram/RFC format | `templates/formats/` |
| Website layout, styles, assets | `site/` |
| Published static output | `docs/` (generated; never hand-edit) |

## Content workflow
- “Add post about …”: create one Markdown file in `blog/posts/` using existing front matter and the closest article layout. The builder updates the latest six, Blog index, count, search and offline cache.
- “Add learning about …”: find the best existing topic, update an existing note or create `learning/<topic>/notes/<slug>.md`. Build and verify the generated route; do not manually edit `docs/`.
- Keep private drafts out of this public repository. The public builder currently renders both Draft and Published metadata.
- Blog: one takeaway, context, before/after, approach, simple example/diagram, impact or learning, trade-offs and sources. Preserve the author's voice.
- Learning: explain the pattern, when to use it, a real application to a synthetic service, example, complexity/trade-offs and official references.
- Read existing notes first; extend them rather than duplicating. Link related sections. Generated note pages cover Reading, LeetCode, System design, Design patterns and DevOps; AI/leadership have custom website pages.
- Use `/buddy` for an independent review, `/review` for correctness/quality and `/improve` for a recurring mistake. Keep skill changes narrow and evidence-based.
- Build with `python3 site/build.py --output docs`. Test the changed route, mobile/dark mode, links, search and offline PWA; summarize any unverified checks.

## Privacy & publishing
- Public project identity: StudioSmolthing / CEO. No personal name, employer, internal URLs, screenshots, customer data, confidential metrics, credentials or sensitive metadata.
- Use only synthetic examples and original assets. Analytics must be opt-in; never send search terms or personal data. Verify factual claims, sources and measurements; mark estimates/drafts clearly.
- Scan the diff and assets. Never push, publish, change visibility or deploy without explicit owner approval, including main. Local edits/commits are not publication.
