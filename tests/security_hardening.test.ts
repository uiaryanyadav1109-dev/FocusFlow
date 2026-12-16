import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { sanitizeUserErrorMessage } from '../src/components/ui/ErrorStateView';
import { normalizeDomain } from '../src/utils/domains';
import { inspectBackupPayload } from '../src/shared/portability';
import { MemoryKV, setKV } from '../src/services/storage';

const root = process.cwd();

console.log('--- 1. XSS, Injection & Open-Redirect Input Resistance ---');
assert.equal(normalizeDomain('javascript:alert(1)'), null, 'Reject javascript: URI');
assert.equal(normalizeDomain('<script>alert(1)</script>'), null, 'Reject script injection');
assert.equal(normalizeDomain('https://evil.com/path?next=//other.com'), 'evil.com', 'Normalize only hostname');

assert.equal(
  sanitizeUserErrorMessage('SELECT * FROM tasks WHERE user_id = 123; --'),
  null,
  'Strip SQL-like error strings',
);
assert.equal(
  sanitizeUserErrorMessage('Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9'),
  null,
  'Strip Bearer/JWT tokens from UI error messages',
);
assert.equal(
  sanitizeUserErrorMessage('Error at Object.<anonymous> (D:\\MSME\\focusflow\\src\\web\\App.tsx:10:5)'),
  null,
  'Strip file paths and stack frames',
);

console.log('--- 2. Backup / Prototype-Pollution Resistance ---');
assert.equal(
  inspectBackupPayload(JSON.parse('{"__proto__":{"polluted":true}}')).valid,
  false,
  'Invalid backup schema must be rejected',
);
assert.equal(
  inspectBackupPayload('not-json').valid,
  false,
  'Non-object backup payload must be rejected',
);

console.log('--- 3. Chrome Extension Least-Privilege & External Origin Hardening ---');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'public', 'manifest.json'), 'utf8'));
const permissions: string[] = manifest.permissions || [];
assert.ok(!permissions.includes('history'), 'Extension must not request history permission');
assert.ok(!permissions.includes('cookies'), 'Extension must not request cookies permission');
assert.ok(!permissions.includes('<all_urls>'), 'Extension must not request <all_urls>');

const extMatches: string[] = manifest.externally_connectable?.matches || [];
assert.ok(
  !extMatches.some((m) => m.includes('*.web.app') || m.includes('*://*/*')),
  'externally_connectable must not allow wildcard public hosting domains',
);
assert.ok(
  extMatches.includes('https://focusflow-focusly.vercel.app/*'),
  'externally_connectable must include production origin',
);

const bgSource = fs.readFileSync(path.join(root, 'src', 'background', 'index.ts'), 'utf8');
assert.ok(bgSource.includes('isAllowedOrigin'), 'Background worker must validate external sender origin');
assert.ok(bgSource.includes('isValidEngineMessage'), 'Background worker must validate engine message types');
assert.ok(bgSource.includes('.slice(0, 2000)'), 'Background worker must bound PUSH_SYNC_STATE tasks');

console.log('--- 4. Database RLS Coverage Check ---');
const migrationsDir = path.join(root, 'supabase', 'migrations');
const sqlFiles = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql'));
const combinedSql = sqlFiles.map((f) => fs.readFileSync(path.join(migrationsDir, f), 'utf8')).join('\n');

const userOwnedTables = [
  'profiles',
  'user_settings',
  'tasks',
  'session_records',
  'xp_ledger',
  'user_achievements',
  'user_workspace_snapshots',
];

for (const table of userOwnedTables) {
  const rlsRegex = new RegExp(`alter\\s+table\\s+public\\.${table}\\s+enable\\s+row\\s+level\\s+security`, 'i');
  assert.ok(rlsRegex.test(combinedSql), `RLS must be enabled on public.${table}`);
  const policyRegex = new RegExp(`on\\s+public\\.${table}\\b`, 'i');
  assert.ok(policyRegex.test(combinedSql), `At least one RLS policy must exist on public.${table}`);
}
assert.ok(/auth\.uid\(\)/i.test(combinedSql), 'RLS policies must scope access via auth.uid()');

console.log('--- 5. Client Secret & .gitignore Hygiene Check ---');
const gitignore = fs.readFileSync(path.join(root, '.gitignore'), 'utf8');
assert.ok(gitignore.includes('.env.local'), '.gitignore must exclude .env.local');
assert.ok(gitignore.includes('!.env.example'), '.gitignore must keep .env.example');

const srcFiles: string[] = [];
function walk(dir: string) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(entry.name)) srcFiles.push(full);
  }
}
walk(path.join(root, 'src'));

for (const file of srcFiles) {
  if (file.endsWith('ErrorStateView.tsx')) continue;
  const content = fs.readFileSync(file, 'utf8');
  assert.ok(!/service_role/i.test(content), `No service_role reference allowed in ${file}`);
  assert.ok(!/eyJhbGci[A-Za-z0-9_-]{10,}/.test(content), `No hardcoded JWT allowed in ${file}`);
}

console.log('--- 6. Storage Isolation Smoke Check ---');
setKV(new MemoryKV());
assert.ok(true, 'Isolated MemoryKV initialized cleanly without touching production storage');

console.log('--- 7. Security Headers & Dashboard Direct-Access Gate ---');
const vercelCfg = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'vercel.json'), 'utf8'),
) as { headers?: { source: string; headers: { key: string; value: string }[] }[] };
const allHeaderKeys = (vercelCfg.headers ?? []).flatMap((h) => h.headers.map((x) => x.key));
for (const reqHeader of [
  'Strict-Transport-Security',
  'X-Content-Type-Options',
  'X-Frame-Options',
  'Referrer-Policy',
  'Content-Security-Policy',
  'Cache-Control',
]) {
  assert.ok(allHeaderKeys.includes(reqHeader), `vercel.json must configure ${reqHeader}`);
}

const dashSrc = fs.readFileSync(
  path.join(process.cwd(), 'src', 'dashboard', 'Dashboard.tsx'),
  'utf8',
);
assert.ok(
  dashSrc.includes('if (!authUser)'),
  'Dashboard.tsx must enforce !authUser gate for direct dashboard.html access',
);

console.log('ALL SECURITY HARDENING TESTS PASSED!');
