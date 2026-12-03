# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| `main` (`1.0.0`) | Yes |
| Older snapshots | No |

## Reporting a Vulnerability

If you discover a security vulnerability in FocusFlow, please **do not** open a public issue with exploit details. Instead:

1. Use GitHub's **Private Vulnerability Reporting** (**Security** tab -> **Report a vulnerability**) on [github.com/uiaryanyadav1109-dev/FocusFlow](https://github.com/uiaryanyadav1109-dev/FocusFlow).
2. Include steps to reproduce, affected files/components, and potential impact.
3. Allow reasonable time for triage and a fix before public disclosure.

## Security Architecture Summary

- **Local-First & Zero Client Secrets:** Only public Supabase configuration variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` / `VITE_SUPABASE_PUBLISHABLE_KEY`) are referenced in client code. Server-only secrets such as `service_role` keys are never bundled into frontend or extension builds. `.env*` files are excluded via `.gitignore`.
- **Database Row-Level Security (RLS):** Supabase tables (`supabase/migrations/`) enforce `auth.uid()`-scoped `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies across `profiles`, `user_settings`, `tasks`, `session_records`, `xp_ledger`, `user_achievements`, and `user_workspace_snapshots`.
- **OAuth & Session Hygiene:** OAuth callback access/refresh tokens are stripped from the browser URL immediately via `window.history.replaceState` after validation.
- **XSS & DOM Isolation:** Extension intervention overlays (`src/engine/overlay.ts`) render inside an isolated Shadow DOM using `document.createElement` and `textContent` instead of `innerHTML`.
- **Service Worker Cache Exclusions:** `public/sw.js` bypasses `/api/`, `auth`, and cross-origin requests so authenticated or private responses are never stored in shared service worker caches.
- **Scoped Chrome Extension Permissions:** `public/manifest.json` (Manifest V3) requests `["storage", "alarms", "notifications", "contextMenus", "activeTab"]` and restricts `externally_connectable` to `http://localhost:*/*` and `https://focusflow-focusly.vercel.app/*`, with sender origin validation in `src/background/index.ts`.
- **Sanitized Error Recovery:** `ErrorBoundary`, `RouteErrorBoundary`, `ErrorStateView` (`sanitizeUserErrorMessage`), and `src/services/storage.ts` prevent stack traces, file paths, database errors, or tokens from leaking in UI error screens.
