<div align="center">

<img src="./public/logo.png" alt="FocusFlow Logo" width="68" height="68" />

<br /><br />

<a href="https://focusflow-focusly.vercel.app/">
  <img src="./assets/readme/focusflow-banner.svg" alt="FocusFlow — Make Every Moment Count" width="860" />
</a>

<br />

<img src="./assets/readme/typing-tagline.svg" alt="Focus better. Organize smarter. Track your progress. Eliminate distractions. Build better habits." width="680" />

<p><strong>A local-first productivity workspace, PWA, and Manifest V3 Chrome Extension for deep work without clutter.</strong></p>

<p>
  <a href="https://focusflow-focusly.vercel.app/">Live App</a> ·
  <a href="#key-features">Features</a> ·
  <a href="#product-preview">Preview</a> ·
  <a href="#tech-stack">Tech Stack</a> ·
  <a href="#getting-started">Getting Started</a> ·
  <a href="#project-links">Links</a>
</p>

<p>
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

**FocusFlow** solves the fragmentation of modern productivity tools by bringing focus timers, task management, analytics, ambient soundscapes, and browser distraction blocking into one calm, **offline-first** interface. Everything runs locally in your browser by default (`IndexedDB` & `localStorage`), with optional Email/Password or Google Sign-In synchronization via Supabase.

---

## Key Features

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>⏱️ Focus &amp; Deep Work</strong>
      <ul>
        <li>Timestamp-accurate Pomodoro &amp; custom timers</li>
        <li>Fullscreen <strong>Zen Mode</strong> &amp; Focus Recovery</li>
        <li>Offline Web Audio <strong>Ambient Studio</strong> (6 procedural soundscapes)</li>
      </ul>
      <strong>✅ Tasks &amp; Planning</strong>
      <ul>
        <li>List &amp; Kanban tasks with priorities, subtasks &amp; CSV/JSON import</li>
        <li>Daily Planning, Time Blocking Calendar &amp; Habit Tracker</li>
        <li>Distraction Scratchpad &amp; PIN-locked Focus Journal</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <strong>📊 Analytics &amp; Progress</strong>
      <ul>
        <li>Real-session analytics, 10-week heatmap &amp; Weekly Reports</li>
        <li>Searchable Focus History, XP, streaks &amp; achievements</li>
      </ul>
      <strong>🛡️ Distraction Control &amp; Sync</strong>
      <ul>
        <li>Website Blocker with domain rules &amp; strictness modes</li>
        <li><strong>Manifest V3 Chrome Extension</strong> (popup timer, tasks, active-tab block)</li>
        <li>Optional Supabase Auth + Google OAuth cloud sync, JSON/CSV export &amp; Light/Dark themes</li>
      </ul>
    </td>
  </tr>
</table>

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="860" />
</p>

## Product Preview

> **Interactive Live Workspace:** [`https://focusflow-focusly.vercel.app/`](https://focusflow-focusly.vercel.app/) — launches directly in Guest Mode with zero sign-up required.

| Surface | Live Route / Entry | Source |
|---|---|---|
| **Main Dashboard** | [`/#app/overview`](https://focusflow-focusly.vercel.app/#app/overview) | [`src/dashboard/Dashboard.tsx`](./src/dashboard/Dashboard.tsx) |
| **Focus Timer &amp; Zen Mode** | [`/#app/session`](https://focusflow-focusly.vercel.app/#app/session) | [`src/components/ActiveSession.tsx`](./src/components/ActiveSession.tsx) |
| **Task Manager** | [`/#app/tasks`](https://focusflow-focusly.vercel.app/#app/tasks) | [`src/components/Tasks.tsx`](./src/components/Tasks.tsx) |
| **Analytics Dashboard** | [`/#app/analytics`](https://focusflow-focusly.vercel.app/#app/analytics) | [`src/components/Analytics.tsx`](./src/components/Analytics.tsx) |
| **Chrome Extension Popup** | `dist/popup.html` (Developer Mode) | [`src/popup/`](./src/popup/) · [`public/manifest.json`](./public/manifest.json) |

<div align="center">
  <img src="./public/logo.png" alt="FocusFlow Web Workspace Icon" width="48" height="48" />
  &nbsp;&nbsp;&nbsp;
  <img src="./public/icons/icon128.png" alt="FocusFlow Chrome Extension Icon" width="48" height="48" />
  <br />
  <sub><em>Static screen-capture GIFs/screenshots are not yet bundled in <code>assets/readme/</code>; open the live app above to explore every view.</em></sub>
</div>

<p align="center">
  <img src="./assets/readme/section-divider.svg" alt="" width="860" />
</p>

## Tech Stack

<p>
  <img src="https://img.shields.io/badge/React_18-191919?style=for-the-badge&logo=react&logoColor=61dafb" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-191919?style=for-the-badge&logo=tailwindcss&logoColor=38bdf8" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Vite_5-191919?style=for-the-badge&logo=vite&logoColor=ffd62e" alt="Vite 5" />
  <img src="https://img.shields.io/badge/Supabase-191919?style=for-the-badge&logo=supabase&logoColor=3ecf8e" alt="Supabase" />
  <img src="https://img.shields.io/badge/Chrome_MV3-191919?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Chrome MV3" />
  <img src="https://img.shields.io/badge/Vercel-090909?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
</p>

---

## Getting Started

**Prerequisites:** Node.js `18+` and `npm`

```bash
# 1. Clone the repository
git clone https://github.com/uiaryanyadav1109-dev/FocusFlow.git
cd FocusFlow

# 2. Install dependencies
npm install

# 3. Optional: Configure Supabase Auth & Cloud Sync (runs locally without env vars)
cp .env.example .env.local

# 4. Start the development server (http://localhost:5173/)
npm run dev
```

<details>
<summary><strong>Chrome Extension (Developer Mode) &amp; Verification Scripts</strong></summary>

```bash
npm run build      # Type-check & build web + Chrome extension into dist/
npm run test:all   # Run all 10 unit, integration, error-handling & security test suites
```

To load the extension locally: run `npm run build`, open `chrome://extensions`, enable **Developer mode**, and click **Load unpacked** → `FocusFlow/dist`.

</details>

---

## Project Links

| Resource | Link |
|---|---|
| **Live Application** | [`https://focusflow-focusly.vercel.app/`](https://focusflow-focusly.vercel.app/) |
| **GitHub Repository** | [`https://github.com/uiaryanyadav1109-dev/FocusFlow`](https://github.com/uiaryanyadav1109-dev/FocusFlow) |
| **Chrome Extension Source** | [`public/manifest.json`](./public/manifest.json) · [`src/background/index.ts`](./src/background/index.ts) |
| **Privacy Policy** | [`https://focusflow-focusly.vercel.app/privacy-policy`](https://focusflow-focusly.vercel.app/privacy-policy) |
| **Terms of Service** | [`https://focusflow-focusly.vercel.app/terms-of-service`](https://focusflow-focusly.vercel.app/terms-of-service) |

---

## Contributing & License

- **Contributing:** Fork the repo, create a feature branch, verify `npm run build` and `npm run test:all`, and open a Pull Request. Report bugs via [GitHub Issues](https://github.com/uiaryanyadav1109-dev/FocusFlow/issues) and security vulnerabilities privately per [`SECURITY.md`](./SECURITY.md).
- **License:** [MIT License](./LICENSE) — Copyright © 2026 Aryan Yadav.
