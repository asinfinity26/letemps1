/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Article } from './mockData';

export const HEADLINE_ROTATION_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes

export function getFeaturedHeadlinePool(articles: Article[]): Article[] {
  if (!articles.length) return [];
  const featured = articles.filter(a => a.is_featured);
  const pool = featured.length > 0 ? featured : articles;
  return [...pool].sort((a, b) => b.published_at.localeCompare(a.published_at));
}

export function getScheduledHeadlineIndex(
  nowMs: number,
  total: number,
  intervalMs: number = HEADLINE_ROTATION_INTERVAL_MS
): number {
  if (total <= 0 || intervalMs <= 0) return 0;
  const slot = Math.floor(Math.max(0, nowMs) / intervalMs);
  return slot % total;
}

export function getMsUntilNextHeadlineRotation(
  nowMs: number,
  intervalMs: number = HEADLINE_ROTATION_INTERVAL_MS
): number {
  if (intervalMs <= 0) return HEADLINE_ROTATION_INTERVAL_MS;
  const remainder = ((nowMs % intervalMs) + intervalMs) % intervalMs;
  return intervalMs - remainder;
}
