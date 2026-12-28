# SmolBrain

A knowledge base for learning by building: reading notes, engineering patterns, small exercises and reusable workflows.

## Structure

| Folder | Purpose |
| --- | --- |
| `learning/` | Reading, algorithms, system design, patterns, AI, leadership and DevOps |
| `skills/` | Canonical, reusable AI workflows |
| `templates/` | Lightweight writing and planning formats |
| `examples/` | Applied examples and runnable exercises as they are developed |
| `site/` | Styles, navigation and static site builder |

## Local knowledge site

Python 3.10+; no third-party dependencies.

```sh
python3 site/build.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory .site
```

Open http://127.0.0.1:8000. Edit a section's README and rerun the builder. Stop the server with Ctrl+C. The generated `.site/` folder is ignored. The tracked `docs/` directory is generated for GitHub Pages. Refresh it with `python3 site/build.py --output docs` before a reviewed deployment. GitHub Pages must be configured to serve the `main` branch from `/docs`.

## Workflow

Read → take a note → practice → build an example → explain the trade-offs → improve the workflow.

The companion SmolPlayground repository contains experiments and products; no private career data or employer-specific artifacts belong here.
