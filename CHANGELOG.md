# Changelog

All notable changes to the FocusFlow ecosystem (Website, PWA, and Chrome Extension) are documented in this file.

## [1.2.0] - 2026-12-17

### Added
- **Smart To-Do `Inbox` View**: Added unscheduled `Inbox` view alongside `Today`, `Upcoming`, `Important`, `Overdue`, `Completed`, `All`, and `Recurring` views in `Tasks.tsx`.
- **Supabase Realtime Live Sync**: Added zero-dependency `realtimeSync.ts` WebSocket subscriber for user-scoped live cross-device synchronization in the extension popup.
- **Direct Extension Google OAuth**: Upgraded `signInWithGoogleExtension()` to use `chrome.identity.launchWebAuthFlow` with Supabase Auth (adding `"identity"` permission in `manifest.json`) for real Supabase JWT sessions in Chrome and Edge.
- **Navigation & Legal Consolidation**: Consolidated `Daily Planning`, `Time Blocking`, and `Day Timeline` sidebar entries into `Planning & Calendar`, renamed `AI Coach` to `Focus Coach`, and redirected `/privacy.html` & `/terms.html` via `vercel.json`.

## [1.1.0] - 2026-12-04

### Added
- **Authentication & Protected Dashboards**: Route protection ensuring private dashboards and workspaces require an authenticated session, with login/signup flows, Google OAuth support, and session controls.
- **Account & Security Settings**: Profile details management, password update, active session status, and single-device / all-devices sign-out controls.
- **Permanent Data Persistence & Recovery**: Centralized cloud persistence and cross-platform sync across tasks, focus sessions, analytics, XP/achievements, and settings, plus soft-delete Trash recovery so logout or session expiration never deletes user data.
- **Legal & Error Pages**: Dedicated `/privacy-policy` and `/terms-of-service` routes alongside custom `404` and `500` error pages.
- **UI & Version Synchronization**: Centralized `APP_VERSION` (`1.1.0`) in `src/shared/config.ts` shared across the website, PWA manifest, and Chrome extension, plus the redesigned `FocusCursor`.
- **Chrome Extension Companion Redesign**: 6-tab extension popup (`Home`, `Focus`, `Tasks`, `Shield`, `Capture`, `Account`) with unified Supabase account sign-in/sign-up, live `persistenceManager` sync badge, automatic `performCloudSync`, theme/notification preferences, and non-destructive sign-out.

### Security
- Hardened authentication boundaries, Row Level Security (RLS) ownership enforcement, and security documentation (`SECURITY.md`).

## [1.0.0]

### Added
- Initial FocusFlow release featuring Pomodoro focus timer, task management, analytics, ambient sound studio, distraction scratchpad, website blocker, and Chrome Extension Manifest V3 support.
