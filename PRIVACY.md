# FocusFlow Privacy Policy & Architecture

**Last Updated:** 2026-12-01

FocusFlow is designed as a **privacy-first, local-first** productivity workspace and browser extension.

## 1. Data Stored Locally on Your Device

By default, FocusFlow stores your data locally in your browser (`IndexedDB`, `localStorage`, and `chrome.storage.local` when using the extension):

- Focus & break timer sessions and history
- Tasks, projects, daily plans, habits, and check-ins
- Focus journal entries and voluntary distraction/recovery logs
- Workspace preferences (themes, timers, audio presets, website blocking rules, and launch readiness checklist state)

## 2. No Silent Monitoring or Hidden Trackers

- FocusFlow **does not** silently monitor or record your browsing history.
- FocusFlow **does not** include third-party advertising networks or hidden behavioral analytics trackers.
- Distraction and Focus Recovery logging is voluntary and can be toggled off at any time in **Settings -> Privacy & Security** (`recordDistractionsOptIn`).
- Website blocking rules are evaluated locally against domains you explicitly configure.

## 3. Optional Cloud Sync

If you choose to sign in and enable Cloud Sync:

- Data is synchronized with your configured Supabase backend under Row-Level Security (RLS) policies scoped to your authenticated user ID (`auth.uid()`).
- You can export your data as JSON at any time or permanently delete your cloud data using self-service controls in **Settings -> Data Management**.

## 4. Data Portability & Backups

- JSON backups created via **Settings -> Data Management** (`src/shared/portability.ts`) explicitly exclude authentication tokens and credentials.
- Restoring a backup validates schema structure and previews/merges records safely without overwriting unrelated local settings unless confirmed.

## 5. Journal Privacy Note

- Optional Focus Journal PIN protection hashes your PIN with SHA-256 (`sha256:...` via Web Crypto) in `localStorage` as a lightweight client-side privacy veil against casual shoulder-surfing. Journal entry bodies themselves remain local in IndexedDB and are not encrypted with OS-level keys, so use separate OS user accounts on shared devices.
