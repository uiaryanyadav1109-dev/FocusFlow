<div align="center">

<img src="./public/logo.png" alt="FocusFlow Logo" width="68" height="68" />

<br /><br />

<a href="https://focusflow-focusly.vercel.app/">
  <img src="./assets/readme/focusflow-banner.svg" alt="FocusFlow — Make Every Moment Count" width="860" />
</a>

<br />

<img src="./assets/readme/typing-tagline.svg" alt="Focus better. Organize smarter. Track your progress. Eliminate distractions. Build better habits." width="680" />

<p><strong>A local-first productivity workspace, installable PWA, and Manifest V3 Chrome Extension (`v1.1.0`) for deep work without clutter.</strong></p>

<p>
  <a href="https://focusflow-focusly.vercel.app/">Live App</a> ·
  <a href="#key-features">Features</a> ·
  <a href="#product-preview">Preview</a> ·
  <a href="#platforms">Platforms</a> ·
  <a href="#security--data-persistence">Security &amp; Data</a> ·
  <a href="#tech-stack">Tech Stack</a> ·
  <a href="#getting-started">Getting Started</a> ·
  <a href="#project-links">Links</a>
</p>

<p>
  <a href="./CHANGELOG.md"><img src="https://img.shields.io/badge/Version-1.1.0-c5a46d?style=flat-square" alt="Version 1.1.0" /></a>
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

**FocusFlow** brings Pomodoro focus timers, task management, productivity analytics, ambient soundscapes, and website blocking into one calm, **offline-first** workspace. Data is saved automatically in your browser (`IndexedDB` and `localStorage`) and can be synchronized across devices using optional Supabase authentication (Email/Password or Google OAuth) with account-isolated Row Level Security.

---

