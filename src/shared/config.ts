const metaEnv = (import.meta as unknown as { env?: Record<string, string> }).env || {};

const rawUrl = (metaEnv.VITE_PUBLIC_APP_URL || 'https://focusflow-focusly.vercel.app/').trim();

export const APP_VERSION = '1.1.0';
export const PRODUCTION_APP_URL = rawUrl.endsWith('/') ? rawUrl : `${rawUrl}/`;
export const GITHUB_REPO_URL = 'https://github.com/uiaryanyadav1109-dev/FocusFlow';
export const GITHUB_ISSUES_URL = `${GITHUB_REPO_URL}/issues`;
