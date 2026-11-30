# FocusFlow

FocusFlow is a high-performance, distraction-free productivity application built with TypeScript, React, Tailwind CSS, and Vite. It works seamlessly as a **Chrome Extension (Manifest V3)** and as a **Standalone Web Dashboard**.

---

## Architecture Overview

```
focusflow/
├── manifest.json              # Chrome Extension Manifest V3 configuration
├── package.json               # Dependencies and build scripts
├── vite.config.ts             # Main Vite config (Popup, Dashboard, Background worker)
├── vite.content.config.ts     # Content script builder (IIFE target for Chrome isolation)
├── index.html                 # Dev server root
├── popup.html                 # Extension popup HTML entry
├── dashboard.html             # Standalone / full-tab dashboard HTML entry
├── tests/                     # Unit and integration test suite (Vitest)
│   └── engine.test.ts         # Session state machine, blocking, & analytics tests
└── src/
    ├── types/                 # Domain types & interfaces
    │   └── index.ts
    ├── services/              # Infrastructure & client services
    │   ├── storage.ts         # ChromeKV, WebKV (fallback), and MemoryKV drivers
    │   ├── repository.ts      # Data repository with atomic import/export
    │   ├── audio.ts           # Web Audio API soundscape synthesis (no external assets)
    │   └── client.ts          # Runtime messaging between popup, dashboard, & worker
    ├── engine/                # Business logic engines
    │   ├── engine.ts          # Session lifecycle, ticker, and URL redirect rules
    │   └── overlay.ts         # Shadow-DOM accessible intervention nudge dialog
    ├── state/                 # Application state
    │   └── focusContext.tsx   # React Context provider for state propagation
    ├── hooks/                 # Custom React hooks
    │   └── index.ts           # useFocus, useNow
    ├── utils/                 # Pure helper functions
    │   ├── time.ts            # Formatting durations, clocks, and intervals
    │   ├── domains.ts         # Hostname normalization and pattern matching
    │   ├── analytics.ts       # Session analytics, charts aggregation, and summaries
    │   ├── gamification.ts    # Streaks, XP calculation, level progression, badges
    │   └── mock.ts            # Deterministic test fixtures
    ├── components/            # UI Components
    │   ├── index.ts           # Central component barrel
    │   ├── ui/                # Base design system primitives (Button, Card, Toggle, etc.)
    │   ├── session/           # Active session, timer, setup, checklist, scratchpad, zen
    │   ├── analytics/         # Activity analytics, streak counters, gamification widget
    │   ├── rules/             # Rule manager and URL testing simulator
    │   ├── audio/             # Soundscape ambient player
    │   └── settings/          # Data export, import, and backup management
    ├── background/            # Chrome Extension background service worker
    │   └── index.ts           # DeclarativeNetRequest, alarms, and session broadcasts
    ├── content/               # Chrome Extension content script
    │   └── index.ts           # Page inspection and shadow-DOM nudge injection
    ├── popup/                 # Chrome Extension popup interface
    │   ├── main.tsx
    │   └── Popup.tsx
    ├── dashboard/             # Full dashboard interface
    │   ├── main.tsx
    │   └── Dashboard.tsx
    └── shared/                # Backwards-compatible proxies to modular layers
```

---

## Key Features

1. **Focus Session Management**
   - Configurable session durations (15m, 25m, 45m, 60m, custom).
   - Modes: Relaxed, Guided, and Deep Focus (hard block enforcement).
   - Milestone ticks, pause/resume, and early completion with real-time tracking.

2. **Smart Distraction Intervention**
   - Rules engine supporting `block`, `nudge`, or `allow` actions for domains and wildcards.
   - Built-in rule simulator to verify URL matching behavior against custom patterns.
   - Accessible intervention dialog injected via Shadow DOM (`role="dialog"`, `aria-modal="true"`) to prevent host-page CSS interference.

3. **Synthesized Ambient Soundscapes**
   - Built-in sound generator powered entirely by the **Web Audio API** (Pink Noise, Binaural 40Hz, Deep Brown Noise, Gentle Rain).
   - Zero external audio assets required; zero network bandwidth consumed.

4. **Task Checklist & Scratchpad**
   - In-session task checklist with instant completion toggles.
   - Distraction scratchpad for parking intrusive thoughts without leaving focus mode.

5. **Local-First Data Persistence & Privacy**
   - Operates entirely locally on `chrome.storage.local` with automatic fallback to browser `localStorage` or `MemoryKV`.
   - Full JSON export and atomic import with schema validation.
   - Zero telemetry, tracking, or external API requirements.

6. **Gamification & Analytics**
   - Daily streak tracking, level calculations, and achievement badges.
   - Session breakdown charts, top triggers, and hourly productivity heatmaps.

---

## Development & Building

### Prerequisites
- Node.js 18+
- npm or pnpm

### Commands
```bash
# Install dependencies
npm install

# Start local development server (dashboard preview)
npm run dev

# Run unit and integration tests
npm test

# Type-check TypeScript files
npm run typecheck

# Build extension and dashboard bundles for production
npm run build
```

---

## Loading the Chrome Extension

1. Build the production bundle: `npm run build`.
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `dist/` directory generated in this repository.
