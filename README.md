<div align="center">

<a href="https://focusflow-focusly.vercel.app/">
  <img src="./public/logo.png" alt="FocusFlow Logo" width="68" height="68" />
</a>

<br /><br />

<a href="https://focusflow-focusly.vercel.app/">
  <img src="./assets/readme/focusflow-banner.svg" alt="FocusFlow — Make Every Moment Count" width="860" />
</a>

<br />

<img src="./assets/readme/typing-tagline.svg" alt="Focus better. Organize smarter. Track your progress. Eliminate distractions. Build better habits." width="680" />

<p><strong>A local-first productivity workspace, installable PWA, and Manifest V3 Chrome Extension (<code>v1.2.0</code>) for deep work without clutter.</strong></p>

<p>
  <a href="https://focusflow-focusly.vercel.app/">Live Website</a> ·
  <a href="#product-preview">Preview</a> ·
  <a href="#architecture--walkthrough">Walkthrough</a> ·
  <a href="#key-features">Features</a> ·
  <a href="#platforms">Platforms</a> ·
  <a href="#getting-started">Setup</a> ·
  <a href="./CHANGELOG.md">Changelog</a>
</p>

<p>
  <a href="./CHANGELOG.md"><img src="https://img.shields.io/badge/Version-1.2.0-c5a46d?style=flat-square" alt="Version 1.2.0" /></a>
  <a href="https://github.com/uiaryanyadav1109-dev/FocusFlow/actions/workflows/ci.yml"><img src="https://github.com/uiaryanyadav1109-dev/FocusFlow/actions/workflows/ci.yml/badge.svg" alt="FocusFlow CI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-c5a46d?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/TypeScript-5.6-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React-18.3-191919?style=flat-square&logo=react&logoColor=61dafb" alt="React" />
  <img src="https://img.shields.io/badge/Supabase-Auth%20%26%20RLS-191919?style=flat-square&logo=supabase&logoColor=3ecf8e" alt="Supabase" />
  <img src="https://img.shields.io/badge/Chrome-Manifest%20V3-191919?style=flat-square&logo=googlechrome&logoColor=white" alt="Chrome Manifest V3" />
</p>

</div>

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="860" />
</p>

## About FocusFlow

**FocusFlow** combines timestamp-accurate Pomodoro timers, task management, productivity analytics, procedural ambient soundscapes, and website blocking into one calm, **offline-first** workspace.

| Local-First Speed | Protected Cloud Sync | Cross-Platform Companion |
|---|---|---|
| Instant writes to `IndexedDB` &amp; `localStorage` with offline pending-sync recovery | Authenticated `#app/*` routes &amp; Supabase PostgreSQL with Row Level Security | Unified account across the Web App, installable PWA, and Chrome MV3 Extension |

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="860" />
</p>

## Product Preview

<table>
  <tr>
    <td width="50%" align="center">
      <strong><a href="https://focusflow-focusly.vercel.app/">Landing Page</a></strong><br />
      <a href="https://focusflow-focusly.vercel.app/">
        <img src="./assets/readme/landing-page.png" alt="FocusFlow Landing Page" width="100%" />
      </a>
    </td>
    <td width="50%" align="center">
      <strong><a href="https://focusflow-focusly.vercel.app/">Authentication Portal</a></strong><br />
      <a href="https://focusflow-focusly.vercel.app/">
        <img src="./assets/readme/auth-portal.png" alt="FocusFlow Login & Signup Modal" width="100%" />
      </a>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong><a href="https://focusflow-focusly.vercel.app/#app/overview">Protected Dashboard Overview</a></strong><br />
      <a href="https://focusflow-focusly.vercel.app/#app/overview">
        <img src="./assets/readme/dashboard-overview.png" alt="FocusFlow Dashboard Overview" width="100%" />
      </a>
    </td>
    <td width="50%" align="center">
      <strong><a href="https://focusflow-focusly.vercel.app/#app/session">Focus Timer</a></strong><br />
      <a href="https://focusflow-focusly.vercel.app/#app/session">
        <img src="./assets/readme/focus-timer.png" alt="FocusFlow Pomodoro & Deep Work Timer" width="100%" />
      </a>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong><a href="https://focusflow-focusly.vercel.app/#app/analytics">Analytics &amp; Consistency Heatmap</a></strong><br />
      <a href="https://focusflow-focusly.vercel.app/#app/analytics">
        <img src="./assets/readme/analytics.png" alt="FocusFlow Analytics & Heatmap" width="100%" />
      </a>
    </td>
    <td width="50%" align="center">
      <strong><a href="https://focusflow-focusly.vercel.app/#app/settings">Account &amp; Security Settings</a></strong><br />
      <a href="https://focusflow-focusly.vercel.app/#app/settings">
        <img src="./assets/readme/account-security.png" alt="FocusFlow Account & Security Settings" width="100%" />
      </a>
    </td>
  </tr>
