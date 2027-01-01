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
- To test an update, change a source file and rebuild. Open or resume the app online; a visible tab also checks every minute. Once all required files match the new release, it activates automatically and reloads open tabs once. The last working version remains available if installation fails, and local bookmarks and theme are unchanged.
- Only the static knowledge base is cached. External links, future APIs and authenticated data are not cached. The browser may evict offline storage.
- The flat Lulu icon is cropped from the existing original sprite atlas and scaled with nearest-neighbor filtering.

## Search and optional metrics

Search builds an in-memory index from the generated public pages; it works offline without an external search service. Click Search or press Ctrl/Cmd+K.

For GA4, create a property and Web data stream, disable automatic enhanced measurement, and populate the public measurement ID in `analytics-config.js`. The integration is restricted to the configured production URL. It sends limited cookieless measurements by default, with analytics storage denied; optional analytics cookies require affirmative consent through the footer settings. It records manual virtual page views, search-result click counts (never raw search text), and supported install events. Visitors can disable collection; browser privacy signals are respected. Leave the ID empty to disable telemetry. Do not put credentials or personal information in the repository.

## Tiny CEO motion studio
- Open [Tiny CEO](https://studiosmolthing.github.io/smolbrain/#tiny-ceo) to preview the eight characters and nineteen motions. Select a bird, filter motion cards, tap the floor or choose an action.
- The source lives in `site/assets/tiny-ceo/motion-studio/`. The generated `docs/` copy is deployed by GitHub Pages.
- Sprite WebP atlases and `sprites/v12/manifest.json` come from the canonical Tiny CEO runtime export in SmolServices. Keep filenames, frame maps and timings identical; do not redraw or resize artwork here. Use a new versioned sprite directory for future exports, update the studio's version path, and retain previously published versions while old PWA clients may still request them.
- The studio uses the site's theme and stops drawing when offscreen. Its atlases are loaded only on the project route and cached after the first online visit; ordinary knowledge-base offline readiness does not require this optional art download.
- Run `python3 site/build.py --output docs`, then open the project route on desktop and mobile. Verify all birds, all motion groups, theme and pause controls, search and offline access after an online visit.
