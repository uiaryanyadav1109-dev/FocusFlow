# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| `main` (v2.0+) | Yes |
| Older snapshots | No |

## Reporting a Vulnerability

If you discover a security vulnerability in FocusFlow, please **do not** open a public issue with exploit details. Instead:

1. Use GitHub's **Private Vulnerability Reporting** ("Security" tab -> "Report a vulnerability") on the repository, or contact the repository maintainer directly.
2. Include steps to reproduce, affected files/components, and potential impact.
3. Allow reasonable time for triage and a fix before public disclosure.

## Security Architecture Summary

- **Local-First & Zero Client Secrets:** Only public configuration variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) are referenced in client code. Optional AI or calendar proxy endpoints (`VITE_AI_COACH_ENDPOINT`, `VITE_AI_BREAKDOWN_ENDPOINT`, `VITE_GCAL_PROXY_ENDPOINT`) keep server secrets outside the client bundle. `.env*` files are excluded via `.gitignore`.
- **Database Row-Level Security (RLS):** Supabase tables (`supabase/migrations/20261201000000_cloud_sync.sql`) enforce `auth.uid()`-scoped `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies so users can only access or delete their own records.
- **XSS & DOM Isolation:** Extension intervention overlays (`src/engine/overlay.ts`) render inside an isolated Shadow DOM using `document.createElement` and `textContent` instead of `innerHTML`.
- **Service Worker Cache Exclusions:** `public/sw.js` bypasses `/api/`, `auth`, and cross-origin requests so authenticated or private responses are never stored in shared service worker caches.
- **Minimal Extension Permissions:** The Chrome Extension manifest requests only `["storage", "alarms", "notifications"]` and does not request `tabs`, `history`, or `cookies`.
- **Crash & Storage Recovery:** `ErrorBoundary`, `RouteErrorBoundary`, and `src/services/storage.ts` (`QuotaExceededError` detection and `safeJsonParse`) prevent silent data corruption or full-app crashes.