</table>

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="860" />
</p>

## Architecture &amp; Walkthrough

### 1. Authentication &amp; Protected Workspace Flow

```mermaid
flowchart TD
    A["Visitor opens FocusFlow"] --> B{"Route requested"}
    B -- "Public (/ , /privacy-policy , /terms-of-service)" --> C["Landing / Legal View"]
    B -- "Protected (#app/* , /app , /dashboard.html)" --> D{"Authenticated Session?"}
    C -- "Click Login / Get Started" --> E["AuthPortalModal (Email or Google OAuth)"]
    D -- "No" --> E
    E -- "Sign-in succeeded" --> F["Protected Dashboard (#app/overview)"]
    D -- "Yes" --> F
    F --> G["Focus Timer / Zen Mode"]
    F --> H["Tasks / Planning / Habits"]
    F --> I["Analytics / History / XP"]
    F --> J["Settings / Account & Security"]
```

### 2. Offline-First Persistence &amp; Cloud Sync Flow

```mermaid
flowchart LR
    U["User Action (Task, Session, Settings)"] --> L["Local Save (IndexedDB & localStorage)"]
    L --> P{"Online & Supabase Configured?"}
    P -- "Offline" --> Q["Mark Pending Sync (persistenceManager)"]
    Q -- "Reconnect" --> S["cloudSync Push & Merge"]
    P -- "Online" --> S
    S --> DB["Supabase PostgreSQL (RLS Protected)"]
    DB <--> EXT["Web App / PWA / Chrome Extension"]
```

### 3. Quick Walkthrough

| Step | Action | What Happens | Module |
|---|---|---|---|
| **01 · Sign In** | Authenticate via Email/Password or Google OAuth | `AuthPortalModal` / `ExtensionAuthView` establishes a Supabase session and unlocks private routes | [`AuthPortalModal.tsx`](./src/components/auth/AuthPortalModal.tsx) · [`ExtensionAuthView.tsx`](./src/components/extension/ExtensionAuthView.tsx) |
| **02 · Organize** | Create tasks, set priorities/subtasks, or schedule blocks in Daily Planning | Changes persist locally and queue for cloud sync | [`Tasks.tsx`](./src/components/tasks/Tasks.tsx) · [`FocusPlanning.tsx`](./src/components/planning/FocusPlanning.tsx) |
| **03 · Focus** | Start a Pomodoro or custom sprint with Zen Mode, Ambient Studio, and Website Shield | `engine.ts` tracks timestamp-accurate intervals; extension enforces domain rules | [`ActiveSession.tsx`](./src/components/focus/ActiveSession.tsx) · [`Rules.tsx`](./src/components/blocker/Rules.tsx) |
| **04 · Review &amp; Protect** | Inspect the 10-week heatmap, Weekly Report, XP, or manage sessions &amp; backups | Export JSON/CSV, recover soft-deleted tasks from Trash, or sign out without losing data | [`Analytics.tsx`](./src/components/analytics/Analytics.tsx) · [`SettingsView.tsx`](./src/components/settings/SettingsView.tsx) |

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="860" />
</p>

