import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HEADLINE_ROTATION_INTERVAL_MS,
  getFeaturedHeadlinePool,
  getMsUntilNextHeadlineRotation,
  getScheduledHeadlineIndex
} from './headlineRotation.ts';
import type { Article } from './mockData.ts';

function makeArticle(id: string, publishedAt: string, isFeatured: boolean): Article {
  return {
    id,
    title: `Titre ${id}`,
    excerpt: 'Résumé',
    category: 'Actualité',
    author: 'Rédaction Le Temps',
    image_url: '/assets/aistudio/3_e210e1a5.jpg',
    is_premium: false,
    status: 'published',
    is_featured: isFeatured,
    published_at: publishedAt,
    views: 100,
    content: '<p>Contenu</p>'
  };
}

test('HEADLINE_ROTATION_INTERVAL_MS equals exactly 10 minutes', () => {
  assert.equal(HEADLINE_ROTATION_INTERVAL_MS, 600_000);
});

test('getFeaturedHeadlinePool returns featured articles sorted newest-first with fallback', () => {
  const list = [
    makeArticle('a1', '2026-12-10T10:00:00', true),
    makeArticle('a2', '2026-12-17T12:00:00', false),
    makeArticle('a3', '2026-12-17T11:30:00', true)
  ];
  const pool = getFeaturedHeadlinePool(list);
  assert.deepEqual(pool.map(a => a.id), ['a3', 'a1']);

  const nonFeatured = [
    makeArticle('b1', '2026-12-10T10:00:00', false),
    makeArticle('b2', '2026-12-17T12:00:00', false)
  ];
  assert.deepEqual(getFeaturedHeadlinePool(nonFeatured).map(a => a.id), ['b2', 'b1']);
});

test('getScheduledHeadlineIndex rotates every 10 minutes and wraps around pool length', () => {
  const base = 1_800_000_000_000; // exact multiple of 600_000
  assert.equal(getScheduledHeadlineIndex(base, 4), 0);
  assert.equal(getScheduledHeadlineIndex(base + 599_999, 4), 0);
  assert.equal(getScheduledHeadlineIndex(base + 600_000, 4), 1);
  assert.equal(getScheduledHeadlineIndex(base + 1_200_000, 4), 2);
  assert.equal(getScheduledHeadlineIndex(base + 1_800_000, 4), 3);
  assert.equal(getScheduledHeadlineIndex(base + 2_400_000, 4), 0);
});

test('getMsUntilNextHeadlineRotation returns exact positive delay to next 10-min boundary', () => {
  assert.equal(getMsUntilNextHeadlineRotation(600_000), 600_000);
  assert.equal(getMsUntilNextHeadlineRotation(600_001), 599_999);
  assert.equal(getMsUntilNextHeadlineRotation(1_199_500), 500);
});
