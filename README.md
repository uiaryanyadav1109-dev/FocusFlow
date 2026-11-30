# FocusFlow

**FocusFlow** is a local-first, privacy-respecting productivity workspace and paired **Manifest V3 Chrome Extension**. It brings together a deterministic focus timer, task planning, distraction shielding, procedural Web Audio soundscapes, and session analytics in one unified application.

- **Live Web App:** https://focusflow-focusly.vercel.app/
- **Repository:** https://github.com/uiaryanyadav1109-dev/FocusFlow

---

## Key Features (Implemented)

- **Deterministic Focus Timer Engine:** Pomodoro, Deep Flow, Sprint, Ultradian, and custom focus blocks with wall-clock timestamp tracking, pause/resume, reset, 5-minute break cycles, break extensions, and reflection prompts (`src/engine/engine.ts`).
- **Redesigned Command Dashboard & Zen Mode:** Collapsible sidebar, persistent dark/light themes, Hero Focus Timer with circular SVG progress ring, 6 live KPI cards, and fullscreen Zen Mode (`src/dashboard/Dashboard.tsx`, `src/components/DashboardHeroTimer.tsx`).
- **Tasks, Subtasks & Daily Planning:** Task creation, priority levels (`high`, `medium`, `low`), subtasks, due/overdue indicators, in-session checklist & scratchpad, and daily focus planning (`src/components/Tasks.tsx`, `src/components/FocusPlanning.tsx`).
- **Website Blocker (Chrome Extension + Rules):** Domain normalization, subdomain matching, allow/nudge/block rules, temporary whitelist, master toggle, and emergency override (`src/content/index.ts`, `src/components/Rules.tsx`).
- **Procedural Web Audio Mixer:** 6 locally synthesized soundscapes (`rain`, `waves`, `pink`, `brown`, `binaural` 40Hz gamma, `birds`) and mix presets generated via the Web Audio API with zero external audio streams (`src/services/audio.ts`).
- **Analytics, History & Gamification:** 7-day activity chart, 10-week consistency map, day timeline, weekly report, session history, XP ledger, levels, streaks, and milestone achievements (`src/utils/analytics.ts`, `src/utils/gamification.ts`).
- **Public SaaS Website:** Landing page with live audio demo, 8-step interactive walkthrough, FAQ, Help Center, Contact modal, Privacy Policy, Terms of Service, `robots.txt`, and `sitemap.xml` (`src/web/pages/LandingPage.tsx`).
- **Data Portability:** Versioned JSON backup export/import with schema migration (`src/components/DataExport.tsx`).

---

## Architecture & Storage

FocusFlow shares a single TypeScript engine core across two targets:

1. **Web Application / PWA (`index.html`):**
   - Uses `IndexedDBKV` (`focusflow_db` database, `keyval` object store) with `BroadcastChannel` cross-tab sync and a `localStorage` fallback (`WebKV`) in `src/services/storage.ts`.
   - Installable via `public/manifest.webmanifest` and `public/sw.js`.
2. **Chrome Extension — Manifest V3 (`popup.html`, `dashboard.html`, `public/manifest.json`):**
   - Uses `ChromeKV` (`chrome.storage.local`), `chrome.alarms` for reliable background timer wakeups, and `chrome.notifications`.
   - Content script (`src/content/index.ts`) is bundled as an isolated script (`dist/content.js`) via `vite.content.config.ts`.
3. **Test Driver:**
   - Uses `MemoryKV` for deterministic in-memory test runs (`tests/engine.test.ts`).

---

## Supabase & Cloud Sync Status

- **Local-First by Default:** FocusFlow requires no account and stores all data locally in your browser or extension storage.
- **What Is Implemented:**
  - `src/services/supabase.ts` provides a zero-dependency REST client (`authService`) for Supabase email/password sign-up, sign-in, password reset, and sign-out when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (or `VITE_SUPABASE_PUBLISHABLE_KEY`) are configured. When unconfigured, it falls back to local session simulation.
  - `supabase/migrations/20261130000000_init_schema.sql` defines PostgreSQL tables (`profiles`, `user_settings`, `tasks`, `session_records`, `xp_ledger`, `user_achievements`) with Row-Level Security (RLS) policies scoped to `auth.uid()`.
- **What Is Not Yet Complete (Roadmap):**
  - `src/components/CloudSyncManager.tsx` currently triggers a local backup snapshot (`repo.createBackup()`) and simulates the cloud upload delay rather than executing full bidirectional PostgREST table synchronization.
  - Extension Google OAuth (`signInWithGoogleExtension`) is stubbed in `src/services/supabase.ts`, and `identity` permission is not yet added to `public/manifest.json`.

