/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type EmissionRubricKey =
  | 'grand-format'
  | 'cmon-crush'
  | 'tranche-de-vie'
  | 'temps-emploi';

export interface EmissionVideoItem {
  id: string;
  show: string;
  rubricKey: EmissionRubricKey;
  title: string;
  duration: string;
  guest: string;
  date: string;
  publishedAt?: string;
  views: number;
  videoId: string;
  description: string;
  thumbnail: string;
  source?: 'youtube_rss' | 'manual' | 'seed';
}

export const RESISTE_CHANNEL_HANDLE = '@resistemedia';
export const RESISTE_CHANNEL_URL = 'https://www.youtube.com/@resistemedia';

export const EMISSION_SHOW_LABELS: Record<EmissionRubricKey, string> = {
  'grand-format': 'Le Grand Moment',
  'cmon-crush': "C'mon Crush",
  'tranche-de-vie': 'Tranches de vie',
  'temps-emploi': "Le Temps de l'Emploi"
};

const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extracts a valid 11-character YouTube video ID from any standard YouTube URL
 * (watch?v=, youtu.be/, shorts/, embed/, live/) or raw ID.
 */
export function extractYouTubeVideoId(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  if (YOUTUBE_ID_PATTERN.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase();
    const isYouTubeHost =
      host === 'youtu.be' ||
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com' ||
      host === 'www.youtube-nocookie.com';
    if (!isYouTubeHost) return '';

    if (host === 'youtu.be') {
      const seg = url.pathname.replace(/^\/+/, '').split('/')[0] || '';
      return YOUTUBE_ID_PATTERN.test(seg) ? seg : '';
    }

    const vParam = url.searchParams.get('v') || '';
    if (YOUTUBE_ID_PATTERN.test(vParam)) {
      return vParam;
    }

    const segments = url.pathname.split('/').filter(Boolean);
    if (
      segments.length >= 2 &&
      ['embed', 'shorts', 'live', 'v', 'vi'].includes(segments[0].toLowerCase()) &&
      YOUTUBE_ID_PATTERN.test(segments[1])
    ) {
      return segments[1];
    }
  } catch {
    return '';
  }

  return '';
}

/**
 * Validates that an optional Edition PDF link uses HTTPS (or is empty).
 * Rejects javascript:, data:, file:, or malformed URLs.
 */
export function isSafeEditionPdfUrl(rawUrl: string | undefined): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return true;
  if (trimmed.length > 1000) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function decodeXmlEntities(input: string): string {
  if (!input) return '';
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'");
}

export function normalizeYouTubeText(text: string): string {
  if (!text) return '';
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, m => m)
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeForMatch(text: string): string {
  return normalizeYouTubeText(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, "'");
}

/**
 * Classifies a YouTube RESISTE video into one of the 4 official Le Temps / Résiste shows.
 */
export function classifyResisteVideo(
  title: string,
  description = ''
): { rubricKey: EmissionRubricKey; show: string } {
  const haystack = `${normalizeForMatch(title)} ${normalizeForMatch(description)}`;

  if (
    haystack.includes("c'mon crush") ||
    haystack.includes('cmon crush') ||
    haystack.includes('c mon crush') ||
    haystack.includes('soraya')
  ) {
    return { rubricKey: 'cmon-crush', show: EMISSION_SHOW_LABELS['cmon-crush'] };
  }

  if (
    haystack.includes('tranche de vie') ||
    haystack.includes('tranches de vie') ||
    haystack.includes('tranches de vies')
  ) {
    return { rubricKey: 'tranche-de-vie', show: EMISSION_SHOW_LABELS['tranche-de-vie'] };
  }

  if (
    haystack.includes("temps de l'emploi") ||
    haystack.includes('offres de la semaine') ||
    haystack.includes('recrutement') ||
    haystack.includes('emploi')
  ) {
    return { rubricKey: 'temps-emploi', show: EMISSION_SHOW_LABELS['temps-emploi'] };
  }

  return { rubricKey: 'grand-format', show: EMISSION_SHOW_LABELS['grand-format'] };
}

export function formatFrVideoDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate || '';
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(parsed);
  } catch {
    return isoDate.slice(0, 10);
  }
}

