/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ParsedFacebookArticle {
  title: string;
  excerpt: string;
  category: string;
  contentHtml: string;
  normalizedText: string;
}

export interface ExternalFeedPost {
  externalId: string;
  sourceUrl?: string;
  rawText: string;
  titleHint?: string;
  publishedAt: string;
  photoUrls: string[];
}

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  reason?: string;
}

const KNOWN_RUBRICS = [
  'Actualité',
  'Économie',
  'Société',
  'Faits divers',
  'Flash info',
  'Sport',
  'Portraits',
  'International'
] as const;

/**
 * Converts Unicode Mathematical Alphanumeric Symbols (often pasted on Facebook
 * for bold/italic headlines such as "𝐅𝐋𝐀𝐒𝐇 𝐈𝐍𝐅𝐎" or "𝗙𝗔𝗜𝗧𝗦 𝗗𝗜𝗩𝗘𝗥𝗦")
 * back into standard Latin letters and ASCII digits.
 */
export function normalizeFacebookUnicode(input: string): string {
  if (!input) return '';
  let out = '';
  for (const ch of input) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) {
      out += ch;
      continue;
    }
    const mapped = mapMathCodePoint(cp);
    out += mapped !== null ? mapped : ch;
  }
  return out
    .replace(/\r\n/g, '\n')
    .replace(/\u00A0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function mapMathCodePoint(cp: number): string | null {
  // Mathematical Bold / Italic / Bold Italic / Sans-Serif / Sans-Serif Bold / Monospace
  const upperRanges: [number, number][] = [
    [0x1d400, 0x1d419], // Bold A-Z
    [0x1d434, 0x1d44d], // Italic A-Z
    [0x1d468, 0x1d481], // Bold Italic A-Z
    [0x1d5a0, 0x1d5b9], // Sans-Serif A-Z
    [0x1d5d4, 0x1d5ed], // Sans-Serif Bold A-Z
    [0x1d608, 0x1d621], // Sans-Serif Italic A-Z
    [0x1d63c, 0x1d655], // Sans-Serif Bold Italic A-Z
    [0x1d670, 0x1d689] // Monospace A-Z
  ];
  for (const [start, end] of upperRanges) {
    if (cp >= start && cp <= end) {
      return String.fromCharCode(65 + (cp - start));
    }
  }

  const lowerRanges: [number, number][] = [
    [0x1d41a, 0x1d433], // Bold a-z
    [0x1d44e, 0x1d467], // Italic a-z
    [0x1d482, 0x1d49b], // Bold Italic a-z
    [0x1d5ba, 0x1d5d3], // Sans-Serif a-z
    [0x1d5ee, 0x1d607], // Sans-Serif Bold a-z
    [0x1d622, 0x1d63b], // Sans-Serif Italic a-z
    [0x1d656, 0x1d66f], // Sans-Serif Bold Italic a-z
    [0x1d68a, 0x1d6a3] // Monospace a-z
  ];
  for (const [start, end] of lowerRanges) {
    if (cp >= start && cp <= end) {
      return String.fromCharCode(97 + (cp - start));
    }
  }

  const digitRanges: [number, number][] = [
    [0x1d7ce, 0x1d7d7], // Bold 0-9
    [0x1d7e2, 0x1d7eb], // Sans-Serif 0-9
    [0x1d7ec, 0x1d7f5], // Sans-Serif Bold 0-9
    [0x1d7f6, 0x1d7ff] // Monospace 0-9
  ];
  for (const [start, end] of digitRanges) {
    if (cp >= start && cp <= end) {
      return String.fromCharCode(48 + (cp - start));
    }
  }

  return null;
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

export function stripHtmlToText(html: string): string {
  if (!html) return '';
  const withBreaks = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, '\n\n')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '');
  return normalizeFacebookUnicode(decodeHtmlEntities(withBreaks));
}