---

## Getting Started

### Prerequisites

- **Node.js 18+** (tested on Node.js 20 / 24)
- **npm** (includes `allowScripts` in `package.json` for `esbuild@0.21.5` and `esbuild@0.28.2` on npm 11+)

### Installation

```bash
git clone https://github.com/uiaryanyadav1109-dev/FocusFlow.git
cd FocusFlow
npm install
```

### Environment Variables (Optional)

Only needed if connecting a Supabase project for authentication:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key-here
```

> Never commit `.env` or `.env.local`, and never place a Supabase `service_role` key in frontend or extension code.

---

## Available Scripts (`package.json`)

| Command | Script | Description |
|---|---|---|
| `npm run dev` | `vite` | Starts the local Vite dev server at `http://localhost:5173`. |
| `npm run build` | `tsc --noEmit && vite build && vite build --config vite.content.config.ts` | Type-checks, builds the web app + extension pages into `dist/`, and bundles `dist/content.js`. |
| `npm test -- --run` | `tsx tests/engine.test.ts` | Runs the 16-stage deterministic timer, blocker, analytics, gamification, and storage test suite. |
| `npm run zip` | `cd dist && zip -r ../focusflow.zip .` | Packages the built `dist/` folder into `focusflow.zip` (requires `zip` CLI). |

---

## Loading the Chrome Extension Locally

1. Build the project first so `dist/` is generated:
   ```bash
   npm run build
   ```
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the **`dist/`** directory in this repository.

> **Manifest Permissions (`public/manifest.json`):** `storage`, `alarms`, and `notifications`. `externally_connectable` currently allows `http://localhost:*/*`, `https://*.focusflow.app/*`, and `https://*.web.app/*`.

---

## Project Structure

```text
focusflow/
├── index.html                        # Web app / PWA entry HTML
├── dashboard.html                    # Extension full-tab dashboard entry HTML
├── popup.html                        # Extension compact popup entry HTML
├── package.json                      # Scripts, dependencies, and esbuild allowScripts
├── tailwind.config.js                # Tailwind theme tokens & font families
├── tsconfig.json                     # TypeScript configuration
├── vite.config.ts                    # Main Vite config (web, popup, dashboard, background)
├── vite.content.config.ts            # Isolated Vite config for dist/content.js
├── public/
│   ├── logo.png                      # Official FocusFlow logo
│   ├── manifest.json                 # Chrome Extension Manifest V3
│   ├── manifest.webmanifest          # PWA Web App Manifest
│   ├── robots.txt                    # Search crawler directives
│   ├── sitemap.xml                   # Canonical sitemap
│   ├── sw.js                         # Offline PWA service worker
│   └── icons/                        # Extension icons (16, 48, 128)
├── supabase/
│   └── migrations/
│       └── 20261130000000_init_schema.sql  # PostgreSQL schema + RLS policies
├── tests/
│   └── engine.test.ts                # 16-stage engine & storage test suite
└── src/
    ├── index.css                     # Design tokens, light/dark CSS vars, animations
    ├── hooks.ts                      # useFocus & useNow hooks
    ├── types/                        # Shared TypeScript interfaces
    ├── engine/                       # Deterministic timer engine & overlay logic
    ├── services/                     # Web Audio mixer, IndexedDB/ChromeKV, Supabase REST
    ├── shared/                       # Shared analytics, gamification, domains, repository
    ├── state/                        # Focus state helpers
    ├── utils/                        # Theme persistence, time formatting, analytics, gamification
    ├── components/                   # Dashboard cards, modals, charts, walkthrough, UI primitives
    ├── dashboard/                    # Main Dashboard & extension options entry
    ├── popup/                        # Extension popup UI
    ├── background/                   # MV3 background service worker
    ├── content/                      # Content script for distraction blocking overlay
    └── web/                          # Web app router & public LandingPage
```

---

## Roadmap

- Complete bidirectional PostgREST data sync in `src/components/CloudSyncManager.tsx` against `supabase/migrations/20261130000000_init_schema.sql`.
- Add `"identity"` permission to `public/manifest.json` and finalize Google OAuth flow for the Chrome Extension.
- Add `https://focusflow-focusly.vercel.app/*` to `externally_connectable.matches` in `public/manifest.json` for direct web-to-extension pairing on the live deployment.

---

## License

See [LICENSE](LICENSE) for license details.