## Key Features

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>⏱️ Focus &amp; Deep Work</strong>
      <ul>
        <li>Timestamp-accurate Pomodoro &amp; custom focus/break timers (<code>src/shared/engine.ts</code>)</li>
        <li>Fullscreen <strong>Zen Mode</strong>, break extensions &amp; Focus Recovery</li>
        <li>Offline Web Audio <strong>Ambient Studio</strong> with procedural soundscapes</li>
      </ul>
      <strong>✅ Tasks, Planning &amp; Notes</strong>
      <ul>
        <li>Task Manager with List &amp; Kanban views, priorities, subtasks, CSV/JSON import &amp; soft-delete Trash recovery</li>
        <li>Daily Planning, Time Blocking Calendar, Focus Profiles, Rituals &amp; Habit Tracker</li>
        <li>Distraction Scratchpad &amp; Focus Journal</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <strong>📊 Analytics &amp; Gamification</strong>
      <ul>
        <li>Session analytics, 10-week Consistency Map &amp; Weekly Reports</li>
        <li>Searchable Focus History, XP ledger, levels, streaks &amp; achievements</li>
      </ul>
      <strong>🔐 Auth, Sync &amp; Distraction Control</strong>
      <ul>
        <li>Protected dashboard routes (<code>#app/*</code> / <code>/app</code>) requiring authentication</li>
        <li>Account &amp; Security settings: profile editing, password updates, session status &amp; sign-out controls</li>
        <li>Website Blocker with domain rules &amp; strictness modes, Light/Dark themes &amp; custom <code>FocusCursor</code></li>
      </ul>
    </td>
  </tr>
</table>

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="860" />
</p>

## Product Preview

<table>
  <tr>
    <td width="50%" align="center">
      <strong>Landing Page</strong><br />
      <img src="./assets/readme/landing-page.png" alt="FocusFlow Landing Page" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>Authentication Portal</strong><br />
      <img src="./assets/readme/auth-portal.png" alt="FocusFlow Login & Signup Modal" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>Protected Dashboard Overview</strong><br />
      <img src="./assets/readme/dashboard-overview.png" alt="FocusFlow Dashboard Overview" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>Focus Timer</strong><br />
      <img src="./assets/readme/focus-timer.png" alt="FocusFlow Pomodoro & Deep Work Timer" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <strong>Analytics &amp; Consistency Heatmap</strong><br />
      <img src="./assets/readme/analytics.png" alt="FocusFlow Analytics & Heatmap" width="100%" />
    </td>
    <td width="50%" align="center">
      <strong>Account &amp; Security Settings</strong><br />
      <img src="./assets/readme/account-security.png" alt="FocusFlow Account & Security Settings" width="100%" />
    </td>
  </tr>
</table>

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="860" />
</p>

## Platforms

### 🌐 Website
- **Live URL:** [`https://focusflow-focusly.vercel.app/`](https://focusflow-focusly.vercel.app/)
- Includes the public landing page, Email/Password &amp; Google OAuth sign-in/sign-up modal (`AuthPortalModal`), protected `#app/*` workspace routes (`overview`, `session`, `tasks`, `analytics`, `history`, `habits`, `planning`, `calendar`, `journal`, `rules`, `audio`, `settings`, etc.), legal routes (`/privacy-policy`, `/terms-of-service`), and custom `404` / `500` error views.

### 📱 Installed Application (PWA)
- Configured via [`public/manifest.webmanifest`](./public/manifest.webmanifest) (`display: "standalone"`, `start_url: "/#app"`) and [`public/sw.js`](./public/sw.js).
- Installable from supported desktop and mobile browsers (Chrome, Edge, Safari Add to Home Screen) with static asset caching, network-first navigation, and an offline fallback page (`public/offline.html`).

### 🧩 Chrome Extension (Manifest V3)
- Configured via [`public/manifest.json`](./public/manifest.json) (`v1.1.0`).
- Provides the extension popup (`popup.html`), full dashboard options tab (`dashboard.html`), background service worker (`background.js`), and page content script (`content.js`) for website blocking and focus nudges.
- **Permissions:** `storage`, `alarms`, `notifications`, `contextMenus`, `activeTab`.
- **Availability:** Distributed via GitHub source (`dist/` in Developer Mode). Not currently listed on the Chrome Web Store.

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="860" />
</p>

## Security &amp; Data Persistence

- **Protected Workspace:** Unauthenticated visitors opening `#app` or `/app` routes are prompted to sign in before entering the dashboard.
- **Automatic Local Saving &amp; Offline Support:** Changes save automatically to `IndexedDB` and `localStorage`, while `persistenceManager` tracks pending sync state when offline and retries synchronization when connectivity returns.
- **Account-Isolated Cloud Sync:** When Supabase is configured, tasks, session records, XP, achievements, and settings sync to PostgreSQL tables protected by Row Level Security (`supabase/migrations/`).
- **Non-Destructive Sign-Out &amp; Recovery:** Logging out or letting a session expire does not wipe user data. Tasks support soft-delete Trash recovery, and full workspace data can be exported or restored in JSON/CSV formats from Settings.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React `18.3`, TypeScript `5.6`, Tailwind CSS `3.4`, Vite `5.4`, Lucide React |
| **Backend &amp; Hosting** | Supabase (Auth &amp; PostgREST), Vercel SPA/static hosting (`vercel.json`) |
| **Database &amp; Storage** | Supabase PostgreSQL with Row Level Security (`supabase/migrations/`), `IndexedDB`, `localStorage` |
| **Authentication** | Supabase Auth (Email/Password &amp; Google OAuth) |
| **Browser Extension** | Chrome Extension Manifest V3 (`popup.html`, `dashboard.html`, `background.js`, `content.js`) |
| **Development &amp; Testing** | `tsx`, `node:assert/strict` (13 test suites in `tests/`), GitHub Actions CI (`.github/workflows/ci.yml`) |

---

## Getting Started

**Prerequisites:** Node.js `18+` (CI uses Node `20`) and `npm`

```bash
# 1. Clone the repository
git clone https://github.com/uiaryanyadav1109-dev/FocusFlow.git
cd FocusFlow

# 2. Install dependencies
npm install

# 3. Optional: Configure Supabase Auth & Cloud Sync (copy template; never commit secrets)
cp .env.example .env.local

# 4. Start the development server (http://localhost:5173/)
npm run dev
```

### Environment Configuration (`.env.example`)
FocusFlow runs locally without environment variables. To enable Supabase Authentication and Cloud Sync, configure the public client variables in `.env.local`:
- `VITE_SUPABASE_URL` — Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` (or `VITE_SUPABASE_PUBLISHABLE_KEY`) — Public anonymous/publishable key only (never use `service_role` keys in client code)
- `VITE_PUBLIC_APP_URL` — Optional public website base URL (defaults to `https://focusflow-focusly.vercel.app/`)

### Build, Extension &amp; Test Commands

```bash
npm run build      # Runs tsc --noEmit, Vite web/extension build, and content script build into dist/
npm run test:all   # Runs all 13 test suites in tests/
```

To load the Chrome Extension locally: run `npm run build`, open `chrome://extensions`, enable **Developer mode**, and click **Load unpacked** → select `FocusFlow/dist`.

---

## Project Links

| Resource | Link |
|---|---|
| **Live Website** | [`https://focusflow-focusly.vercel.app/`](https://focusflow-focusly.vercel.app/) |
| **GitHub Repository** | [`https://github.com/uiaryanyadav1109-dev/FocusFlow`](https://github.com/uiaryanyadav1109-dev/FocusFlow) |
| **Release Notes** | [`CHANGELOG.md`](./CHANGELOG.md) (`v1.1.0`) |
| **Chrome Extension Source** | [`public/manifest.json`](./public/manifest.json) · [`src/background/index.ts`](./src/background/index.ts) · [`src/popup/`](./src/popup/) |
| **Privacy Policy** | [`https://focusflow-focusly.vercel.app/privacy-policy`](https://focusflow-focusly.vercel.app/privacy-policy) · [`PRIVACY.md`](./PRIVACY.md) |
| **Terms of Service** | [`https://focusflow-focusly.vercel.app/terms-of-service`](https://focusflow-focusly.vercel.app/terms-of-service) |
| **Security Policy** | [`SECURITY.md`](./SECURITY.md) |

---

## Contributing &amp; License

- **Contributing:** Fork the repository, create a feature branch, verify `npm run build` and tests pass, and open a Pull Request. Report bugs via [GitHub Issues](https://github.com/uiaryanyadav1109-dev/FocusFlow/issues) and report security vulnerabilities privately per [`SECURITY.md`](./SECURITY.md).
- **License:** [MIT License](./LICENSE) — Copyright © 2026 Aryan Yadav.
