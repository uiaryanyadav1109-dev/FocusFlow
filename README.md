<div align="center">

<a href="https://focusflow-focusly.vercel.app/">
  <img src="./assets/readme/focusflow-banner.svg" alt="FocusFlow — Make Every Moment Count" width="880" />
</a>

<br />

<img src="./assets/readme/typing-tagline.svg" alt="Focus better. Manage your time. Track your progress. Build better habits. Stay productive with FocusFlow." width="680" />

<p>
  <strong>A local-first productivity ecosystem, PWA, and Manifest V3 Chrome Extension</strong><br />
  unifying wall-clock focus timers, task &amp; project management, time blocking, procedural ambient audio, distraction shielding, and optional cloud sync.
</p>

<p>
  <a href="https://github.com/uiaryanyadav1109-dev/FocusFlow/actions/workflows/ci.yml"><img src="https://github.com/uiaryanyadav1109-dev/FocusFlow/actions/workflows/ci.yml/badge.svg" alt="FocusFlow CI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-c5a46d.svg?style=flat-square" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/TypeScript-5.6-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.6" />
  <img src="https://img.shields.io/badge/React-18.3-191919?style=flat-square&logo=react&logoColor=61dafb" alt="React 18.3" />
  <img src="https://img.shields.io/badge/Vite-5.4-191919?style=flat-square&logo=vite&logoColor=ffd62e" alt="Vite 5.4" />
  <img src="https://img.shields.io/badge/Chrome-Manifest%20V3-191919?style=flat-square&logo=googlechrome&logoColor=white" alt="Chrome Manifest V3" />
</p>

<p>
  <a href="https://focusflow-focusly.vercel.app/"><strong>Live Website</strong></a> ·
  <a href="#feature-showcase"><strong>Features</strong></a> ·
  <a href="#product-demonstrations"><strong>Product Views</strong></a> ·
  <a href="#architecture"><strong>Architecture</strong></a> ·
  <a href="#installation--setup"><strong>Setup</strong></a> ·
  <a href="#chrome-extension"><strong>Extension</strong></a> ·
  <a href="https://focusflow-focusly.vercel.app/privacy-policy"><strong>Privacy</strong></a> ·
  <a href="https://focusflow-focusly.vercel.app/terms-of-service"><strong>Terms</strong></a>
</p>

</div>

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="880" />
</p>

## Overview

Modern knowledge work fragments attention across separate timer apps, to-do lists, calendars, music players, and browser blockers. **FocusFlow** brings them together into one calm, **offline-capable, local-first** workspace.

- **Built for makers, students, and deep-work professionals** who want zero-friction focus sessions without mandatory sign-ups or noisy telemetry.
- **Instant local persistence**: Runs out of the box in Guest Mode using `IndexedDB` and `localStorage`.
- **Optional cross-device sync**: Connect an account via Email/Password or Google Sign-In (Supabase Auth + PostgreSQL Row Level Security) whenever you want cloud backup.

---

## Feature Showcase

### Focus Management
- **Wall-Clock Focus Timer**: Uses `endsAt - Date.now()` timestamps (`src/engine/`) so inactive tabs, refreshes, or suspended service workers never cause timer drift. Includes `15m Sprint`, `25m Pomodoro`, `50m Deep Flow`, `90m Ultradian`, and custom presets.
- **Zen Mode & Focus Recovery**: Fullscreen distraction-free mode (`src/components/ZenMode.tsx`) with `Escape` exit, breathing guidance, and non-judgmental recovery flows (`src/components/FocusRecoveryModal.tsx`).
- **Offline Ambient Audio Studio**: Six procedural Web Audio soundscapes (*Rainfall*, *Ocean Waves*, *Pink Noise*, *Deep Brown Noise*, *40Hz Gamma Beats*, *Forest Birds*) synthesized locally with zero streaming (`src/services/audio.ts`).

### Task Management
- **Tasks, Subtasks & Kanban**: Create tasks with priorities (`high`, `medium`, `low`), deadlines, recurring schedules, templates, List/Kanban views, CSV/JSON import, and one-click timer launch (`src/components/Tasks.tsx`).
- **Planning, Time Blocking & Habits**: Daily Planner, Time Blocking Calendar, Projects Manager, Habit Tracker, Quick Capture Inbox (`Ctrl+Shift+Space`), and an inline Distraction Scratchpad.
- **Focus Journal**: Private local journal with optional SHA-256 hashed PIN lock (`src/components/FocusJournal.tsx`).

### Productivity Tracking
- **Honest Analytics**: 7-day trends, 10-week consistency heatmap, Day Timeline, Weekly Reports, and Distraction Analytics calculated strictly from logged sessions (`src/utils/analytics.ts`).
- **XP, Streaks & Achievements**: Earned experience points, streaks, and milestone badges (`src/utils/gamification.ts`).

