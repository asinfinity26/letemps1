/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  RESISTE_CHANNEL_URL,
  extractChannelIdFromHtml,
  parseYouTubeAtomFeed,
  type EmissionVideoItem
} from '../data/youtubeResiste.ts';

export interface ResisteFeedResult {
  ok: boolean;
  channelUrl: string;
  channelId: string | null;
  fetchedAt: string;
  videos: EmissionVideoItem[];
  cached?: boolean;
  error?: string;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 8000;
const DEFAULT_RESISTE_CHANNEL_ID = 'UCiESZX1MS2IvK8fECl7eR2A';
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

let cachedChannelId: string | null =
  process.env.YOUTUBE_RESISTE_CHANNEL_ID?.trim() || DEFAULT_RESISTE_CHANNEL_ID;
let cachedFeed: { expiresAt: number; result: ResisteFeedResult } | null = null;

async function fetchWithTimeout(url: string, accept: string): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': BROWSER_UA,
        'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
        Accept: accept
      }
    });
  } finally {
    clearTimeout(timeout);
  }
}

async function resolveResisteChannelId(): Promise<string | null> {
  if (cachedChannelId && /^UC[a-zA-Z0-9_-]{22}$/.test(cachedChannelId)) {
    return cachedChannelId;
  }

  // Strictly fixed official YouTube RESISTE channel URL (no user-controlled host)
  const urlsToTry = [
    'https://www.youtube.com/@resistemedia?ucbcb=1',
    'https://www.youtube.com/@resistemedia/videos?ucbcb=1'
  ];

  for (const url of urlsToTry) {
    try {
      const res = await fetchWithTimeout(url, 'text/html,application/xhtml+xml');
      if (!res.ok) continue;
      const html = await res.text();
      const extracted = extractChannelIdFromHtml(html);
      if (extracted) {
        cachedChannelId = extracted;
        return extracted;
      }
    } catch {
      // Try next URL
    }
  }

  return null;
}

export async function fetchResisteYouTubeFeed(forceRefresh = false): Promise<ResisteFeedResult> {
  if (!forceRefresh && cachedFeed && cachedFeed.expiresAt > Date.now()) {
    return { ...cachedFeed.result, cached: true };
  }

  const fetchedAt = new Date().toISOString();

  try {
    const channelId = await resolveResisteChannelId();
    if (!channelId) {
      return {
        ok: false,
        channelUrl: RESISTE_CHANNEL_URL,
        channelId: null,
        fetchedAt,
        videos: [],
        error: 'Identifiant de la chaîne YouTube RESISTE temporairement indisponible.'
      };
    }

    const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
    const res = await fetchWithTimeout(feedUrl, 'application/atom+xml,application/xml,text/xml');
    if (!res.ok) {
      return {
        ok: false,
        channelUrl: RESISTE_CHANNEL_URL,
        channelId,
        fetchedAt,
        videos: [],
        error: `Flux RSS YouTube RESISTE indisponible (HTTP ${res.status}).`
      };
    }

    const xml = await res.text();
    const videos = parseYouTubeAtomFeed(xml);

    const result: ResisteFeedResult = {
      ok: true,
      channelUrl: RESISTE_CHANNEL_URL,
      channelId,
      fetchedAt,
      videos
    };

    cachedFeed = {
      expiresAt: Date.now() + CACHE_TTL_MS,
      result
    };

    return result;
  } catch (error) {
    return {
      ok: false,
      channelUrl: RESISTE_CHANNEL_URL,
      channelId: cachedChannelId,
      fetchedAt,
      videos: [],
      error:
        error instanceof Error
          ? error.message
          : 'Impossible de contacter le flux YouTube RESISTE.'
    };
  }
}
