<div align="center">

<img src="./public/logo.png" alt="FocusFlow Logo" width="84" height="84" />

# FocusFlow

**Focus on what matters. Make every session count.**

A local-first productivity workspace, PWA, and Chrome Extension (Manifest V3) for structured focus sessions, smart daily planning, distraction blocking, procedural ambient audio, and privacy-first analytics.

[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.3-61dafb.svg)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646cff.svg)](https://vitejs.dev/)
[![Chrome Extension](https://img.shields.io/badge/Chrome%20Extension-Manifest%20V3-f59e0b.svg)](./public/manifest.json)

[Live Website](https://focusflow-ten-virid.vercel.app/) · [Features](#key-features) · [Getting Started](#getting-started) · [Chrome Extension](#chrome-extension-setup) · [Architecture](#architecture) · [Contributing](#contributing)

</div>

---

## Overview

FocusFlow unifies essential concentration tools into one **offline-capable, local-first** workspace without requiring an account or sending silent telemetry:

- **Plan** daily objectives, priorities, habits, and time blocks.
- **Focus** with wall-clock-accurate Pomodoro, Sprint, Deep Flow, and Ultradian timers plus fullscreen Zen Mode.
- **Protect** attention via the companion Manifest V3 Chrome Extension website blocker and Focus Recovery Mode.
- **Immerse** in zero-download procedural Web Audio soundscapes.
- **Reflect** with real-data analytics, 10-week consistency heatmaps, Focus Journal, and XP/milestone tracking.

---

## Key Features

### Focus & Deep Work
- **Wall-Clock Focus Timer**: Uses `endsAt - Date.now()` timestamps (`src/engine/`) so inactive browser tabs, refreshes, or suspended service workers never cause timer drift.
- **Session Presets**: 15m Sprint, 25m Pomodoro, 50m Deep Flow, 90m Ultradian, or custom durations with break transitions and reflection sign-off.
- **Zen Mode**: Fullscreen distraction-free view with `Escape` exit, box-breathing guidance, ambient audio toggle, and an inline distraction scratchpad (`src/components/ZenMode.tsx`).
- **Focus Recovery Mode**: Non-judgmental reset flow (`Resume`, `2m Reset`, `5m Recovery`, `Switch Task`, `Take Break`) when concentration breaks (`src/components/FocusRecoveryModal.tsx`).

### Tasks, Planning & Habits
- **Task Manager**: Priorities (`high`, `medium`, `low`), deadlines, overdue detection, subtasks, recurring schedules, templates, and one-click Focus launch (`src/components/Tasks.tsx`).
- **Smart Daily Planner & Time Blocking**: Daily workload balance, priority scheduling, and calendar time blocks (`src/components/FocusPlanning.tsx`, `src/components/TimeBlockingCalendar.tsx`).
- **Habit Tracker & Focus Journal**: Daily/weekly habit streaks and check-ins (`src/components/HabitTracker.tsx`), plus a local Focus Journal with optional SHA-256 hashed PIN protection (`src/components/FocusJournal.tsx`).

### Distraction Management & Audio
- **Website Distraction Shield**: Domain blocklists, category rules, temporary whitelist exceptions, and cooldowns enforced across tabs by the Chrome Extension (`src/content/`, `src/background/`).
- **Procedural Ambient Mixer**: 6 synthesized soundscapes (*Rainfall*, *Ocean Waves*, *Pink Noise*, *Deep Brown Noise*, *40Hz Gamma Beats*, *Forest Birds*) generated via Web Audio API with anti-clipping compression and persisted volume/mute preferences (`src/services/audio.ts`).

### Insights, UX & Cross-Device Sync
- **Real-Data Analytics & Gamification**: 7-day trends, 10-week heatmap, distraction analytics, XP ledger, levels, streaks, and achievements derived strictly from logged sessions (`src/utils/analytics.ts`, `src/utils/gamification.ts`).
- **Productivity UX**: Command Palette (`Ctrl+K` / `Cmd+K`), Quick Capture (`Ctrl+Shift+Space`), customizable keyboard shortcuts, 10-category searchable Settings Center, customizable dashboard widgets, live header clock, and Light/Dark/System themes.
- **Optional Cloud Sync**: Offline-first IndexedDB / `chrome.storage.local` storage with optional Supabase Auth & Row-Level Security (RLS) synchronization (`src/services/cloudSync.ts`).

---

## Product Preview

FocusFlow ships both a responsive **Web App / PWA** and a compact **Chrome Extension Popup** (`380px`). You can explore the live interface directly at **[focusflow-ten-virid.vercel.app](https://focusflow-ten-virid.vercel.app/)**.

*(Static screenshots are not bundled in the repository yet; see [Troubleshooting](#troubleshooting) or load the app locally to preview desktop, mobile, and extension views.)*

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript 5.6, Tailwind CSS 3.4, Lucide Icons |
| **Build & Tooling** | Vite 5.4, PostCSS, Autoprefixer, `tsx` |
| **Audio Engine** | Native Web Audio API (`AudioContext`, `DynamicsCompressorNode`, `AnalyserNode`) |
| **Local Storage & PWA** | IndexedDB (`BroadcastChannel`), `localStorage`, Service Worker (`public/sw.js`), Web App Manifest |
| **Browser Extension** | Chrome Extensions Manifest V3 (`storage`, `alarms`, `notifications`) |
| **Optional Cloud Backend** | Supabase Auth & PostgREST with Row-Level Security (`supabase/migrations/`) |
| **Hosting** | Vercel (`https://focusflow-ten-virid.vercel.app/`) |

---

## Architecture

```mermaid
flowchart LR
  User["User (Web / Mobile / Desktop)"] --> WebApp["Web Workspace & PWA\n(src/web/, src/dashboard/)"]
  User --> ExtPopup["Chrome Extension Popup\n(src/popup/)"]
  WebApp --> Client["Engine Client\n(src/services/client.ts)"]
  ExtPopup --> SW["MV3 Service Worker\n(src/background/index.ts)"]
  SW --> Engine["Authoritative Timer & Rules Engine\n(src/engine/engine.ts)"]
  Client --> Engine
  Engine --> LocalKV["Storage Drivers\nIndexedDB / localStorage / chrome.storage.local"]
  WebApp -. "Optional Opt-In Sync" .-> CloudSync["Supabase Auth & PostgREST (RLS)\n(src/services/cloudSync.ts)"]
```

- **Single Authoritative Engine**: Both the Web App and Chrome Extension share the same state engine (`src/engine/`), storage abstraction (`src/services/storage.ts`), and analytics/gamification math (`src/utils/`).
- **Multi-Tab & Extension Sync**: Web tabs synchronize via `BroadcastChannel('focusflow_idb_sync')`; extension surfaces route messages through the Manifest V3 service worker (`chrome.runtime.onMessage` / `onMessageExternal`).

---

## Project Structure

```text
FocusFlow/
├── public/                     # Static assets, icons, manifest.json (MV3), sw.js, theme-init.js
├── src/
│   ├── background/             # Chrome Extension MV3 service worker & message validation
│   ├── components/             # UI primitives, Dashboard widgets, Modals, Settings, Audio
│   ├── content/                # Content script & Shadow DOM distraction overlay
│   ├── dashboard/              # Main workspace shell & lazy-loaded route router
│   ├── engine/                 # Wall-clock timer, blocking rules & intervention engine
│   ├── hooks/                  # React hooks (useFocus, useNow)
│   ├── popup/                  # Chrome Extension popup entrypoint
│   ├── services/               # Storage (IDB/Chrome/Web), repository, audio, Supabase & sync
│   ├── shared/                 # Re-exported modules & domain logic (planner, habits, etc.)
│   ├── state/                  # State helpers
│   ├── types/                  # Centralized TypeScript interfaces & Msg union
│   ├── utils/                  # Analytics, gamification, theme & domain normalization
│   └── web/                    # Landing page, App router & PWA registration
├── supabase/migrations/        # PostgreSQL + RLS migration for optional Cloud Sync
├── tests/                      # Automated unit & integration test suites
├── .env.example                # Public environment variable template
├── package.json                # Dependencies & scripts
├── vite.config.ts              # Multi-entry build (index, dashboard, popup, background)
└── vite.content.config.ts      # Isolated IIFE build for extension content script
```

---

## Getting Started

### Prerequisites

- **Node.js** `18+` (tested on Node `24.x`)
- **npm** (comes with Node.js)
- **Git**

### 1. Clone & Install

```bash
git clone https://github.com/uiaryanyadav1109-dev/FocusFlow.git
cd FocusFlow
npm install
```

### 2. Environment Configuration (Optional)

FocusFlow runs **100% locally** without any environment variables. If you want to enable optional Supabase Authentication and Cloud Sync:

```bash
cp .env.example .env.local
```

Edit `.env.local` with your **public** Supabase project details:

| Variable | Required | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | Optional | Your Supabase project URL (e.g. `https://your-project.supabase.co`). |
| `VITE_SUPABASE_ANON_KEY` | Optional | Public Supabase Anonymous/Publishable key (never use `service_role`). |

> If enabling Cloud Sync on Supabase, run [`supabase/migrations/20261201000000_cloud_sync.sql`](./supabase/migrations/20261201000000_cloud_sync.sql) in your Supabase SQL Editor and add your app URL to **Authentication → URL Configuration → Redirect URLs**.

### 3. Run Locally

```bash
npm run dev
```

Open `http://localhost:5173/` in your browser.

### 4. Production Build

```bash
npm run build
```

This runs TypeScript type-checking (`tsc --noEmit`), builds the web/extension pages into `dist/`, and builds the content script bundle (`dist/content.js`).

---

## Chrome Extension Setup

The FocusFlow Chrome Extension is built from the same repository into `dist/` (it is not currently published on the Chrome Web Store).

1. Run `npm install && npm run build` to generate the `dist/` folder.
2. Open Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select `FocusFlow/dist`.
5. Pin **FocusFlow** to your Chrome toolbar.

> Extension permissions requested in [`public/manifest.json`](./public/manifest.json): `storage`, `alarms`, `notifications` (no `tabs`, `history`, or `cookies` permissions).

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server (`http://localhost:5173/`) |
| `npm run build` | Run `tsc --noEmit`, build web + extension bundles, and build `content.js` |
| `npm test` | Run core timer & state engine tests (`tsx tests/engine.test.ts`) |
| `npm run zip` | Package `dist/` into `focusflow.zip` (Unix `zip` utility) |

---

## Testing

Run the core engine test suite and feature/reliability suites with `tsx`:

```bash
npm test
npx tsx tests/reliability.test.ts
npx tsx tests/features.test.ts
npx tsx tests/signature.test.ts
npx tsx tests/advanced.test.ts
npx tsx tests/ecosystem.test.ts
npx tsx tests/final.test.ts
npx tsx tests/final_audit.test.ts
```

---

## Data, Security & Privacy

- **Local-First Storage**: Tasks, focus history, habits, journal entries, and settings are stored locally in IndexedDB, `localStorage`, or `chrome.storage.local`.
- **No Silent Tracking**: No third-party ad trackers or silent browsing history collection.
- **Data Portability**: Full JSON backup export/restore with schema validation (`src/shared/portability.ts`) and CSV export in **Settings → Data Management**.
- **Documentation**:
  - [Security Policy](./SECURITY.md)
  - [Privacy Policy & Architecture](./PRIVACY.md)
  - [Security Audit Report](./SECURITY_AUDIT_REPORT.md)
  - [Sync Audit Report](./SYNC_AUDIT_REPORT.md)
  - [Release Readiness Report](./RELEASE_READINESS_REPORT.md)

---

## Troubleshooting

- **Stale route/chunk errors after a deployment**: Hard-refresh (`Ctrl+Shift+R`) once so the updated Service Worker (`focusflow-pwa-v3` in `public/sw.js`) replaces older cached entry bundles.
- **Chrome extension CSP error after editing HTML**: Ensure scripts in `index.html`, `dashboard.html`, and `popup.html` are external (`./theme-init.js`), rebuild with `npm run build`, then click **Clear all** and **Reload** in `chrome://extensions`.
- **Supabase Sign-In / OAuth not connecting**: Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set in `.env.local` (or Vercel Environment Variables) and your site URL is whitelisted in Supabase Auth Redirect URLs.

---

## Roadmap

- [x] Wall-clock focus timer, breaks, and Zen Mode
- [x] Task manager, Smart Daily Planner, Time Blocking, and Habit Tracker
- [x] Manifest V3 Chrome Extension with website blocking & popup sync
- [x] Web Audio API multi-track ambient sound mixer
- [x] Real-data analytics, 10-week heatmap, XP ledger, and achievements
- [x] Optional Supabase Cloud Sync with RLS & conflict resolution
- [x] Consolidated 10-category Settings Center & Launch Readiness Checklist
- [ ] Chrome Web Store publication
- [ ] Automated end-to-end Playwright browser test suite

---

## Contributing

Contributions are welcome!

1. Fork the repository.
2. Create a feature branch:
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. Make your changes and verify `npm run build` and relevant `tests/*.test.ts` pass.
4. Commit your changes and open a Pull Request against `main`.

Please report bugs or feature requests via [GitHub Issues](https://github.com/uiaryanyadav1109-dev/FocusFlow/issues).

---

## License

Licensed under the [MIT License](./LICENSE) — Copyright (c) 2026 Aryan Yadav.