### Distraction Control
- **Website Blocker**: Domain/subdomain blocklists, schedules, and `gentle`, `moderate`, or `strict` intervention modes (`src/components/Rules.tsx`).
- **Manifest V3 Chrome Extension**: Popup timer synced via Chrome Alarms, active-tab blocking, right-click context menu shortcuts, desktop notifications, and web app pairing (`src/background/index.ts`).

### Personalization & Data
- **Themes & Workspace Layout**: Obsidian Dark, Clean Light, and System themes, accent colors, customizable dashboard widgets, Global Search (`Ctrl+K`), and branded `404` / `500` / network / auth error recovery (`src/components/ErrorStateView.tsx`).
- **Accounts, Export & Deletion**: Optional Email/Password and Google Sign-In, full JSON/CSV export, and self-service permanent account deletion.

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="880" />
</p>

## Product Demonstrations

Explore the live interactive workspace at **[focusflow-focusly.vercel.app](https://focusflow-focusly.vercel.app/)** (no account required).

| View | Route / Entry | Implementation |
|---|---|---|
| **Main Dashboard** | [`/#app/overview`](https://focusflow-focusly.vercel.app/#app/overview) | Customizable widgets, live greeting, today's tasks & activity (`src/dashboard/Dashboard.tsx`) |
| **Focus Timer & Zen Mode** | [`/#app/session`](https://focusflow-focusly.vercel.app/#app/session) | Timestamp-accurate countdown ring, presets & fullscreen Zen Mode (`src/components/ActiveSession.tsx`) |
| **Task Manager** | [`/#app/tasks`](https://focusflow-focusly.vercel.app/#app/tasks) | List & Kanban views, subtasks, priorities & CSV/JSON import (`src/components/Tasks.tsx`) |
| **Analytics Dashboard** | [`/#app/analytics`](https://focusflow-focusly.vercel.app/#app/analytics) | Real-session trends, 10-week heatmap & focus insights (`src/components/Analytics.tsx`) |
| **Ambient Sound Studio** | [`/#app/audio`](https://focusflow-focusly.vercel.app/#app/audio) | Procedural Web Audio multi-track mixer (`src/components/AmbientPlayer.tsx`) |
| **Website Blocker** | [`/#app/rules`](https://focusflow-focusly.vercel.app/#app/rules) | Domain blocklists, schedules & intervention modes (`src/components/Rules.tsx`) |
| **Chrome Extension Popup** | `public/popup.html` | `380px` MV3 popup timer, quick tasks & active-tab shield (`src/popup/`) |
| **Settings & Themes** | [`/#app/settings`](https://focusflow-focusly.vercel.app/#app/settings) | Obsidian Dark / Clean Light themes, Cloud Sync, JSON/CSV export & account deletion (`src/components/SettingsView.tsx`) |

<div align="center">
  <img src="./public/logo.png" alt="FocusFlow Web App Icon" width="56" height="56" />
  &nbsp;&nbsp;&nbsp;
  <img src="./public/icons/icon128.png" alt="FocusFlow Chrome Extension Icon" width="56" height="56" />
  <br />
  <sub>Note: Static screen-capture GIF/WebP recordings are not yet bundled in <code>assets/readme/</code>; launch the <a href="https://focusflow-focusly.vercel.app/">live workspace</a> to interact with every view directly.</sub>
</div>

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="880" />
</p>

## Technology Stack

| Category | Technologies |
|---|---|
| **Frontend** | React `18.3`, TypeScript `5.6`, Tailwind CSS `3.4`, Lucide Icons, native Web Audio API |
| **Database & Storage** | `IndexedDB` (`focusflow_db`), `localStorage`, `chrome.storage.local`, Supabase PostgreSQL (Row Level Security) |
| **Authentication** | Supabase Auth (Email/Password + Google OAuth 2.0) |
| **Browser Extension** | Chrome Extensions Manifest V3 (`storage`, `alarms`, `notifications`, `contextMenus`, `activeTab`) |
| **Development Tools** | Vite `5.4`, PostCSS, Autoprefixer, `tsx`, GitHub Actions CI |
| **Deployment** | Vercel (`https://focusflow-focusly.vercel.app/`) with clean-URL rewrites (`vercel.json`) |

---

## Architecture

```mermaid
flowchart LR
  User["User (Web / PWA / Mobile)"] --> WebApp["Web Workspace & Lazy-Loaded Dashboard\n(src/web/, src/dashboard/)"]
  User --> ExtPopup["Chrome Extension Popup\n(src/popup/)"]
  WebApp --> Client["Engine Client\n(src/services/client.ts)"]
  ExtPopup --> SW["MV3 Service Worker\n(src/background/index.ts)"]
  SW --> Engine["Authoritative Timer & Rules Engine\n(src/engine/engine.ts)"]
  Client --> Engine
  Engine --> LocalKV["Local Storage Drivers\nIndexedDB / localStorage / chrome.storage.local"]
  WebApp -. "Optional Opt-In Sync" .-> CloudSync["Supabase Auth & PostgreSQL (RLS)\n(src/services/cloudSync.ts)"]
  WebApp -. "Optional OAuth" .-> GoogleOAuth["Google Sign-In\n(Supabase OAuth Callback)"]
```

- **Shared Authoritative Engine**: Both the Web App and Chrome Extension run the same timer and blocking rules engine (`src/engine/`).
- **Route-Level Code Splitting**: `Dashboard`, `AuthPortalModal`, `OnboardingModal`, `PublicPagesModal`, and heavy dashboard tabs are lazy-loaded via `React.lazy` + `Suspense`.

---

## Live Project Links

- **Live Website**: [https://focusflow-focusly.vercel.app/](https://focusflow-focusly.vercel.app/)
- **GitHub Repository**: [https://github.com/uiaryanyadav1109-dev/FocusFlow](https://github.com/uiaryanyadav1109-dev/FocusFlow)
- **Chrome Extension Source**: [`public/manifest.json`](./public/manifest.json) · [`src/background/index.ts`](./src/background/index.ts) · [`src/popup/`](./src/popup/)
- **Privacy Policy**: [https://focusflow-focusly.vercel.app/privacy-policy](https://focusflow-focusly.vercel.app/privacy-policy)
- **Terms of Service**: [https://focusflow-focusly.vercel.app/terms-of-service](https://focusflow-focusly.vercel.app/terms-of-service)

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="880" />
</p>

## Installation & Setup

### Prerequisites
- **Node.js** `18+` (tested on Node `24.x`)
- **npm** (included with Node.js)
- **Git**

### 1. Clone & Install
```bash
git clone https://github.com/uiaryanyadav1109-dev/FocusFlow.git
cd FocusFlow
npm install
```

### 2. Environment Variables (Optional)
FocusFlow runs locally without environment variables. To enable optional Supabase Auth, Google Sign-In, and Cloud Sync:

```bash
cp .env.example .env.local
```

Configure only **public** client variables in `.env.local` (never expose `service_role` keys):

| Variable | Required | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | Optional | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Optional | Your Supabase public anonymous key |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Optional | Alternative to `VITE_SUPABASE_ANON_KEY` for newer publishable keys |
| `VITE_PUBLIC_APP_URL` | Optional | Public URL override (defaults to `https://focusflow-focusly.vercel.app/`) |

### 3. Database & Google OAuth Setup (Optional)
1. Run the SQL migrations in [`supabase/migrations/`](./supabase/migrations/) inside your Supabase SQL Editor (`20261130000000_init_schema.sql`, `20261201000000_cloud_sync.sql`, `20261203000000_indexes_and_audio_sync.sql`).
2. Add your site URL to **Supabase → Authentication → URL Configuration → Redirect URLs**.
3. For Google Sign-In, configure your Google Cloud OAuth Client with Authorized Redirect URI `https://<your-project-ref>.supabase.co/auth/v1/callback`.

### 4. Run Locally & Build
```bash
npm run dev      # Start Vite dev server at http://localhost:5173/
npm run build    # Type-check + build web & Chrome extension into dist/
```

---

## Chrome Extension

The FocusFlow Chrome Extension (Manifest V3) is not currently published on the Chrome Web Store and is loaded locally from `dist/`:

1. Run `npm install && npm run build`.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Click **Load unpacked** and select `FocusFlow/dist`.
4. Pin **FocusFlow** to your Chrome toolbar.

---

## Testing & Continuous Integration

| Script | Purpose |
|---|---|
| `npm test` | Run core timer & state engine tests (`tests/engine.test.ts`) |
| `npm run test:all` | Run all 10 unit, integration, error-handling, and security-hardening test suites |
| `npm run build` | Type-check (`tsc --noEmit`) and build web + extension bundles |

[`.github/workflows/ci.yml`](./.github/workflows/ci.yml) runs `npm ci`, `npx tsc --noEmit`, `npm run test:all`, `npm run build`, and static artifact checks on pushes and pull requests to `main` with read-only `GITHUB_TOKEN` permissions and no production secrets.

---

## Contribution, Security & License

- **Contributing & Issues**: Open a pull request against `main` or report bugs/feature requests via [GitHub Issues](https://github.com/uiaryanyadav1109-dev/FocusFlow/issues).
- **Security**: Do not open public issues for security vulnerabilities. Follow the private reporting steps in [`SECURITY.md`](./SECURITY.md).
- **Privacy**: See [`PRIVACY.md`](./PRIVACY.md) and [focusflow-focusly.vercel.app/privacy-policy](https://focusflow-focusly.vercel.app/privacy-policy).
- **License**: Licensed under the [MIT License](./LICENSE) — Copyright (c) 2026 Aryan Yadav.
