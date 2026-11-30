# FocusFlow — Production Release & Architecture Documentation

FocusFlow is a local-first, distraction-shielding productivity platform available both as an installable Progressive Web Application (PWA) and a paired Chrome Extension (Manifest V3).

---

## 1. Architecture Overview

FocusFlow employs a dual-application architecture sharing a single deterministic business core:

```
                          ┌──────────────────────────┐
                          │    Shared Engine Core    │
                          │ - Timer State Machine    │
                          │ - Session Reconciler     │
                          │ - XP & Achievement Ledger│
                          │ - Analytic Math & Bounds │
                          └─────────────┬────────────┘
                                        │
                 ┌──────────────────────┴──────────────────────┐
                 ▼                                             ▼
   ┌───────────────────────────┐                 ┌───────────────────────────┐
   │    FocusFlow Web (PWA)    │                 │ FocusFlow Chrome Extension │
   │ - Full Landing Page       │                 │ - Compact Popup Center    │
   │ - Multi-View Dashboard    │                 │ - Background MV3 Worker   │
   │ - Multi-Track Audio Mixer │                 │ - Declarative Content IIFE│
   │ - IndexedDB KV Storage    │                 │ - chrome.storage.local    │
   │ - Optional Cloud Sync     │                 │ - chrome.alarms & tabs    │
   └───────────────────────────┘                 └───────────────────────────┘
```

---

## 2. Chrome Extension (Manifest V3) Architecture

### Permissions Justification:
- `storage`: Required to synchronize timers, user settings, and session records locally without external telemetry.
- `alarms`: Required to wake up the MV3 background service worker when focus blocks or break timers finish, even if popup is closed.
- `notifications`: Optional user alert for session completion, breaks, and daily goal achievements.
- `externally_connectable`: Securely pairs with the FocusFlow web application (`http://localhost:*/*` and `https://*.focusflow.app/*`) to coordinate focus profiles and distraction blocklists.

### Service Worker Lifecycle:
- Inactive tabs and suspended workers do not lose active timer progress. Remaining time is calculated as `Math.max(0, endsAt - Date.now())` with clock-skew bounds.
- Alarms are created via `chrome.alarms.create` on session start and cleared automatically on session end or cancel.
- Subdomain normalization ensures `m.youtube.com`, `www.reddit.com`, and `twitter.com` match their base root rules without affecting unrelated domains.

---

## 3. Web Application & PWA Installation

- **Persistence Driver:** Zero-dependency `IndexedDBKV` implementing the common `KV` interface with native multi-tab `BroadcastChannel` synchronization.
- **Audio Engine:** Real Web Audio API multi-track ambient mixer synthesizing Rain, Surf/Waves, Pink Noise, Brown Noise, and 40Hz Gamma binaural beats offline with an anti-clipping dynamics compressor.
- **Offline Shell:** Service worker (`/sw.js`) and Web App Manifest (`/manifest.webmanifest`) allow standalone PWA installation.

---

## 4. Setup, Build & Deployment Instructions

### Prerequisites:
- Node.js 18+ (tested on Node v20/v24)
- npm or pnpm

### Development Server:
```bash
npm run dev
# Starts Vite development server at http://localhost:5173
```

### Production Build:
```bash
npm run build
```
This runs a multi-step build:
1. `tsc --noEmit`: Type checks all TypeScript modules with zero errors.
2. `vite build`: Compiles `index.html` (Web root), `dashboard.html`, `popup.html`, and `background.js` into `dist/`.
3. `vite build --config vite.content.config.ts`: Packages the isolated content script into `dist/content.js`.

### Chrome Extension Installation:
1. Open Google Chrome and navigate to `chrome://extensions/`.
2. Enable **Developer mode** toggle in the top-right corner.
3. Click **Load unpacked**.
4. Select the `dist/` directory inside this repository.

### Web Deployment:
Deploy the contents of `dist/` to any static hosting provider (Vercel, Netlify, Cloudflare Pages, or Firebase Hosting). No server-side runtime is required.

---

## 5. Security & Privacy Audit

- **Zero Tracking:** No Google Analytics, no third-party trackers, and no external CDNs are invoked.
- **Strict Input Sanitization:** Domain inputs are normalized, stripped of query strings and paths, and validated against RFC standard hostnames.
- **Data Portability:** Complete JSON export and import with version validation (`V1 -> V2` migration handled automatically).
- **Anti-Cheat:** XP transactions and achievement unlocks are recorded in an append-only ledger keyed to actual session records.

---

## 6. Release Checklist & Status

| Category | Item | Status |
|---|---|---|
| **Timer** | Concurrency guard, Pause/Resume, Break cycle | Verified (Tests pass) |
| **Blocking** | Subdomain matching, Whitelist exceptions, Emergency pause | Verified |
| **Tasks** | Priorities, Subtasks, Due dates, Today filter | Verified |
| **Audio** | 6 procedural tracks, master volume, anti-clipping compressor | Verified |
| **Extension** | MV3 background worker, alarms, compact popup | Verified |
| **Web** | Responsive dashboard, landing page, PWA installable | Verified |
| **Data** | IndexedDB, backup JSON import/export, reset data | Verified |