## Key Features

| Area | Implemented Capabilities | Primary Modules |
|---|---|---|
| **Focus &amp; Deep Work** | Timestamp-accurate Pomodoro &amp; custom timers, break extensions, fullscreen **Zen Mode**, Focus Recovery, and offline Web Audio **Ambient Studio** | [`engine.ts`](./src/engine/engine.ts) · [`ActiveSession.tsx`](./src/components/focus/ActiveSession.tsx) |
| **Tasks, Planning &amp; Notes** | Smart To-Do (`Inbox`, `Today`, `Upcoming`, `Recurring`) with List views, priorities, subtasks, CSV/JSON import, soft-delete Trash recovery, Planning &amp; Calendar, Habit Tracker, Scratchpad, and Focus Journal | [`Tasks.tsx`](./src/components/tasks/Tasks.tsx) · [`FocusPlanning.tsx`](./src/components/planning/FocusPlanning.tsx) · [`FocusJournal.tsx`](./src/components/planning/FocusJournal.tsx) |
| **Analytics &amp; Gamification** | Real-session analytics, 10-week Consistency Map, Weekly Reports, searchable Focus History, XP ledger, levels, streaks, and achievements | [`Analytics.tsx`](./src/components/analytics/Analytics.tsx) · [`FocusConsistencyMap.tsx`](./src/components/analytics/FocusConsistencyMap.tsx) · [`GamificationWidget.tsx`](./src/components/analytics/GamificationWidget.tsx) |
| **Auth &amp; Account Security** | Protected `#app/*`, `/app`, and `/dashboard.html` routes, Email/Password &amp; Google OAuth sign-in, profile editing, password updates, active session status, and single/all-device sign-out | [`App.tsx`](./src/web/App.tsx) · [`AuthPortalModal.tsx`](./src/components/auth/AuthPortalModal.tsx) · [`SettingsView.tsx`](./src/components/settings/SettingsView.tsx) |
| **Distraction Control &amp; UI** | Website Blocker with domain rules &amp; strictness modes, Light/Dark themes, and redesigned `FocusCursor` | [`Rules.tsx`](./src/components/blocker/Rules.tsx) · [`FocusCursor.tsx`](./src/components/ui/FocusCursor.tsx) |

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="860" />
</p>

## Platforms

