# FocusFlow Website & Chrome Extension Synchronization Audit

## 1. Authoritative State & Single-Writer Architecture
- **Extension Context (`src/background/index.ts`, `src/services/client.ts`)**:
  - When running inside the Chrome Extension (`chrome.runtime?.id && chrome.runtime.sendMessage`), `send(msg)` forwards all state mutations to the Manifest V3 service worker via `chrome.runtime.sendMessage`.
  - The service worker acts as the **single writer**, routing `chrome.runtime.onMessage`, `chrome.alarms.onAlarm`, `chrome.runtime.onStartup`, and `chrome.runtime.onInstalled` to `handleMessage(...)` and `reconcile()` in `src/shared/engine`.
  - Storage uses `ChromeKV` (`chrome.storage.local` + `chrome.storage.onChanged`) in `src/services/storage.ts`.
- **Web App / Multi-Tab Context (`src/services/client.ts`, `src/services/storage.ts`)**:
  - When running as a standalone web app/PWA, `send(msg)` invokes `handleMessage(msg)` directly against `IndexedDBKV` (with `WebKV` `localStorage` fallback).
  - Multi-tab synchronization uses `BroadcastChannel('focusflow_idb_sync')` in `IndexedDBKV` and `window.addEventListener('storage', ...)` in `WebKV`.
- **Web-to-Extension Bridge (`src/background/index.ts`)**:
  - `chrome.runtime.onMessageExternal` handles `PING` pairing checks (`{ ok: true, version: '1.0.0', paired: true }`) and forwards `handleMessage(msg)` calls from the paired web app directly to the extension engine.

## 2. Reliability & Error Recovery Improvements Applied
- **Storage Quota & Corruption Detection (`src/services/storage.ts`)**:
  - `IndexedDBKV.set()` and `WebKV.set()` now detect `QuotaExceededError` and report failures via `recordStorageFailure()`, `getStorageHealth()`, and `focusflow:storage-health` custom events instead of failing silently.
  - `WebKV.get()` and `safeJsonParse()` track corrupted JSON keys via `recordCorruptedKey()` and return safe fallbacks without crashing the app.
- **Route & Global Crash Isolation (`src/components/ErrorBoundary.tsx`, `src/dashboard/Dashboard.tsx`)**:
  - Added non-destructive **Try Again** and **Return to Dashboard** recovery actions to `ErrorBoundary`, plus `RouteErrorBoundary` around lazy-loaded dashboard views.
