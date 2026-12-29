# Static site

The site is built from `index.template.html`, the shared stylesheet, the script, original static assets and learning notes.

Python 3.10+; no third-party dependencies.

- `python3 site/build.py` builds the ignored local `.site/` directory.
- `python3 site/build.py --output docs` refreshes the committed GitHub Pages artifact.
- Serve either directory with `python3 -m http.server 8000 --bind 127.0.0.1 --directory .site`.

All page routes are hash routes, so they work under a GitHub Pages project path without a server. No sign-in, telemetry or backend is required. Draft article outlines and app concepts are visibly labelled as drafts/in progress.

## Progressive web app

The browser installs `manifest.webmanifest` and uses the generated `sw.js` to cache the public static site. `build.py` hashes the generated content, assets and service worker template for cache versions. Rebuild before deployment; no separate PWA build is needed.

- Open online once until **Offline ready**, then enable offline mode in browser developer tools and reload. Navigate to a learning note and back; images, theme and code blocks should still work.
- To test an update, change a source file and rebuild. An **Update app** button appears when the next cache is ready; clicking it activates the new version.
- Only the static knowledge base is cached. External links, future APIs and authenticated data are not cached. The browser may evict offline storage.
- The flat Lulu icon is cropped from the existing original sprite atlas and scaled with nearest-neighbor filtering.

## Search and optional metrics

Search builds an in-memory index from the generated public pages; it works offline without an external search service. Click Search or press Ctrl/Cmd+K.

For GA4, create a property and Web data stream, disable automatic enhanced measurement, and populate the public measurement ID in `analytics-config.js`. The integration is restricted to the configured production URL. It sends limited cookieless measurements by default, with analytics storage denied; optional analytics cookies require affirmative consent through the footer settings. It records manual virtual page views, search-result click counts (never raw search text), and supported install events. Visitors can disable collection; browser privacy signals are respected. Leave the ID empty to disable telemetry. Do not put credentials or personal information in the repository.
