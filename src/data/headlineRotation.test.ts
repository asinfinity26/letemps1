import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  HEADLINE_ROTATION_INTERVAL_MS,
  getFeaturedHeadlinePool,
  getMsUntilNextHeadlineRotation,
  getScheduledHeadlineIndex
} from './headlineRotation.ts';
import {
  INITIAL_ARTICLES,
  INITIAL_EDITIONS,
  REVUE_DE_PRESSE_COVERS,
  RUBRICS,
  type Article
} from './mockData.ts';
import { SEED_MEDIA } from './demoSeed.ts';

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

test('December 2026 visuals exclusively headline À la Une and never invent authors', () => {
  const pool = getFeaturedHeadlinePool(INITIAL_ARTICLES);
  assert.ok(pool.length >= 10, `Expected at least 10 featured December articles, got ${pool.length}`);
  for (const art of pool) {
    assert.ok(
      art.published_at.startsWith('2026-12-'),
      `Featured article ${art.id} should be from December 2026, got ${art.published_at}`
    );
    assert.equal(art.author, '', `December visual article ${art.id} must not invent an author`);
  }

  const decArticles = INITIAL_ARTICLES.filter(a => a.published_at.startsWith('2026-12-'));
  assert.equal(decArticles.length, 34);
  for (const art of decArticles) {
    assert.equal(art.author, '', `Article ${art.id} must have empty author`);
    const diskPath = path.join(process.cwd(), 'public', art.image_url.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing image on disk for ${art.id}: ${diskPath}`);
  }

  assert.ok(RUBRICS.some(r => r.slug === 'sante'), 'Santé rubric must exist');
  assert.ok(RUBRICS.some(r => r.slug === 'revue-de-presse'), 'Revue de presse rubric must exist');
  assert.equal(REVUE_DE_PRESSE_COVERS.length, 8);
  assert.equal(INITIAL_EDITIONS[0].number, 6560);

  const decMedia = SEED_MEDIA.filter(m => m.url.includes('WhatsApp_Image_2026-12-18'));
  assert.equal(decMedia.length, 42, 'All 42 unique December 2026 visuals must be in SEED_MEDIA');
  for (const m of decMedia) {
    assert.equal(m.addedBy, '', `Media ${m.id} must not invent an author`);
    const diskPath = path.join(process.cwd(), 'public', m.url.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing media image on disk for ${m.id}: ${diskPath}`);
  }
});

