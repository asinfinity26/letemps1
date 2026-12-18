import test from 'node:test';
import assert from 'node:assert/strict';
import { formatFirebaseAuthError, isOwnerAdminEmail, OWNER_ADMIN_EMAIL } from './authErrors.ts';

test('isOwnerAdminEmail matches owner email case-insensitively and rejects others', () => {
  assert.equal(isOwnerAdminEmail(OWNER_ADMIN_EMAIL), true);
  assert.equal(isOwnerAdminEmail(`  ${OWNER_ADMIN_EMAIL.toUpperCase()}  `), true);
  assert.equal(isOwnerAdminEmail('autre@letemps.ci'), false);
  assert.equal(isOwnerAdminEmail(null), false);
});

test('formatFirebaseAuthError gives actionable domain guidance for auth/unauthorized-domain', () => {
  const msg = formatFirebaseAuthError({ code: 'auth/unauthorized-domain' }, 'letemps.ci');
  assert.match(msg, /letemps\.ci/);
  assert.match(msg, /Domaines autorisés/);
});

test('formatFirebaseAuthError explains enabling Email/Password provider for auth/operation-not-allowed', () => {
  const msg = formatFirebaseAuthError({ code: 'auth/operation-not-allowed' });
  assert.match(msg, /Adresse e-mail\/Mot de passe/);
});

test('formatFirebaseAuthError maps credential, popup, and duplicate email errors clearly', () => {
  assert.match(
    formatFirebaseAuthError({ code: 'auth/invalid-credential' }),
    /Adresse e-mail ou mot de passe incorrect/
  );
  assert.match(
    formatFirebaseAuthError({ code: 'auth/email-already-in-use' }),
    /possède déjà un compte/
  );
  assert.match(
    formatFirebaseAuthError({ code: 'auth/popup-blocked' }),
    /pop-ups/
  );
});