export function extractChannelIdFromHtml(html: string): string | null {
  if (!html) return null;
  const patterns = [
    /feeds\/videos\.xml\?channel_id=(UC[a-zA-Z0-9_-]{22})/,
    /"channelId"\s*:\s*"(UC[a-zA-Z0-9_-]{22})"/,
    /"externalId"\s*:\s*"(UC[a-zA-Z0-9_-]{22})"/,
    /<meta\s+itemprop="identifier"\s+content="(UC[a-zA-Z0-9_-]{22})"/i,
    /<meta\s+itemprop="channelId"\s+content="(UC[a-zA-Z0-9_-]{22})"/i
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }
  return null;
}

function readTagText(block: string, tagName: string): string {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`<${escaped}[^>]*>([\\s\\S]*?)<\\/${escaped}>`, 'i');
  const match = block.match(regex);
  return match ? decodeXmlEntities(match[1]).trim() : '';
}

/**
 * Parses YouTube's official Atom XML feed (`feeds/videos.xml?channel_id=...`).
 */
export function parseYouTubeAtomFeed(xml: string): EmissionVideoItem[] {
  if (!xml || !xml.includes('<entry')) return [];

  const entries = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
  const results: EmissionVideoItem[] = [];
  const seen = new Set<string>();

  for (const entry of entries) {
    const rawVideoId = readTagText(entry, 'yt:videoId');
    const videoId = extractYouTubeVideoId(rawVideoId);
    if (!videoId || seen.has(videoId)) continue;
    seen.add(videoId);

    const title = normalizeYouTubeText(readTagText(entry, 'title')) || 'Émission Résiste Média';
    const publishedAt = readTagText(entry, 'published') || new Date().toISOString();
    const rawDescription = normalizeYouTubeText(readTagText(entry, 'media:description'));
    const description =
      rawDescription.slice(0, 420) ||
      'Retrouvez cette vidéo récente sur la chaîne officielle YouTube RESISTE.';

    const viewsMatch = entry.match(/<media:statistics[^>]*\bviews="(\d+)"/i);
    const views = viewsMatch ? Math.max(0, parseInt(viewsMatch[1], 10) || 0) : 0;

    const thumbMatch = entry.match(/<media:thumbnail[^>]*\burl="([^"]+)"/i);
    const thumbnail =
      (thumbMatch && decodeXmlEntities(thumbMatch[1])) ||
      `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

    const { rubricKey, show } = classifyResisteVideo(title, description);

    results.push({
      id: `yt_${videoId}`,
      videoId,
      show,
      rubricKey,
      title,
      duration: 'YouTube RESISTE',
      guest: '',
      date: formatFrVideoDate(publishedAt),
      publishedAt,
      views,
      description,
      thumbnail,
      source: 'youtube_rss'
    });
  }

  return results;
}

/**
 * Merges editorial/manual videos, live YouTube RSS videos, and seed videos without duplicates.
 * Precedence on duplicate videoId: earlier source array wins (e.g. manual editorial > live RSS > seed).
 */
export function mergeEmissionVideos(
  manualVideos: EmissionVideoItem[],
  liveRssVideos: EmissionVideoItem[],
  seedVideos: EmissionVideoItem[]
): EmissionVideoItem[] {
  const byVideoId = new Map<string, EmissionVideoItem>();
  const withoutVideoId: EmissionVideoItem[] = [];
  const seenIds = new Set<string>();

  const ingest = (items: EmissionVideoItem[]) => {
    for (const item of items) {
      const cleanVid = extractYouTubeVideoId(item.videoId);
      if (cleanVid) {
        if (!byVideoId.has(cleanVid)) {
          byVideoId.set(cleanVid, { ...item, videoId: cleanVid });
        }
      } else if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        withoutVideoId.push({ ...item });
      }
    }
  };

  ingest(manualVideos);
  ingest(liveRssVideos);
  ingest(seedVideos);

  const combined = [...byVideoId.values(), ...withoutVideoId];
  return combined.sort((a, b) => {
    const aTime = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const bTime = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    const aValid = Number.isFinite(aTime) ? aTime : 0;
    const bValid = Number.isFinite(bTime) ? bTime : 0;
    if (bValid !== aValid) return bValid - aValid;
    return 0;
  });
}
