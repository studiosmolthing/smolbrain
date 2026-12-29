# Progressive Web Apps (PWA)

Install a website as an app, cache public content for offline reading, and update it without an app store.

## Overview
| Component | Responsibility |
| --- | --- |
| Manifest | App name, Lulu icon, start URL, scope |
| Service worker | Intercept requests and manage cached versions |
| Cache Storage | Store public HTML, CSS, JS and images |
| Local storage / IndexedDB | Store device-local settings, bookmarks and progress |
| HTTPS | Secure context for PWA capabilities |

## Sequence
![PWA installation, offline launch and update](assets/diagrams/pwa-flow.png)

**Figure 1** · [Mermaid source](assets/diagrams/pwa-flow.mmd)

- **1–4 Online:** the browser registers a worker; it downloads a complete set of public files into Cache Storage.
- **5–7 Offline:** the worker intercepts navigation; the saved app renders without a network.
- **8–12 Update:** cache the new version before activation. Reload after the user accepts; discard the old cache.

## Features
| Feature | SmolBrain |
| --- | --- |
| Install / flat Lulu icon / standalone | Implemented |
| Offline notes / versioned cache / updates | Implemented |
| Theme / offline search | Implemented |
| Bookmarks / progress | Proposed |
| GA4 metrics | Configured; deployment pending |
| Share / shortcuts / badges / file handling | Optional |
| Web Push / background sync | Optional; browser dependent |

## Implementation
### 1. Manifest — app identity
- Set name, icons, standalone display and scope relative to the project path. Link manifest and Apple touch icon from HTML.
- Code: [manifest.webmanifest](https://github.com/studiosmolthing/smolbrain/blob/main/site/manifest.webmanifest) · [index template](https://github.com/studiosmolthing/smolbrain/blob/main/site/index.template.html) · [Manifest documentation](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest).

### 2. Register and install the service worker
- Register only on secure origins. On first online visit, precache the known public asset list. A failed download must not replace the working cache.
- Code: [pwa.js](https://github.com/studiosmolthing/smolbrain/blob/main/site/pwa.js) · [Service worker guide](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers).

```javascript
await navigator.serviceWorker.register("./sw.js", {
  scope: "./",
  updateViaCache: "none"
});
```

### 3. Serve offline and update
- Intercept only GET requests to known static resources under the application's scope. Use the current version cache; do not cache private APIs or external sites.
- Build hashes the public files and worker template. A new version waits until the user accepts the update; activate, remove stale caches, reload.
- Code: [sw.template.js](https://github.com/studiosmolthing/smolbrain/blob/main/site/sw.template.js) · [build.py](https://github.com/studiosmolthing/smolbrain/blob/main/site/build.py) · [CacheStorage](https://developer.mozilla.org/en-US/docs/Web/API/CacheStorage).

### 4. Search offline
- The static page already contains all public notes. Build an in-memory index of note titles and body text; match every search word and favour title matches.
- Search returns page links and descriptions. No search API, external index or raw query tracking is needed. Larger collections can generate a separate index at build time.
- Code: [search.js](https://github.com/studiosmolthing/smolbrain/blob/main/site/search.js).

### 5. Test
- Install online; wait for **Offline ready**. Disable network and reload; verify search, diagrams and note navigation.
- Rebuild a changed note, accept the update and verify the old cache is removed.
- Check home-screen installation on iPhone, responsive layout and light/dark mode.

## Bookmarks and progress
| Feature | Data / logic |
| --- | --- |
| Search | Public in-memory index (implemented) |
| Bookmark | Store stable article IDs; toggle Saved (proposed) |
| Progress | Save last section or explicit read flag (proposed) |

- [localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) for small data; [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) for larger records.
- No account needed. Data is browser-local and can be evicted; scrolling is not proof of reading.

## Metrics & notifications
| Metric | Setup |
| --- | --- |
| Page views / visits | GA4 virtual page_view per public note route |
| Search engagement | Search result click count only; no query |
| Installs | Supported browser appinstalled event; partial coverage |
| Read completion | Explicit Mark as read event (future) |
| New-post notifications | Opt-in Web Push; trusted sender/backend |

### Analytics setup
- Create GA4 property and Web data stream, then copy its public **G- measurement ID** into [analytics-config.js](https://github.com/studiosmolthing/smolbrain/blob/main/site/analytics-config.js).
- Disable automatic enhanced measurement for this manual SPA setup. [GA4 SPA documentation](https://developers.google.com/analytics/devguides/collection/ga4/single-page-applications).
- [analytics.js](https://github.com/studiosmolthing/smolbrain/blob/main/site/analytics.js) loads Google on the configured production URL, with analytics storage denied by default (limited cookieless measurements). Count each valid page route once; use sanitized public IDs, no raw typed queries. Analytics cookies require affirmative consent; visitors can turn metrics off.
- DebugView/Realtime: verify events and consent behaviour after the site is published. [Consent mode](https://developers.google.com/tag-platform/security/concepts/consent-mode). Cookieless measurement is limited, and full user/session counts may be unavailable.

### Notifications
- [Web Push](https://developer.mozilla.org/en-US/docs/Web/API/Push_API) needs a subscription and trusted sender/backend. Opt-in; not two-way communication.
- [iPhone support](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/). Visitors must add the app to their Home Screen and grant permission by a direct action.
- For basic anonymous aggregate visitor reporting, [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/about/) is another option.

## Takeaways
- No server needed to install or read a static PWA; first open online.
- Browser storage can be evicted. Live services and external links still require internet.
- Track aggregate metrics only; do not infer named reader identities.
