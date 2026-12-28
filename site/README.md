# Static site

The site is built from `index.template.html`, the shared stylesheet, the script, original static assets and learning notes.

Python 3.10+; no third-party dependencies.

- `python3 site/build.py` builds the ignored local `.site/` directory.
- `python3 site/build.py --output docs` refreshes the committed GitHub Pages artifact.
- Serve either directory with `python3 -m http.server 8000 --bind 127.0.0.1 --directory .site`.

All page routes are hash routes, so they work under a GitHub Pages project path without a server. No sign-in, telemetry or backend is required. Draft article outlines and app concepts are visibly labelled as drafts/in progress.
