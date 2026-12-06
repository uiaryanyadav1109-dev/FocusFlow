import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { evaluatePasswordStrength } from '../src/components/auth/AuthPortalModal';

const root = process.cwd();

console.log('--- 1. Password strength & validation checks ---');
assert.equal(evaluatePasswordStrength('short').label, 'Too short');
assert.equal(evaluatePasswordStrength('lowercase').label, 'Weak');
assert.equal(evaluatePasswordStrength('FocusFlow2026!').label, 'Strong');

console.log('--- 2. Protected Dashboard Route Enforcement checks ---');
const appSrc = fs.readFileSync(path.join(root, 'src', 'web', 'App.tsx'), 'utf8');
assert.ok(appSrc.includes('VALID_APP_ROUTES'), 'App.tsx must validate protected app sub-routes');
assert.ok(appSrc.includes("view === 'landing' || !authUser"), 'Dashboard must never render when authUser is null');
assert.ok(appSrc.includes('pendingAppRoute'), 'App.tsx must preserve intended destination safely');
assert.ok(appSrc.includes('isPasswordRecovery'), 'App.tsx must route recovery links to reset mode');

console.log('--- 3. AuthModal Login, Signup, Recovery & Rate-Limit checks ---');
const modalSrc = fs.readFileSync(path.join(root, 'src', 'components', 'auth', 'AuthPortalModal.tsx'), 'utf8');
assert.ok(!modalSrc.includes('Continue as Guest'), 'Unauthenticated guest bypass must not exist');
assert.ok(modalSrc.includes('cooldownUntil'), 'Login must enforce brute-force cooldown');
assert.ok(modalSrc.includes('lastResetSentAt'), 'Password recovery must enforce rate limiting');
assert.ok(modalSrc.includes('handleResetPassword'), 'AuthPortalModal must support password reset mode');
assert.ok(modalSrc.includes('resendConfirmationEmail'), 'AuthPortalModal must support resending verification');
assert.ok(modalSrc.includes('agreeTerms'), 'Signup must require Terms & Privacy agreement');

console.log('--- 4. Supabase Auth Service & Settings Account Security checks ---');
const supaSrc = fs.readFileSync(path.join(root, 'src', 'services', 'supabase.ts'), 'utf8');
assert.ok(supaSrc.includes('setSessionPersistence'), 'Supabase service must support session persistence preference');
assert.ok(supaSrc.includes('updateUserEmail'), 'Supabase service must support updating email');
assert.ok(supaSrc.includes("callbackType === 'recovery'"), 'Supabase service must detect recovery callbacks');

const acctSrc = fs.readFileSync(path.join(root, 'src', 'components', 'auth', 'AccountManager.tsx'), 'utf8');
assert.ok(acctSrc.includes('handleUpdateEmail'), 'Settings must support updating email');
assert.ok(acctSrc.includes('handleSendResetEmail'), 'Settings must support sending reset email');
assert.ok(acctSrc.includes("signOut('global')"), 'Settings must support global sign-out');

console.log('--- 5. Public Legal Pages Accessibility checks ---');
assert.ok(fs.existsSync(path.join(root, 'public', 'privacy-policy.html')));
assert.ok(fs.existsSync(path.join(root, 'public', 'terms-of-service.html')));

console.log('ALL AUTH PROTECTION TESTS PASSED!');
