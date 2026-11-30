# FocusFlow — Chrome Extension (Manifest V3)

A gentle, context-aware focus companion. Set an objective, and when you open a watched site mid-session you get a kind check-in instead of a hard block.

**Stack:** Vite · React 18 · TypeScript · Tailwind 3 · lucide-react. No backend: everything lives in `chrome.storage.local`.

## Build and load

```bash
npm install
npm run build        # typecheck + build popup/dashboard/background, then the content script (IIFE)
```

Then open `chrome://extensions`, enable Developer mode, click **Load unpacked**, and choose the `dist/` folder.
On first install the dashboard opens automatically.

`npm run dev` serves the dashboard as a plain web app at `/dashboard.html` (localStorage instead of `chrome.storage`, no real tabs). `npm test` runs the engine tests.

## Try the whole flow

1. Dashboard → **Focus**: enter an objective, pick duration, tag and sensitivity, **Start**.
2. In the **Distraction simulator**, press the `youtube.com` chip. The check-in appears. Or just open youtube.com in a real tab.
3. Try each answer: **Get Back on Track** (counted as heeded), **Yes, this is relevant** (site allowed for 5–10 min), **I need a 5-minute break** (timer pauses).
4. **Goal complete** (or End early → "Did you finish?"), then open **Analytics**. Your session appears next to the seeded sample data (clear it with the button there).

## Layout

```
src/shared/      types, storage (KV), repository (swappable data layer), engine (all session logic), overlay (shadow-DOM nudge), analytics, mock data
src/background/  service worker: message router + alarms
src/content/     content script: asks the worker "is this site a distraction right now?" and renders the overlay
src/popup/       compact start / active-session view
src/dashboard/   full dashboard: Focus, Analytics, Watchlist, Pro
```

The worker is the single writer for session state; popup/dashboard send messages (`START`, `PAUSE`, `CHOICE`, …) and re-render from storage changes. Timers are stored as timestamps and re-checked by `chrome.alarms` and the UI, so they survive the service worker sleeping.

## Notes

- **Privacy:** hostnames are matched locally; nothing is sent anywhere. The content script runs on all http(s) pages because that's what lets it check the current site.
- **"Get Back on Track"** moves that tab to a new tab page. "Time protected" is an estimate (~5 min per heeded check-in) and labelled as such.
- **Supabase later:** implement the `FocusRepository` interface in `src/shared/repository.ts` (suggested schema is in the comment there) and call `setRepository(...)`.
- **Pro:** the banner and page are a teaser only; there is no checkout or sync.
