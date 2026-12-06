import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { sanitizeUserErrorMessage } from '../src/components/ui/ErrorStateView';

console.log('--- 1. Error Sanitization tests ---');
assert.equal(
  sanitizeUserErrorMessage('at Dashboard (D:\\MSME\\focusflow\\src\\dashboard\\Dashboard.tsx:42:10)'),
  null,
  'Stack traces and Windows paths must be sanitized',
);
assert.equal(
  sanitizeUserErrorMessage('TypeError: Cannot read properties of undefined in /src/web/App.tsx'),
  null,
  'TypeError and /src/ paths must be sanitized',
);
assert.equal(
  sanitizeUserErrorMessage('Supabase JWT expired: Bearer eyJhbGciOi...'),
  null,
  'Tokens and Supabase/JWT errors must be sanitized',
);
assert.equal(
  sanitizeUserErrorMessage('PostgreSQL relation "tasks" does not exist'),
  null,
  'Database errors must be sanitized',
);
assert.equal(
  sanitizeUserErrorMessage('Your session expired. Please sign in again.'),
  'Your session expired. Please sign in again.',
  'Safe human-friendly messages should pass through',
);

console.log('--- 2. Static 404.html & Vercel config tests ---');
const root = process.cwd();
const html404 = fs.readFileSync(path.join(root, 'public', '404.html'), 'utf8');
assert.ok(html404.includes("Looks like you've lost your focus."), '404.html must include required headline');
assert.ok(html404.includes('Back to Home'), '404.html must include Back to Home button');
assert.ok(html404.includes('Go to Dashboard'), '404.html must include Go to Dashboard button');
assert.ok(html404.includes('Go Back'), '404.html must include Go Back button');
assert.ok(html404.includes('focusflow_theme'), '404.html must preserve saved theme');
assert.ok(html404.includes('focusflow_supabase_session'), '404.html must respect auth session for Dashboard button');

const vercelJson = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
assert.ok(Array.isArray(vercelJson.rewrites), 'vercel.json must define rewrites');
const sources = vercelJson.rewrites.map((r: { source: string }) => r.source);
assert.ok(sources.includes('/privacy-policy'), 'vercel.json must rewrite /privacy-policy');
assert.ok(sources.includes('/terms-of-service'), 'vercel.json must rewrite /terms-of-service');

console.log('ALL ERROR HANDLING TESTS PASSED!');
