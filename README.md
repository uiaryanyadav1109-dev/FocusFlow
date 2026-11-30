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

## 2. Environment Variables & Secret Management

FocusFlow runs in **local-first mode by default** using IndexedDB. No accounts or environment variables are required for full offline productivity.

To enable optional cross-device PostgreSQL cloud synchronization via Supabase:

### Local Setup:
1. Copy the template:
   ```bash
   cp .env.example .env.local
   ```
2. Fill in your project variables in `.env.local`:
   ```bash
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key-here
   ```

### Security Rules:
- **Never commit `.env` or `.env.local`:** All `.env*` files are strictly ignored by `.gitignore` except `.env.example` and `.env.template`.
- **Public Keys Only:** Use only the public Supabase `anon` / publishable key in frontend code.
- **Never Expose `service_role`:** The privileged `service_role` key must **NEVER** be placed in `.env.local`, frontend code, or extension code. Access isolation is enforced via PostgreSQL Row Level Security (RLS).

---

## 3. Chrome Extension (Manifest V3) Architecture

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

### Vercel Deployment Instructions:
1. Connect your repository to Vercel.
2. **Build Settings:**
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
3. **Environment Variables on Vercel:**
   Configure under **Project Settings &rarr; Environment Variables** for `Production`, `Preview`, and `Development`:
   - `VITE_SUPABASE_URL`: Your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY`: Your Supabase public anon key
4. Deploy.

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
| **Security** | `.gitignore` rules, `.env.example`, zero secret leaks | Verified |
