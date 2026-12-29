# SmolBrain

A little space for what my smol brain learns, builds and wonders about.

**Website:** [studiosmolthing.github.io/smolbrain](https://studiosmolthing.github.io/smolbrain/)

[![SmolBrain homepage](assets/smolbrain-homepage.webp)](https://studiosmolthing.github.io/smolbrain/)

## Structure

| Folder | Purpose |
| --- | --- |
| `blog/` | Blog articles and drafts |
| `learning/` | Reading, algorithms, system design, patterns, AI, leadership and DevOps |
| `skills/` | Reusable AI skills |
| `templates/` | Engineering and planning templates |
| `examples/` | Applied examples and runnable exercises |
| `site/` | Website source and static site builder |
| `docs/` | Generated GitHub Pages website |

## Development

No local setup is needed to browse the website. To regenerate the published static files after changing the site source, run:

```sh
python3 site/build.py --output docs
```

GitHub Pages serves the generated `docs/` directory.

## Install & use offline

Open the website on your phone or desktop and choose **Install app**, or use Safari's **Share → Add to Home Screen** on iPhone/iPad. Open the app online once and wait for **Offline ready**. Learning notes, templates and other static content will then work without a network connection, subject to browser storage retention. External links and future live services still require internet access.