function stripDiacritics(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Automatically maps Facebook post headlines & body text to one of the official
 * Le Temps rubrics.
 */
export function detectRubricFromText(rawText: string, fallback = 'Actualité'): string {
  const normalized = normalizeFacebookUnicode(rawText);
  if (!normalized) return fallback;

  const folded = stripDiacritics(normalized).toLowerCase();
  const firstTwoLines = stripDiacritics(
    normalized
      .split('\n')
      .slice(0, 2)
      .join(' ')
  ).toLowerCase();

  // Explicit leading labels commonly used on Le Temps Facebook graphics/posts
  if (/\b(flash\s*infos?|breaking|alerte\s*info|urgent|derniere\s*minute)\b/.test(firstTwoLines)) {
    return 'Flash info';
  }
  if (/\b(faits?\s*divers?|incendie|drame|accident|braquage|homicide|arrestation|gendarmerie|police\s*nationale)\b/.test(firstTwoLines)) {
    return 'Faits divers';
  }
  if (/\b(sport|football|elephants|can\b|ligue\s*des\s*champions|fifa|caf\b|ballon\s*d'or|basket|athletisme)\b/.test(firstTwoLines)) {
    return 'Sport';
  }
  if (/\b(economie|finance|brvm|banque|investissement|pib|fmi|agriculture|cacao|port\s*autonome|budget)\b/.test(firstTwoLines)) {
    return 'Économie';
  }
  if (/\b(portrait|hommage|parcours|interview|rencontre\s*avec)\b/.test(firstTwoLines)) {
    return 'Portraits';
  }
  if (/\b(international|monde|onu|cedeao|union\s*africaine|europe|etats-unis|ukraine|moyen-orient|diplomatie)\b/.test(firstTwoLines)) {
    return 'International';
  }
  if (/\b(societe|education|sante|universite|jeunesse|femmes|culture|urbanisme|abidjan|transport)\b/.test(firstTwoLines)) {
    return 'Société';
  }
  if (/\b(actualite|politique|gouvernement|conseil\s*des\s*ministres|assemblee|president|communique)\b/.test(firstTwoLines)) {
    return 'Actualité';
  }

  // Secondary keyword scan over the whole post
  if (/\b(flash\s*infos?)\b/.test(folded)) return 'Flash info';
  if (/\b(incendie|faits?\s*divers?|accident\s*mortel|cambriolage|sapeurs-pompiers)\b/.test(folded)) {
    return 'Faits divers';
  }
  if (/\b(football|elephants|match|tournoi|stade|buteur|selectionneur)\b/.test(folded)) {
    return 'Sport';
  }
  if (/\b(fcfa|croissance\s*economique|exportation|cacao|entreprise|investissement|inflation)\b/.test(folded)) {
    return 'Économie';
  }
  if (/\b(diplomatie|sommet\s*international|nations\s*unies|ambassade|union\s*europeenne)\b/.test(folded)) {
    return 'International';
  }
  if (/\b(hopital|ecole|universite|quartier|population|commune|social)\b/.test(folded)) {
    return 'Société';
  }

  return fallback;
}

export function isKnownRubric(category: string): boolean {
  return (KNOWN_RUBRICS as readonly string[]).includes(category);
}

/**
 * Strips leading rubric prefix markers (e.g. "FLASH INFO | ", "FAITS DIVERS : ")
 * from a headline so the article title reads cleanly on the site.
 */
function cleanHeadlinePrefix(line: string): string {
  return line
    .replace(
      /^(?:[\p{Emoji_Presentation}\p{Extended_Pictographic}\s•|/\-–—:*#]+)?(?:flash\s*infos?|faits?\s*divers?|actualit[eé]|sport|[eé]conomie|soci[eé]t[eé]|portraits?|international)\s*(?:[|:/\-–—•]+\s*)/iu,
      ''
    )
    .replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\s•|/\-–—]+/u, '')
    .trim();
}

function stripTrailingHashtagBlock(paragraphs: string[]): string[] {
  return paragraphs.filter(p => {
    const trimmed = p.trim();
    if (!trimmed) return false;
    // Skip lines made exclusively of hashtags (#LeTemps #Abidjan ...)
    const withoutTags = trimmed.replace(/#[\p{L}\p{N}_-]+/gu, '').trim();
    return withoutTags.length > 0;
  });
}

export function formatFacebookTextToHtml(rawText: string): string {
  const normalized = normalizeFacebookUnicode(rawText);
  if (!normalized) return '';
  const rawParagraphs = normalized
    .split(/\n{2,}/)
    .map(block => block.replace(/\n+/g, ' ').replace(/\s{2,}/g, ' ').trim())
    .filter(Boolean);

  const cleanParagraphs = stripTrailingHashtagBlock(rawParagraphs);
  const finalParagraphs = cleanParagraphs.length > 0 ? cleanParagraphs : rawParagraphs;

  return finalParagraphs.map(p => `<p>${escapeHtml(p)}</p>`).join('');
}

export function parseFacebookPostContent(
  rawText: string,
  options?: { titleHint?: string; categoryOverride?: string }
): ParsedFacebookArticle {
  const normalizedText = normalizeFacebookUnicode(rawText);
  const lines = normalizedText
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);

  const category =
    options?.categoryOverride && options.categoryOverride.trim()
      ? options.categoryOverride.trim()
      : detectRubricFromText(`${options?.titleHint || ''}\n${normalizedText}`);

  let rawTitle = (options?.titleHint ? normalizeFacebookUnicode(options.titleHint) : '') || lines[0] || '';
  rawTitle = cleanHeadlinePrefix(rawTitle) || rawTitle;

  // If the first line is just a short label like "FLASH INFO", promote the next line
  if (rawTitle.length < 12 && lines.length > 1) {
    const candidate = cleanHeadlinePrefix(lines[1]) || lines[1];
    if (candidate.length >= 12) {
      rawTitle = candidate;
    }
  }

  // If still a long single paragraph, take first sentence up to 125 chars
  if (rawTitle.length > 130) {
    const sentenceMatch = rawTitle.match(/^(.{25,125}?[.!?])(?:\s|$)/);
    if (sentenceMatch) {
      rawTitle = sentenceMatch[1].trim();
    } else {
      rawTitle = rawTitle.slice(0, 122).replace(/\s+\S*$/, '').trim() + '…';
    }
  }

  const title = rawTitle || 'Actualité Le Temps';

  const bodyLines = lines.filter(line => {
    const cleaned = cleanHeadlinePrefix(line) || line;
    return cleaned !== title && line !== rawTitle;
  });

  const excerptSource =
    bodyLines.find(l => l.replace(/#[\p{L}\p{N}_-]+/gu, '').trim().length > 20) ||
    lines.join(' ');

  const cleanExcerpt = excerptSource.replace(/#[\p{L}\p{N}_-]+/gu, '').replace(/\s{2,}/g, ' ').trim();
  const excerpt =
    cleanExcerpt.length > 210
      ? cleanExcerpt.slice(0, 206).replace(/\s+\S*$/, '').trim() + '…'
      : cleanExcerpt || title;

  const contentHtml = formatFacebookTextToHtml(normalizedText || title);

  return {
    title,
    excerpt,
    category,
    contentHtml,
    normalizedText
  };
}

/**
 * Checks whether an IPv4 or IPv6 address or hostname targets loopback, private,
 * or link-local network ranges (SSRF protection).
 */
function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;

  if (
    host === 'localhost' ||
    host === 'localhost.localdomain' ||
    host === '0.0.0.0' ||
    host === '::' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    return true;
  }

  // IPv6 private / link-local / mapped IPv4
  if (host.includes(':')) {
    if (
      host.startsWith('fe80:') ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('::ffff:127.') ||
      host.startsWith('::ffff:10.') ||
      host.startsWith('::ffff:192.168.') ||
      host.startsWith('::ffff:169.254.') ||
      /^::ffff:172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return true;
    }
    return false;
  }

  // Numeric decimal / hex IPv4 obfuscations (e.g. 2130706433 or 0x7f000001)
  if (/^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host)) {
    return true;
  }

  // Dotted IPv4 check
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map(Number);
    if (octets.some(n => n > 255)) return true;
    const [a, b] = octets;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local & cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast / reserved
  }

  // Must contain a public TLD dot
  if (!host.includes('.')) {
    return true;
  }

  return false;
}

/**
 * Validates that an external URL is strictly public HTTPS and does not target
 * internal/private hosts, embedded credentials, or dangerous schemes.
 */
export function validatePublicHttpsUrl(rawUrl: string): UrlValidationResult {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return { valid: false, reason: 'Adresse URL vide.' };
  }
  if (trimmed.length > 2048) {
    return { valid: false, reason: 'Adresse URL trop longue.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Format d’adresse URL invalide.' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Seules les adresses sécurisées HTTPS sont acceptées.' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'Les identifiants intégrés dans l’URL ne sont pas autorisés.' };
  }

  if (isPrivateOrLocalHostname(parsed.hostname)) {
    return { valid: false, reason: 'Les adresses locales ou privées ne sont pas autorisées.' };
  }

  return { valid: true, normalizedUrl: parsed.toString() };
}

export function isFacebookHost(urlString: string): boolean {
  const check = validatePublicHttpsUrl(urlString);
  if (!check.valid || !check.normalizedUrl) return false;
  const host = new URL(check.normalizedUrl).hostname.toLowerCase();
  return (
    host === 'facebook.com' ||
    host.endsWith('.facebook.com') ||
    host === 'fb.com' ||
    host.endsWith('.fb.com') ||
    host === 'fb.watch'
  );
}

/**
 * Validates an image URL stored on an article/media item.
 * Accepts:
 *  - local workspace paths starting with "/assets/"
 *  - safe base64 image data URLs ("data:image/jpeg;base64,..." etc.)
 *  - validated public HTTPS URLs
 */
export function isSafeMediaUrl(url: string): boolean {
  const trimmed = String(url || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/assets/')) return !trimmed.includes('..');
  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(trimmed)) {
    return trimmed.length <= 2_500_000;
  }
  return validatePublicHttpsUrl(trimmed).valid;
}

function extractImageUrlsFromHtml(html: string): string[] {
  const found: string[] = [];
  const regex = /<img[^>]+src=["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    const candidate = decodeHtmlEntities(match[1]).trim();
    const check = validatePublicHttpsUrl(candidate);
    if (check.valid && check.normalizedUrl && !found.includes(check.normalizedUrl)) {
      found.push(check.normalizedUrl);
    }
  }
  return found;
}

function extractXmlTag(block: string, tagName: string): string {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(re);
  return match ? match[1].trim() : '';
}

function extractXmlAttrValues(block: string, tagName: string, attrName: string): string[] {
  const results: string[] = [];
  const tagRe = new RegExp(`<${tagName}\\s+([^>]+?)/?>`, 'gi');
  let tagMatch: RegExpExecArray | null;
  while ((tagMatch = tagRe.exec(block)) !== null) {
    const attrs = tagMatch[1];
    const attrRe = new RegExp(`${attrName}=["']([^"']+)["']`, 'i');
    const attrMatch = attrs.match(attrRe);
    if (attrMatch && attrMatch[1]) {
      results.push(decodeHtmlEntities(attrMatch[1]).trim());
    }
  }
  return results;
}

/**
 * Parses a JSON Feed (v1/v1.1) or RSS 2.0 / Atom XML feed (such as RSS.app or FetchRSS
 * Facebook Page feeds) into normalized posts with all extracted photo URLs.
 */
export function parseRssOrJsonFeed(body: string, contentType = ''): ExternalFeedPost[] {
  const trimmed = (body || '').trim();
  if (!trimmed) return [];

  const looksJson =
    contentType.toLowerCase().includes('json') ||
    trimmed.startsWith('{') ||
    trimmed.startsWith('[');

  if (looksJson) {
    try {
      const parsed = JSON.parse(trimmed) as {
        items?: Array<Record<string, unknown>>;
      };
      const items = Array.isArray(parsed)
        ? (parsed as Array<Record<string, unknown>>)
        : Array.isArray(parsed?.items)
        ? parsed.items
        : [];

      const posts: ExternalFeedPost[] = [];
      for (const item of items) {
        const externalId = String(item.id || item.url || item.external_url || '').trim();
        const urlCandidate = String(item.url || item.external_url || '').trim();
        const validLink = validatePublicHttpsUrl(urlCandidate).normalizedUrl;
        const titleHint = typeof item.title === 'string' ? decodeHtmlEntities(item.title).trim() : '';
        const htmlBody = typeof item.content_html === 'string' ? item.content_html : '';
        const textBody =
          typeof item.content_text === 'string'
            ? item.content_text
            : typeof item.summary === 'string'
            ? item.summary
            : stripHtmlToText(htmlBody);

        const rawText = normalizeFacebookUnicode(textBody || titleHint);
        if (!rawText) continue;

        const photos = new Set<string>();
        const directImage = typeof item.image === 'string' ? item.image : typeof item.banner_image === 'string' ? item.banner_image : '';
        if (directImage) {
          const check = validatePublicHttpsUrl(directImage);
          if (check.valid && check.normalizedUrl) photos.add(check.normalizedUrl);
        }
        if (Array.isArray(item.attachments)) {
          for (const att of item.attachments as Array<Record<string, unknown>>) {
            const attUrl = typeof att?.url === 'string' ? att.url : '';
            const mime = typeof att?.mime_type === 'string' ? att.mime_type : '';
            if (attUrl && (!mime || mime.startsWith('image/'))) {
              const check = validatePublicHttpsUrl(attUrl);
              if (check.valid && check.normalizedUrl) photos.add(check.normalizedUrl);
            }
          }
        }
        for (const imgUrl of extractImageUrlsFromHtml(htmlBody)) {
          photos.add(imgUrl);
        }

        const publishedRaw = String(item.date_published || item.date_modified || '');
        const publishedDate = publishedRaw && !Number.isNaN(Date.parse(publishedRaw))
          ? new Date(publishedRaw).toISOString()
          : new Date().toISOString();

        posts.push({
          externalId: externalId || validLink || `json_${posts.length}_${rawText.slice(0, 24)}`,
          sourceUrl: validLink,
          rawText,
          titleHint: titleHint || undefined,
          publishedAt: publishedDate,
          photoUrls: Array.from(photos)
        });
      }
      return posts;
    } catch {
      return [];
    }
  }

  // RSS 2.0 <item> or Atom <entry>
  const blocks: string[] = [];
  const itemRe = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let m: RegExpExecArray | null;
  while ((m = itemRe.exec(trimmed)) !== null) {
    blocks.push(m[1]);
  }
  if (blocks.length === 0) {
    const entryRe = /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi;
    while ((m = entryRe.exec(trimmed)) !== null) {
      blocks.push(m[1]);
    }
  }

  const posts: ExternalFeedPost[] = [];
  for (const block of blocks) {
    const rawTitle = stripHtmlToText(extractXmlTag(block, 'title'));
    const rawContentEncoded = extractXmlTag(block, 'content:encoded');
    const rawDescription = extractXmlTag(block, 'description') || extractXmlTag(block, 'summary') || extractXmlTag(block, 'content');
    const htmlPayload = decodeHtmlEntities(rawContentEncoded || rawDescription);
    const bodyText = stripHtmlToText(htmlPayload);
    const rawText = normalizeFacebookUnicode(bodyText || rawTitle);
    if (!rawText) continue;

    const guid = stripHtmlToText(extractXmlTag(block, 'guid') || extractXmlTag(block, 'id'));
    const linkTag = stripHtmlToText(extractXmlTag(block, 'link'));
    const atomLink = extractXmlAttrValues(block, 'link', 'href')[0] || '';
    const linkCandidate = linkTag || atomLink;
    const validLink = validatePublicHttpsUrl(linkCandidate).normalizedUrl;

    const pubDateStr = stripHtmlToText(
      extractXmlTag(block, 'pubDate') ||
        extractXmlTag(block, 'published') ||
        extractXmlTag(block, 'updated')
    );
    const publishedAt =
      pubDateStr && !Number.isNaN(Date.parse(pubDateStr))
        ? new Date(pubDateStr).toISOString()
        : new Date().toISOString();

    const photos = new Set<string>();
    const mediaUrls = [
      ...extractXmlAttrValues(block, 'media:content', 'url'),
      ...extractXmlAttrValues(block, 'media:thumbnail', 'url'),
      ...extractXmlAttrValues(block, 'enclosure', 'url'),
      ...extractImageUrlsFromHtml(htmlPayload)
    ];
    for (const candidate of mediaUrls) {
      const check = validatePublicHttpsUrl(candidate);
      if (check.valid && check.normalizedUrl) {
        photos.add(check.normalizedUrl);
      }
    }

    posts.push({
      externalId: guid || validLink || `rss_${posts.length}_${rawText.slice(0, 24)}`,
      sourceUrl: validLink,
      rawText,
      titleHint: rawTitle || undefined,
      publishedAt,
      photoUrls: Array.from(photos)
    });
  }

  return posts;
}
