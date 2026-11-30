# FocusFlow

**Plan meaningful work. Protect your attention. Enter deep focus.**

FocusFlow is a local-first productivity and focus workspace designed to help students, developers, and professionals organize their work, reduce digital distractions, build consistent habits, and improve concentration.

It combines a web-based productivity dashboard (installable as a PWA) with a companion **Chrome Extension (Manifest V3)**, bringing task management, focus sessions, distraction blocking, procedural ambient soundscapes, and productivity insights into one unified experience.

Instead of switching between multiple applications, FocusFlow follows a simple workflow:

**Plan → Focus → Protect → Immerse → Reflect**

---

## Live Links

- **Website:** [FocusFlow Live](https://focusflow-focusly.vercel.app/)
- **GitHub Repository:** [uiaryanyadav1109-dev/FocusFlow](https://github.com/uiaryanyadav1109-dev/FocusFlow)
- **Chrome Extension:** Implemented in-repo (`dist/` via `npm run build`, loadable unpacked in Chrome; Chrome Web Store publication planned)

---

## The Problem

In today's digital environment, staying focused has become increasingly difficult. Students, developers, and professionals face constant interruptions from social media, notifications, entertainment websites, and fragmented workflows.

Productivity tools are often scattered across separate applications:
- One application for tasks.
- Another for timers.
- Another for blocking websites.
- Another for music or ambient sounds (often YouTube/streaming tabs that become distractions themselves).
- Another for tracking productivity.

Switching between these tools creates unnecessary friction and makes it harder to build consistent habits.

---

## Our Solution

FocusFlow brings essential productivity tools together into one **local-first, zero-telemetry** workspace. Users can organize tasks, plan daily focus blocks, start timestamp-accurate focus sessions, block distracting websites via the companion Chrome Extension, mask noise with locally synthesized Web Audio soundscapes, and review real session analytics over time.

---

## Features

### 1. Focus Timer
A deterministic focus timer built around wall-clock timestamps (`endsAt - Date.now()` with clock-skew safety) so inactive browser tabs or suspended extension workers never lose progress.
- Customizable durations and session presets
- Start, pause, resume, reset, 5-minute break, and reflection completion workflow
- Task-linked focus sessions and session history logging

| Preset | Duration | Purpose |
|---|---|---|
| **Sprint** | 15 minutes | Quick tasks and short bursts |
| **Pomodoro** | 25 minutes | Structured productivity sessions |
| **Deep Flow** | 50 minutes | Extended concentration |
| **Ultradian** | 90 minutes | Deep work cycles |
| **Custom** | User-defined | Personalized sessions |

### 2. Task Management
- Create, edit, and delete tasks with priority levels (`high`, `medium`, `low`)
- Break larger tasks into subtasks and track completion progress
- Due date and overdue indicators, filters (`All`, `Pending`, `Completed`, `High Priority`)
- One-click **Focus** launch directly from pending tasks

### 3. Zen Mode
A distraction-free fullscreen focus mode featuring a large readable timer, breathing guidance, session status, and minimal controls.

### 4. Website Distraction Blocking
Powered by the companion Chrome Extension (`src/content/index.ts`, `src/background/index.ts`) and configurable in `src/components/Rules.tsx`:
- Custom domain blocklist with subdomain normalization (e.g., `m.youtube.com`, `www.reddit.com`)
- Category-based rules and allow / nudge / block actions
- Temporary whitelist exceptions, master toggle, and emergency override

> Website blocking across unrelated browser tabs requires the Chrome Extension. The standalone web app manages rules and local focus sessions.

### 5. Ambient Soundscapes (Web Audio API)
6 locally synthesized procedural soundtracks generated directly in the browser with zero external audio streams (`src/services/audio.ts`):
- **Rainfall**, **Ocean Waves**, **Pink Noise**, **Deep Brown Noise**, **40Hz Gamma Binaural Beats**, and **Forest Birds**
- Multi-track volume mixing, mix presets (*Rainy Study*, *Deep Focus*, *Ocean Calm*, *Night Coding*, *Quiet Library*), and real-time audio visualization

### 6. Distraction Scratchpad
Capture stray thoughts or sudden ideas mid-session without switching tabs (`src/components/Scratchpad.tsx`), and convert them into tasks later.

### 7. Productivity Analytics & Session History
Calculated strictly from real logged sessions (`src/utils/analytics.ts`):
- Total focus time, completed sessions, completion rate, and average duration
- 7-day activity chart with daily goal comparison (`src/components/WeeklyActivityChart.tsx`)
- 10-week consistency map, day timeline, weekly report, and full session history

### 8. Gamification & Progress Tracking
- XP ledger tied to actual focus minutes, completed sessions, and resisted distractions (`src/utils/gamification.ts`)
- Productivity ranks/levels, daily streaks, personal bests, and milestone achievements

### 9. Data Export & Personalization
- **Export / Import (`src/components/DataExport.tsx`):** Full **JSON** backup export/import with schema migration (`V1 → V2`) and **CSV** export for spreadsheets.
- **Themes, Branding & Cursor:** Zero-flash **Dark Mode** and **Light Mode** (`src/utils/theme.ts`, `src/index.css`), centralized `BrandLogo` and `SplashLoader`, scroll-aware `PublicNavbar`, and a desktop-only custom emerald `FocusCursor` (`src/components/FocusCursor.tsx`).

---

## Product Ecosystem

| Component | Role | Entry Points |
|---|---|---|
| **FocusFlow Web App / PWA** | Public landing page, 8-step interactive walkthrough, full dashboard, tasks, analytics, mixer, settings | `index.html`, `src/web/`, `src/dashboard/` |
| **FocusFlow Chrome Extension (MV3)** | Compact popup timer, background `chrome.alarms` service worker, content-script website blocker, options dashboard | `popup.html`, `dashboard.html`, `public/manifest.json`, `src/background/`, `src/content/` |

---

## How It Works

1. **Plan Your Work:** Add tasks, set priorities, and break objectives into subtasks.
2. **Choose Your Focus Session:** Pick a preset (`15m`, `25m`, `50m`, `90m`) or set a custom duration and goal.
3. **Protect Your Attention:** Enable distraction blocking rules in the Chrome Extension.
4. **Create Your Focus Environment:** Toggle procedural ambient soundscapes or enter fullscreen Zen Mode.
5. **Focus on One Task:** Track live progress with pause/resume/break resilience.
6. **Reflect on Your Progress:** Log completion, earn XP, maintain streaks, and review weekly analytics.

---

## Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React 18, TypeScript, Vite 5 | Component UI, type safety, dual-target bundling |
| **Styling & Icons** | Tailwind CSS, Custom CSS Variables, Lucide React | Responsive dark/light theme system, custom SVG charts & ring |
| **Audio** | Web Audio API | Procedural noise/binaural synthesis and audio visualization |
| **Browser Extension** | Chrome Extension Manifest V3 | Service worker (`chrome.alarms`, `chrome.notifications`), popup, content script |
| **Storage & Export** | IndexedDB (`focusflow_db`), `chrome.storage.local`, `localStorage`, JSON, CSV | Local-first persistence, cross-tab `BroadcastChannel` sync, data portability |
| **Optional Auth & Schema** | Native Supabase REST Client, PostgreSQL RLS (`supabase/migrations/`) | Optional email/password auth; full bidirectional cloud sync in progress |
| **Deployment** | Git, GitHub, Vercel | Version control and web application hosting |

---

## Privacy & Data Ownership

FocusFlow is **local-first and zero-telemetry** by default:
- No forced accounts, no Google Analytics, and no third-party tracking scripts.
- Web app data is stored locally in **IndexedDB** (`focusflow_db`), and extension data is stored in **`chrome.storage.local`**.
- **Supabase Cloud Integration:** `src/services/supabase.ts` implements Supabase Auth REST endpoints and `supabase/migrations/20261130000000_init_schema.sql` defines Row-Level Security (RLS) tables. Full bidirectional PostgREST table synchronization in `src/components/CloudSyncManager.tsx` is currently on the roadmap.

---

## Getting Started

### Prerequisites

- **Node.js 18+** (tested on Node.js 20 / 24)
- **npm** (includes `allowScripts` in `package.json` for `esbuild@0.21.5` and `esbuild@0.28.2`)
- **Git** and a Chromium-based browser (for extension testing)

### Installation & Local Development

```bash
git clone https://github.com/uiaryanyadav1109-dev/FocusFlow.git
cd FocusFlow
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Optional Environment Variables

If connecting Supabase Auth:

```bash
cp .env.example .env.local
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local`. Never commit `.env` or `.env.local`, and never expose a `service_role` key in client code.

### Available Scripts (`package.json`)

| Script | Command | Description |
|---|---|---|
| `npm run dev` | `vite` | Starts the Vite development server. |
| `npm run build` | `tsc --noEmit && vite build && vite build --config vite.content.config.ts` | Runs TypeScript checks, builds web & extension targets into `dist/`, and bundles `dist/content.js`. |
| `npm test -- --run` | `tsx tests/engine.test.ts` | Runs the 16-stage timer, blocker, analytics, gamification, and storage test suite. |
| `npm run zip` | `cd dist && zip -r ../focusflow.zip .` | Packages `dist/` into `focusflow.zip` (requires `zip` CLI). |

To preview the production build locally:

```bash
npx vite preview
```

---

## Chrome Extension Setup

1. Build the extension bundle:
   ```bash
   npm run build
   ```
2. Open Chrome and go to `chrome://extensions/`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the **`dist/`** directory in this repository.
5. Pin FocusFlow to your toolbar to use the popup timer and website blocker.

---

## Project Structure

```text
focusflow/
├── index.html                        # Web app / PWA entry
├── dashboard.html                    # Extension options / full-tab dashboard entry
├── popup.html                        # Extension compact popup entry
├── package.json                      # Dependencies, scripts, and esbuild allowScripts
├── tailwind.config.js                # Tailwind theme tokens & typography
├── tsconfig.json                     # TypeScript configuration
├── vite.config.ts                    # Main Vite build (web, popup, dashboard, background)
├── vite.content.config.ts            # Isolated build for dist/content.js
├── public/
│   ├── logo.png                      # Official FocusFlow logo
│   ├── favicon.ico                   # Browser tab favicon
│   ├── manifest.json                 # Chrome Extension Manifest V3
│   ├── manifest.webmanifest          # PWA Web App Manifest
│   ├── robots.txt                    # Search crawler directives
│   ├── sitemap.xml                   # Canonical sitemap
│   ├── sw.js                         # Offline PWA service worker
│   └── icons/                        # PNG icons (16, 32, 48, 128, 180, 192, 512)
├── supabase/
│   └── migrations/
│       └── 20261130000000_init_schema.sql  # PostgreSQL schema + RLS policies
├── tests/
│   └── engine.test.ts                # 16-stage engine & storage test suite
└── src/
    ├── index.css                     # CSS variables, dark/light theme rules, animations
    ├── hooks.ts                      # useFocus & useNow reactive hooks
    ├── types/                        # Shared TypeScript interfaces
    ├── engine/                       # Deterministic timer engine & overlay logic
    ├── services/                     # Web Audio mixer, IndexedDB/ChromeKV, Supabase REST
    ├── shared/                       # Shared analytics, gamification, domains, repository
    ├── state/                        # Focus state helpers
    ├── utils/                        # Theme persistence, time formatting, analytics, gamification
    ├── components/                   # BrandLogo, SplashLoader, FocusCursor, PublicNavbar, Dashboard cards, modals, UI
    ├── dashboard/                    # Main Dashboard & extension options entry
    ├── popup/                        # Extension popup UI
    ├── background/                   # MV3 background service worker
    ├── content/                      # Content script for distraction blocking
    └── web/                          # Web app router & public LandingPage
```

---

## Testing & Quality

Run the TypeScript compiler, full 16-stage engine test suite, and production build:

```bash
npx tsc --noEmit
npm test -- --run
npm run build
```

Test coverage in `tests/engine.test.ts` includes domain normalization, concurrency guards, pause/resume/reset, suspension expiry recovery, clock-skew bounds, scratchpad persistence, distraction blocking, audio/analytics/gamification math, backup/restore migration, and IndexedDB storage contracts.

---

## Roadmap

### Completed
- Core focus timer engine, presets, break cycles, and reflection flow
- Complete frontend & dashboard redesign with collapsible sidebar and persistent dark/light themes
- Task management, subtasks, scratchpad, and daily planning
- Procedural Web Audio mixer, Zen Mode, analytics, consistency map, and JSON/CSV export
- Public SaaS landing page, walkthrough, FAQ, Help Center, legal modals, and Vercel deployment

### Planned / In Progress
- Full bidirectional PostgREST cloud synchronization in `src/components/CloudSyncManager.tsx`
- Extension Google OAuth (`identity` permission in `public/manifest.json`)
- Add `https://focusflow-focusly.vercel.app/*` to `externally_connectable.matches` in `public/manifest.json`
- Chrome Web Store publication
- Calendar integration and smart scheduling

---

## Contributing

Contributions, bug reports, and feature suggestions are welcome via [GitHub Issues](https://github.com/uiaryanyadav1109-dev/FocusFlow/issues) or Pull Requests:

1. Fork the repository and create a feature branch.
2. Test your changes (`npx tsc --noEmit`, `npm test -- --run`, `npm run build`).
3. Ensure no secrets, `.env` files, or fabricated metrics are introduced.
4. Open a pull request with a clear summary of your changes.

---

## License

Licensed under the **MIT License** — see [LICENSE](LICENSE) for full details.

---

<p align="center">
  <strong>FocusFlow</strong><br/>
  Plan meaningful work. Protect your attention. Enter deep focus.
</p>
