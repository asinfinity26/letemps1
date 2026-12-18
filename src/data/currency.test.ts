import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import {
  SINGLE_ARTICLE_PRICE,
  fcfaToEur,
  isEuroProvider,
  formatAmountWithCurrency
} from './currency';
import { FileRepository, hashPassword, verifyPassword } from '../server/repository';

test('currency conversions match official 1 EUR = 655.957 FCFA parity', () => {
  assert.equal(SINGLE_ARTICLE_PRICE, 500);
  assert.equal(fcfaToEur(500), 0.76);
  assert.equal(fcfaToEur(1200), 1.83);
  assert.equal(fcfaToEur(4000), 6.1);
  assert.equal(fcfaToEur(10000), 15.24);
});

test('provider currency classification distinguishes Mobile Money (FCFA) and International (EUR)', () => {
  assert.equal(isEuroProvider('Wave'), false);
  assert.equal(isEuroProvider('Orange Money'), false);
  assert.equal(isEuroProvider('MTN Mobile Money'), false);
  assert.equal(isEuroProvider('PayPal'), true);
  assert.equal(isEuroProvider('Apple Pay'), true);
  assert.equal(isEuroProvider('Carte bancaire'), true);
  assert.match(formatAmountWithCurrency(6.1, 'EUR'), /6,10.*€/);
  assert.match(formatAmountWithCurrency(4000, 'FCFA'), /4[\s\u00a0\u202f]000 FCFA/);
});

test('scrypt password hashing verifies valid passwords and rejects wrong ones', () => {
  const hash = hashPassword('SecretPass123!');
  assert.ok(hash.startsWith('scrypt:'));
  assert.equal(verifyPassword('SecretPass123!', hash), true);
  assert.equal(verifyPassword('WrongPass', hash), false);
});

test('FileRepository persists guest purchases and subscriber data across reloads', () => {
  const tmpFile = path.join(os.tmpdir(), `letemps-test-${Date.now()}.json`);
  try {
    const repo1 = new FileRepository(tmpFile);
    const initial = repo1.getState();
    assert.ok(initial.articles.length > 0);
    assert.equal(initial.offers.length, 3);
    assert.deepEqual(
      initial.offers.map(o => o.priceAmount),
      [1200, 4000, 10000]
    );

    repo1.mutate(db => {
      db.guestAccesses.push({
        id: 'guest_test_1',
        guestToken: 'tok_test_1',
        pseudo: 'AbidjanReader',
        phone: '+2250701020304',
        purchasedArticleIds: ['act-1'],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    });

    // Reload from disk in a fresh instance
    const repo2 = new FileRepository(tmpFile);
    const reloaded = repo2.getState();
    assert.equal(reloaded.guestAccesses.length, 1);
    assert.equal(reloaded.guestAccesses[0].pseudo, 'AbidjanReader');
    assert.deepEqual(reloaded.guestAccesses[0].purchasedArticleIds, ['act-1']);
  } finally {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
});
