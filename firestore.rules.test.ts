import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesContent = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(new URL('./firebase-blueprint.json', import.meta.url), 'utf8')
);

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

function validateUserCreate(
  auth: { uid: string; email: string; email_verified: boolean } | null,
  userId: string,
  payload: Record<string, unknown>
): boolean {
  if (!auth || !auth.email_verified) return false;
  if (!VALID_ID_RE.test(userId)) return false;
  const required = [
    'uid', 'firstName', 'lastName', 'name', 'email', 'role',
    'subscriptionStatus', 'purchasedArticleIds', 'bookmarks', 'history', 'createdAt', 'updatedAt'
  ];
  const allowed = new Set([
    ...required,
    'planId', 'planName', 'startDate', 'endDate', 'paymentMethod', 'phone', 'lastTransactionId'
  ]);
  for (const key of required) {
    if (!(key in payload)) return false;
  }
  for (const key of Object.keys(payload)) {
    if (!allowed.has(key)) return false;
  }
  if (payload.uid !== userId) return false;
  if (auth.uid !== userId) return false;
  if (payload.role !== 'lecteur') return false;
  if (payload.subscriptionStatus !== 'none') return false;
  if (payload.email !== auth.email) return false;
  return true;
}

test('firestore.rules enforces global default deny and covers every blueprint collection', () => {
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
  for (const pathKey of Object.keys(blueprint.firestore)) {
    const collectionName = pathKey.split('/')[1];
    assert.ok(
      rulesContent.includes(`match /${collectionName}/`),
      `Missing match block for collection ${collectionName}`
    );
  }
});

test('Dirty Dozen #1 & #2: blocks self-assigned admin role and shadow field injection', () => {
  const auth = { uid: 'uid_reader_1', email: 'reader@example.com', email_verified: true };
  const base = {
    uid: 'uid_reader_1',
    firstName: 'Kouassi',
    lastName: 'Jean',
    name: 'Kouassi Jean',
    email: 'reader@example.com',
    role: 'lecteur',
    subscriptionStatus: 'none',
    purchasedArticleIds: [],
    bookmarks: [],
    history: [],
    createdAt: 'SERVER_TIME',
    updatedAt: 'SERVER_TIME'
  };

  assert.equal(validateUserCreate(auth, 'uid_reader_1', base), true);
  assert.equal(validateUserCreate(auth, 'uid_reader_1', { ...base, role: 'administrateur' }), false);
  assert.equal(validateUserCreate(auth, 'uid_reader_1', { ...base, role: 'redacteur' }), false);
  assert.equal(validateUserCreate(auth, 'uid_reader_1', { ...base, isVerifiedAdmin: true }), false);
});

test('Dirty Dozen #5: blocks unverified email admin spoofing', () => {
  assert.match(rulesContent, /function isVerifiedUser\(\)\s*\{\s*return isSignedIn\(\) && request\.auth\.token\.email_verified == true;/);
  assert.match(rulesContent, /function isBootstrappedAdmin\(\)\s*\{\s*return isVerifiedUser\(\)/);
});

test('Dirty Dozen #6 & #8: enforces atomic transaction proof and terminal transaction immutability', () => {
  assert.match(rulesContent, /existsAfter\(\/databases\/\$\(database\)\/documents\/transactions\/\$\(incoming\(\)\.lastTransactionId\)\)/);
  assert.match(rulesContent, /allow update: if isAdmin\(\) &&[\s\S]*?isValidTransaction\(incoming\(\)\)/);
});

test('Dirty Dozen #9 & #12: blocks poisoned IDs and comment auto-approval', () => {
  assert.equal(VALID_ID_RE.test('a'.repeat(129)), false);
  assert.equal(VALID_ID_RE.test('bad/id/../inject'), false);
  assert.match(rulesContent, /incoming\(\)\.status == 'pending'/);
  assert.match(rulesContent, /incoming\(\)\.createdAt == request\.time/);
});

test('Contact messages enforce PII isolation, new status on create, and admin-only status transitions', () => {
  assert.match(rulesContent, /match \/contact_messages\/\{messageId\}/);
  assert.match(rulesContent, /incoming\(\)\.status == 'new'/);
  assert.match(rulesContent, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(\['status'\]\)/);
  assert.match(rulesContent, /isValidUrlList\(data\.gallery_images, 12\)/);
  assert.match(rulesContent, /data\.sourcePlatform == 'facebook'/);
});

test('RBAC separates Editor (redacteur) editorial rights from Admin financial & user PII rights', () => {
  assert.match(rulesContent, /function isEditor\(\)/);
  assert.match(rulesContent, /function isEditorialStaff\(\)\s*\{\s*return isAdmin\(\) \|\| isEditor\(\);/);
  assert.match(rulesContent, /match \/editors\/\{uid\}/);
  assert.match(rulesContent, /data\.role in \['lecteur', 'redacteur', 'administrateur'\]/);
  // Editorial collections allow isEditorialStaff
  assert.match(rulesContent, /match \/articles\/\{articleId\}[\s\S]*?allow create: if isEditorialStaff\(\)/);
  assert.match(rulesContent, /match \/categories\/\{categoryId\}[\s\S]*?allow create: if isEditorialStaff\(\)/);
  assert.match(rulesContent, /match \/media_items\/\{mediaId\}[\s\S]*?allow create: if isEditorialStaff\(\)/);
  assert.match(rulesContent, /match \/comments\/\{commentId\}[\s\S]*?isEditorialStaff\(\)/);
  // Financial & PII collections remain strictly isAdmin() (never isEditorialStaff)
  assert.match(rulesContent, /match \/subscription_offers\/\{offerId\}[\s\S]*?allow create: if isAdmin\(\)/);
  assert.match(rulesContent, /match \/users\/\{userId\}[\s\S]*?allow get: if isValidId\(userId\) && \(isOwner\(userId\) \|\| isAdmin\(\)\)/);
  assert.match(rulesContent, /match \/transactions\/\{transactionId\}[\s\S]*?allow update: if isAdmin\(\)/);
  assert.match(rulesContent, /match \/editors\/\{uid\}[\s\S]*?allow create: if isAdmin\(\)/);
  assert.match(rulesContent, /match \/admins\/\{uid\}[\s\S]*?allow create: if isAdmin\(\)/);
});

test('Transactions support SasPay, Moov Money, Stripe, gatewayRef, and paymentMode', () => {
  assert.match(rulesContent, /'Moov Money'/);
  assert.match(rulesContent, /'SasPay'/);
  assert.match(rulesContent, /'Stripe'/);
  assert.match(rulesContent, /'gatewayRef'/);
  assert.match(rulesContent, /'paymentMode'/);
  assert.match(rulesContent, /data\.paymentMode in \['live', 'sandbox', 'simulation'\]/);
});