| Platform | Entry / Distribution | Implemented Capabilities | Source |
|---|---|---|---|
| **Website** | [`https://focusflow-focusly.vercel.app/`](https://focusflow-focusly.vercel.app/) | Landing page, Email/Password &amp; Google OAuth Auth Portal, protected workspace routes, `/privacy-policy`, `/terms-of-service`, and custom `404` / `500` error views | [`src/web/App.tsx`](./src/web/App.tsx) · [`vercel.json`](./vercel.json) |
| **Installed App (PWA)** | Browser Install (`display: standalone`, `start_url: /#app`) | Standalone window launch, static asset caching, network-first navigation, and offline fallback (`offline.html`) | [`public/manifest.webmanifest`](./public/manifest.webmanifest) · [`public/sw.js`](./public/sw.js) |
| **Chrome Extension (MV3)** | GitHub source (`dist/` via Developer Mode; not on Chrome Web Store) | 6-tab companion popup (`Home`, `Focus`, `Tasks`, `Shield`, `Capture`, `Account`), unified Email/Password &amp; Google OAuth (`launchWebAuthFlow`) sign-in, Realtime &amp; cloud sync, options dashboard (`dashboard.html`), background service worker (`background.js`), and content script (`content.js`); permissions: `storage`, `alarms`, `notifications`, `contextMenus`, `activeTab`, `identity` | [`public/manifest.json`](./public/manifest.json) · [`src/background/index.ts`](./src/background/index.ts) · [`src/popup/`](./src/popup/) |

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="860" />
</p>

## Security &amp; Data Persistence

| Mechanism | Implemented Behavior | Source |
|---|---|---|
| **Protected Dashboards** | Unauthenticated visitors opening `#app`, `/app`, or `/dashboard.html` are prompted to sign in before entering the workspace | [`src/web/App.tsx`](./src/web/App.tsx) · [`src/dashboard/Dashboard.tsx`](./src/dashboard/Dashboard.tsx) |
| **Automatic Local Saving** | Edits save automatically to `IndexedDB` and `localStorage`; `persistenceManager` tracks offline pending sync state and retries with backoff | [`src/services/persistenceManager.ts`](./src/services/persistenceManager.ts) |
| **Account-Isolated Cloud Sync** | When Supabase is configured, tasks, session records, XP, achievements, and settings sync to PostgreSQL tables protected by Row Level Security | [`src/services/cloudSync.ts`](./src/services/cloudSync.ts) · [`supabase/migrations/`](./supabase/migrations/) |
| **Non-Destructive Sign-Out &amp; Recovery** | Signing out or letting a session expire does not delete user data; tasks support soft-delete Trash recovery and full workspace data can be exported/restored as JSON or CSV | [`src/components/settings/SettingsView.tsx`](./src/components/settings/SettingsView.tsx) · [`src/components/settings/DataExport.tsx`](./src/components/settings/DataExport.tsx) |

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="860" />
</p>

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React `18.3`, TypeScript `5.6`, Tailwind CSS `3.4`, Vite `5.4`, Lucide React |
| **Backend &amp; Hosting** | Supabase (Auth &amp; PostgREST), Vercel SPA/static hosting with security headers ([`vercel.json`](./vercel.json)) |
| **Database &amp; Storage** | Supabase PostgreSQL with Row Level Security ([`supabase/migrations/`](./supabase/migrations/)), `IndexedDB`, `localStorage` |
| **Authentication** | Supabase Auth (Email/Password &amp; Google OAuth) + branded email templates ([`docs/email-templates/`](./docs/email-templates/)) |
| **Browser Extension** | Chrome Extension Manifest V3 (`popup.html`, `dashboard.html`, `background.js`, `content.js`) |
| **Development &amp; Testing** | `tsx`, `node:assert/strict` (13 test suites in [`tests/`](./tests/)), GitHub Actions CI ([`.github/workflows/ci.yml`](./.github/workflows/ci.yml)) |

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="860" />
</p>

## Getting Started

**Prerequisites:** Node.js `18+` (CI uses Node `20`) and `npm`

```bash
# 1. Clone the repository
git clone https://github.com/uiaryanyadav1109-dev/FocusFlow.git
cd FocusFlow

# 2. Install dependencies
npm install

# 3. Optional: Configure Supabase Auth & Cloud Sync (never commit secrets)
cp .env.example .env.local

# 4. Start the development server (http://localhost:5173/)
npm run dev
```

<details>
<summary><strong>Repository Structure</strong></summary>

```text
focusflow/
├── assets/readme/          # Animated SVG banners & README product screenshots
├── docs/
│   ├── email-templates/    # Branded HTML auth templates & Supabase SMTP guide
│   └── reports/            # Historical security, sync, stabilization & release reports
├── public/                 # Manifests (MV3 + PWA), sw.js, icons, legal & error HTML
├── src/
│   ├── background/         # Chrome Extension Manifest V3 service worker
│   ├── components/
│   │   ├── analytics/      # Analytics, Consistency Map, Weekly Report, XP & Coach
│   │   ├── audio/          # Ambient sound player & visualizer
│   │   ├── auth/           # Auth modal, account & cloud sync managers
│   │   ├── blocker/        # Website blocker rules & simulator
│   │   ├── dashboard/      # Dashboard overview widgets & hero timer
│   │   ├── extension/      # Chrome extension auth welcome, sign-in & sign-up UI
│   │   ├── focus/          # Active session, Zen Mode, breaks, rituals & scratchpad
│   │   ├── layout/         # Navbar, footer, help, search, onboarding & notifications
│   │   ├── planning/       # Daily planning, time blocking, habits & journal
│   │   ├── settings/       # Settings view & JSON/CSV export/restore
│   │   ├── tasks/          # Existing task manager, checklist & project manager
│   │   └── ui/             # Shared UI primitives, Ring, logo, loader & error views
│   ├── content/            # Chrome Extension content script
│   ├── dashboard/          # Extension options dashboard entry
│   ├── engine/             # Timer state engine & distraction overlay logic
│   ├── hooks/              # Consolidated React hooks (useFocusWorkspace, useNow)
│   ├── popup/              # Chrome Extension popup UI
│   ├── services/           # Supabase, cloudSync, persistence, storage, audio & repo
│   ├── shared/             # Cross-surface domain logic, config & feature modules
│   ├── types/              # Shared TypeScript interfaces
│   ├── utils/              # Time, analytics, domain, gamification & theme helpers
│   └── web/                # Web/PWA router & landing page
├── supabase/migrations/    # PostgreSQL schema & RLS policies
└── tests/                  # 13 unit, integration, sync, auth & security suites
```

</details>

<details>
<summary><strong>Environment Configuration (<code>.env.example</code>)</strong></summary>

FocusFlow runs locally without environment variables. To enable Supabase Authentication and Cloud Sync, configure only public client variables in `.env.local`:

| Variable | Purpose | Required |
|---|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL | Optional (required for Cloud Sync &amp; OAuth) |
| `VITE_SUPABASE_ANON_KEY` | Public Supabase anonymous key (never use `service_role` keys in client code) | Optional (required for Cloud Sync &amp; OAuth) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Alternative to `VITE_SUPABASE_ANON_KEY` for newer Supabase publishable keys | Optional |
| `VITE_PUBLIC_APP_URL` | Public website base URL (defaults to `https://focusflow-focusly.vercel.app/`) | Optional |

</details>

<details>
<summary><strong>Build, Extension &amp; Test Commands</strong></summary>

| Command | Purpose |
|---|---|
| `npm run dev` | Starts the local Vite development server (`http://localhost:5173/`) |
| `npm run build` | Runs `tsc --noEmit`, Vite web/extension build, and content script build into `dist/` |
| `npm run test:all` | Runs all 13 test suites in [`tests/`](./tests/) |

To load the Chrome Extension locally: run `npm run build`, open `chrome://extensions`, enable **Developer mode**, and click **Load unpacked** -> select `FocusFlow/dist`.

</details>

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="860" />
</p>

## Project Links

| Resource | Link |
|---|---|
| **Live Website** | [`https://focusflow-focusly.vercel.app/`](https://focusflow-focusly.vercel.app/) |
| **GitHub Repository** | [`https://github.com/uiaryanyadav1109-dev/FocusFlow`](https://github.com/uiaryanyadav1109-dev/FocusFlow) |
| **Release Notes** | [`CHANGELOG.md`](./CHANGELOG.md) (`v1.2.0`) |
| **Chrome Extension Source** | [`public/manifest.json`](./public/manifest.json) · [`src/background/index.ts`](./src/background/index.ts) · [`src/popup/`](./src/popup/) |
| **Auth Email Templates** | [`docs/email-templates/`](./docs/email-templates/) |
| **Privacy Policy** | [`https://focusflow-focusly.vercel.app/privacy-policy`](https://focusflow-focusly.vercel.app/privacy-policy) · [`PRIVACY.md`](./PRIVACY.md) |
| **Terms of Service** | [`https://focusflow-focusly.vercel.app/terms-of-service`](https://focusflow-focusly.vercel.app/terms-of-service) |
| **Security Policy** | [`SECURITY.md`](./SECURITY.md) |

---

## Contributing &amp; License

- **Contributing:** Fork the repository, create a feature branch, verify `npm run build` and `npm run test:all` pass, and open a Pull Request. Report bugs via [GitHub Issues](https://github.com/uiaryanyadav1109-dev/FocusFlow/issues) and report security vulnerabilities privately per [`SECURITY.md`](./SECURITY.md).
- **License:** [MIT License](./LICENSE) — Copyright © 2026 Aryan Yadav.
