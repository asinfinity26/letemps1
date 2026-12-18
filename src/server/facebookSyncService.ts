/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Article } from '../data/mockData.ts';
import type {
  FacebookLinkPreview,
  FacebookQuickImportPayload,
  FacebookSyncConfig,
  FacebookSyncLog,
  FacebookSyncSource,
  FacebookSyncSummary,
  MediaItem,
  TeamActivity
} from '../data/types.ts';
import {
  decodeHtmlEntities,
  isFacebookHost,
  isSafeMediaUrl,
  parseFacebookPostContent,
  parseRssOrJsonFeed,
  validatePublicHttpsUrl,
  type ExternalFeedPost
} from '../data/facebookParser.ts';
import type { FileRepository, PersistedDatabase } from './repository.ts';

const FETCH_TIMEOUT_MS = 8000;
const MAX_FEED_BYTES = 2 * 1024 * 1024; // 2 MB cap
const DEFAULT_FALLBACK_IMAGE = '/assets/aistudio/1_f1f4cdb2.jpg';

export function createDefaultFacebookSyncConfig(): FacebookSyncConfig {
  return {
    pageUrl: 'https://www.facebook.com/',
    feedUrl: (process.env.FACEBOOK_FEED_URL || '').trim(),
    autoSyncEnabled: true,
    intervalMinutes: 10,
    autoPublish: true,
    markAsFeatured: true,
    lastSyncedAt: null,
    lastStatus: 'idle',
    lastMessage: 'En attente d’une première synchronisation.',
    recentLogs: []
  };
}

export function isMetaGraphConfigured(): boolean {
  return Boolean(
    process.env.FACEBOOK_PAGE_ID?.trim() &&
      process.env.FACEBOOK_PAGE_ACCESS_TOKEN?.trim()
  );
}

async function readTextWithLimit(res: Response, maxBytes: number): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) {
    const text = await res.text();
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      throw new Error('Réponse distante trop volumineuse.');
    }
    return text;
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error('Réponse distante trop volumineuse (> 2 Mo).');
      }
      chunks.push(value);
    }
  }
  return Buffer.concat(chunks).toString('utf8');
}

interface MetaAttachmentNode {
  media?: {
    image?: { src?: string };
  };
  title?: string;
  description?: string;
  subattachments?: {
    data?: MetaAttachmentNode[];
  };
}

interface MetaPostNode {
  id?: string;
  message?: string;
  created_time?: string;
  full_picture?: string;
  permalink_url?: string;
  attachments?: {
    data?: MetaAttachmentNode[];
  };
}

function collectMetaAttachmentPhotos(nodes?: MetaAttachmentNode[]): string[] {
  if (!Array.isArray(nodes)) return [];
  const photos = new Set<string>();
  for (const node of nodes) {
    const src = node?.media?.image?.src;
    if (src && validatePublicHttpsUrl(src).valid) {
      photos.add(src);
    }
    if (node?.subattachments?.data) {
      for (const sub of collectMetaAttachmentPhotos(node.subattachments.data)) {
        photos.add(sub);
      }
    }
  }
  return Array.from(photos);
}

/**
 * Fetches latest posts from the official Meta Graph API v22.0 using server-side
 * FACEBOOK_PAGE_ID and FACEBOOK_PAGE_ACCESS_TOKEN environment variables.
 */
export async function fetchMetaGraphPosts(limit = 15): Promise<ExternalFeedPost[]> {
  const pageId = (process.env.FACEBOOK_PAGE_ID || '').trim();
  const accessToken = (process.env.FACEBOOK_PAGE_ACCESS_TOKEN || '').trim();
  if (!pageId || !accessToken) {
    throw new Error(
      'Identifiants Meta Graph API non configurés dans les variables serveur.'
    );
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(pageId)) {
    throw new Error('FACEBOOK_PAGE_ID invalide.');
  }

  const fields =
    'id,message,created_time,full_picture,permalink_url,attachments{media,subattachments,title,description,type}';
  const url = `https://graph.facebook.com/v22.0/${encodeURIComponent(pageId)}/posts?fields=${encodeURIComponent(
    fields
  )}&limit=${Math.min(Math.max(limit, 1), 25)}`;

  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json'
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
  });

  if (!res.ok) {
    throw new Error(`Meta Graph API a retourné le statut HTTP ${res.status}.`);
  }

  const rawBody = await readTextWithLimit(res, MAX_FEED_BYTES);
  const json = JSON.parse(rawBody) as {
    data?: MetaPostNode[];
    error?: { message?: string };
  };

  if (json.error?.message) {
    throw new Error(`Erreur Meta Graph API : ${json.error.message}`);
  }

  const posts: ExternalFeedPost[] = [];
  for (const node of json.data || []) {
    const firstAttachment = node.attachments?.data?.[0];
    const text = (
      node.message ||
      firstAttachment?.description ||
      firstAttachment?.title ||
      ''
    ).trim();
    if (!text) continue;

    const photoSet = new Set<string>();
    if (node.full_picture && validatePublicHttpsUrl(node.full_picture).valid) {
      photoSet.add(node.full_picture);
    }
    for (const attPhoto of collectMetaAttachmentPhotos(node.attachments?.data)) {
      photoSet.add(attPhoto);
    }

    const validPermalink = node.permalink_url
      ? validatePublicHttpsUrl(node.permalink_url).normalizedUrl
      : undefined;

    posts.push({
      externalId: String(node.id || validPermalink || `fb_${Date.now()}_${posts.length}`),
      sourceUrl: validPermalink,
      rawText: text,
      titleHint: firstAttachment?.title || undefined,
      publishedAt:
        node.created_time && !Number.isNaN(Date.parse(node.created_time))
          ? new Date(node.created_time).toISOString()
          : new Date().toISOString(),
      photoUrls: Array.from(photoSet)
    });
  }

  return posts;
}

/**
 * Fetches and parses an admin-configured public HTTPS RSS or JSON feed URL.
 */
export async function fetchPublicFeedPosts(feedUrl: string): Promise<ExternalFeedPost[]> {
  const check = validatePublicHttpsUrl(feedUrl);
  if (!check.valid || !check.normalizedUrl) {
    throw new Error(check.reason || 'Adresse de flux RSS/JSON invalide.');
  }

  const res = await fetch(check.normalizedUrl, {
    method: 'GET',
    redirect: 'follow',
    headers: {
      'User-Agent': 'LeTempsEditorialSync/1.0 (+https://letemps.ci)',
      Accept: 'application/rss+xml, application/atom+xml, application/xml, application/json, text/xml'
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
  });

  // Re-validate final redirect destination to prevent redirect-to-private-IP SSRF
  if (res.url) {
    const finalCheck = validatePublicHttpsUrl(res.url);
    if (!finalCheck.valid) {
      throw new Error('Redirection bloquée vers une adresse non autorisée.');
    }
  }

  if (!res.ok) {
    throw new Error(`Le flux distant a retourné le statut HTTP ${res.status}.`);
  }

  const body = await readTextWithLimit(res, MAX_FEED_BYTES);
  const contentType = res.headers.get('content-type') || '';
  return parseRssOrJsonFeed(body, contentType);
}

function extractMetaTag(html: string, property: string): string {
  const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re1 = new RegExp(
    `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
    'i'
  );
  const m1 = html.match(re1);
  if (m1?.[1]) return decodeHtmlEntities(m1[1]).trim();

  const re2 = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`,
    'i'
  );
  const m2 = html.match(re2);
  return m2?.[1] ? decodeHtmlEntities(m2[1]).trim() : '';
}

/**
 * Attempts a safe OpenGraph preview fetch of a public Facebook post URL.
 * Gracefully degrades when Facebook returns a login wall.
 */
export async function previewFacebookPostUrl(rawUrl: string): Promise<FacebookLinkPreview> {
  const check = validatePublicHttpsUrl(rawUrl);
  if (!check.valid || !check.normalizedUrl) {
    return {
      ok: false,
      url: rawUrl,
      error: check.reason || 'Lien invalide.'
    };
  }
  if (!isFacebookHost(check.normalizedUrl)) {
    return {
      ok: false,
      url: check.normalizedUrl,
      error: 'Veuillez saisir un lien provenant de facebook.com ou fb.watch.'
    };
  }

  try {
    const res = await fetch(check.normalizedUrl, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; LeTempsEditorialBot/1.0; +https://letemps.ci)',
        Accept: 'text/html,application/xhtml+xml'
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
    });

    if (res.url && !validatePublicHttpsUrl(res.url).valid) {
      return {
        ok: false,
        url: check.normalizedUrl,
        error: 'Redirection bloquée vers une adresse non autorisée.'
      };
    }

    if (!res.ok) {
      return {
        ok: true,
        url: check.normalizedUrl,
        warning:
          'Facebook limite la lecture directe de ce lien. Collez simplement le texte et ajoutez vos photos ci-dessous.'
      };
    }

    const html = await readTextWithLimit(res, 1024 * 1024);
    const title = extractMetaTag(html, 'og:title');
    const description = extractMetaTag(html, 'og:description');
    const rawImg = extractMetaTag(html, 'og:image');
    const validImg = rawImg && validatePublicHttpsUrl(rawImg).valid ? rawImg : undefined;

    if (!title && !description && !validImg) {
      return {
        ok: true,
        url: check.normalizedUrl,
        warning:
          'Aperçu automatique restreint par Facebook. Collez le texte du post et déposez les photos pour publier en un clic.'
      };
    }

    return {
      ok: true,
      url: check.normalizedUrl,
      title: title || undefined,
      description: description || undefined,
      imageUrl: validImg
    };
  } catch {
    return {
      ok: true,
      url: check.normalizedUrl,
      warning:
        'Impossible de précharger ce lien directement depuis Facebook. Collez le texte et vos photos ci-dessous.'
    };
  }
}

function addSyncActivity(
  db: PersistedDatabase,
  actor: string,
  action: string,
  target: string
): TeamActivity {
  const entry: TeamActivity = {
    id: 'actv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    actor,
    action,
    target,
    timestamp: 'À l’instant',
    type: 'article'
  };
  db.activities = [entry, ...db.activities].slice(0, 30);
  return entry;
}

function appendSyncLog(db: PersistedDatabase, log: FacebookSyncLog): void {
  const cfg = db.facebookSync || createDefaultFacebookSyncConfig();
  cfg.lastSyncedAt = log.syncedAt;
  cfg.lastStatus = log.status;
  cfg.lastMessage = log.message;
  cfg.recentLogs = [log, ...(cfg.recentLogs || [])].slice(0, 15);
  db.facebookSync = cfg;
}

function ingestExternalPostsIntoDb(
  db: PersistedDatabase,
  posts: ExternalFeedPost[],
  options: {
    source: FacebookSyncSource;
    actor: string;
    autoPublish: boolean;
    markAsFeatured: boolean;
    isPremium?: boolean;
    author?: string;
    categoryOverride?: string;
  }
): {
  importedArticles: Article[];
  importedMedia: MediaItem[];
  skippedDuplicates: number;
} {
  const existingExternalIds = new Set(
    db.articles.map(a => a.sourceExternalId).filter(Boolean)
  );
  const existingSourceUrls = new Set(
    db.articles.map(a => a.sourceUrl).filter(Boolean)
  );
  const existingTitles = new Set(
    db.articles.map(a => a.title.trim().toLowerCase())
  );
  const existingMediaUrls = new Set(db.media.map(m => m.url.trim()));

  const importedArticles: Article[] = [];
  const importedMedia: MediaItem[] = [];
  let skippedDuplicates = 0;

  for (const post of posts) {
    const extId = post.externalId.trim();
    const srcUrl = post.sourceUrl?.trim();

    if (
      (extId && existingExternalIds.has(extId)) ||
      (srcUrl && existingSourceUrls.has(srcUrl))
    ) {
      skippedDuplicates += 1;
      continue;
    }

    const parsed = parseFacebookPostContent(post.rawText, {
      titleHint: post.titleHint,
      categoryOverride: options.categoryOverride
    });

    const normalizedTitleKey = parsed.title.trim().toLowerCase();
    if (existingTitles.has(normalizedTitleKey)) {
      skippedDuplicates += 1;
      continue;
    }

    const validPhotos = post.photoUrls.filter(url => isSafeMediaUrl(url));
    const coverImage = validPhotos[0] || DEFAULT_FALLBACK_IMAGE;

    const newArticle: Article = {
      id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: parsed.title,
      excerpt: parsed.excerpt,
      category: parsed.category,
      author: options.author?.trim() || 'La Rédaction · Facebook',
      image_url: coverImage,
      is_premium: Boolean(options.isPremium),
      status: options.autoPublish ? 'published' : 'pending_review',
      is_featured: Boolean(options.markAsFeatured),
      published_at: post.publishedAt || new Date().toISOString(),
      views: options.autoPublish ? 1 : 0,
      content: parsed.contentHtml,
      sourcePlatform: 'facebook',
      sourceExternalId: extId || undefined,
      sourceUrl: srcUrl || undefined,
      gallery_images: validPhotos.length > 1 ? validPhotos : undefined
    };

    db.articles.unshift(newArticle);
    importedArticles.push(newArticle);
    if (extId) existingExternalIds.add(extId);
    if (srcUrl) existingSourceUrls.add(srcUrl);
    existingTitles.add(normalizedTitleKey);

    validPhotos.forEach((photoUrl, idx) => {
      if (existingMediaUrls.has(photoUrl)) return;
      const mediaItem: MediaItem = {
        id: `med_fb_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
        title:
          validPhotos.length > 1
            ? `${parsed.title.slice(0, 60)} — Photo ${idx + 1}`
            : parsed.title.slice(0, 72),
        url: photoUrl,
        type: 'image',
        addedAt: new Date().toISOString(),
        addedBy: options.actor
      };
      db.media.unshift(mediaItem);
      importedMedia.push(mediaItem);
      existingMediaUrls.add(photoUrl);
    });
  }

  return { importedArticles, importedMedia, skippedDuplicates };
}

/**
 * Runs a full Facebook synchronization using Meta Graph API v22.0 if configured
 * in environment secrets, or falls back to the saved public HTTPS RSS/JSON feed URL.
 */
export async function runFacebookSync(
  repo: FileRepository,
  actor = 'Synchro Facebook'
): Promise<{
  summary: FacebookSyncSummary;
  importedArticles: Article[];
  importedMedia: MediaItem[];
}> {
  const syncedAt = new Date().toISOString();
  const state = repo.getState();
  const cfg = state.facebookSync || createDefaultFacebookSyncConfig();

  const useMeta = isMetaGraphConfigured();
  const feedUrl = (cfg.feedUrl || process.env.FACEBOOK_FEED_URL || '').trim();
  const source: FacebookSyncSource = useMeta ? 'meta_graph' : 'rss_feed';

  if (!useMeta && !feedUrl) {
    const message =
      'Aucune source active : ajoutez FACEBOOK_PAGE_ID et FACEBOOK_PAGE_ACCESS_TOKEN dans les Secrets serveur, ou renseignez un lien de flux RSS/JSON ci-dessous.';
    const summary: FacebookSyncSummary = {
      ok: false,
      source,
      syncedAt,
      importedArticles: 0,
      importedPhotos: 0,
      skippedDuplicates: 0,
      message,
      error: message
    };
    return { summary, importedArticles: [], importedMedia: [] };
  }

  try {
    const externalPosts = useMeta
      ? await fetchMetaGraphPosts(15)
      : await fetchPublicFeedPosts(feedUrl);

    const outcome = repo.mutate(db => {
      const result = ingestExternalPostsIntoDb(db, externalPosts, {
        source,
        actor,
        autoPublish: cfg.autoPublish,
        markAsFeatured: cfg.markAsFeatured
      });

      const msg =
        result.importedArticles.length > 0
          ? `${result.importedArticles.length} article(s) et ${result.importedMedia.length} photo(s) importés (${result.skippedDuplicates} doublon(s) ignoré(s)).`
          : `Synchronisation à jour : aucun nouvel article (${result.skippedDuplicates} déjà présent(s)).`;

      const log: FacebookSyncLog = {
        id: 'fblog_' + Date.now(),
        syncedAt,
        source,
        status: 'success',
        importedArticles: result.importedArticles.length,
        importedPhotos: result.importedMedia.length,
        skippedDuplicates: result.skippedDuplicates,
        message: msg
      };
      appendSyncLog(db, log);

      if (result.importedArticles.length > 0) {
        addSyncActivity(
          db,
          actor,
          `a synchronisé ${result.importedArticles.length} publication(s) Facebook`,
          `${result.importedMedia.length} photo(s) ajoutée(s)`
        );
      }

      return { ...result, msg };
    });

    return {
      summary: {
        ok: true,
        source,
        syncedAt,
        importedArticles: outcome.importedArticles.length,
        importedPhotos: outcome.importedMedia.length,
        skippedDuplicates: outcome.skippedDuplicates,
        message: outcome.msg
      },
      importedArticles: outcome.importedArticles,
      importedMedia: outcome.importedMedia
    };
  } catch (err: unknown) {
    const errMsg =
      err instanceof Error ? err.message : 'Erreur lors de la synchronisation Facebook.';
    repo.mutate(db => {
      appendSyncLog(db, {
        id: 'fblog_' + Date.now(),
        syncedAt,
        source,
        status: 'error',
        importedArticles: 0,
        importedPhotos: 0,
        skippedDuplicates: 0,
        message: errMsg
      });
    });

    return {
      summary: {
        ok: false,
        source,
        syncedAt,
        importedArticles: 0,
        importedPhotos: 0,
        skippedDuplicates: 0,
        message: errMsg,
        error: errMsg
      },
      importedArticles: [],
      importedMedia: []
    };
  }
}

/**
 * Imports a single Facebook post pasted directly in the Rédaction workspace
 * (link + Facebook text + 1 or more photos).
 */
export function importSingleFacebookPost(
  repo: FileRepository,
  payload: FacebookQuickImportPayload,
  actor = 'Rédaction'
): {
  summary: FacebookSyncSummary;
  importedArticle?: Article;
  importedMedia: MediaItem[];
} {
  const syncedAt = new Date().toISOString();
  const rawText = String(payload.rawText || '').trim();
  if (!rawText) {
    return {
      summary: {
        ok: false,
        source: 'manual_import',
        syncedAt,
        importedArticles: 0,
        importedPhotos: 0,
        skippedDuplicates: 0,
        message: 'Veuillez coller le texte de la publication Facebook.',
        error: 'Veuillez coller le texte de la publication Facebook.'
      },
      importedMedia: []
    };
  }

  let validatedSourceUrl: string | undefined;
  if (payload.sourceUrl && payload.sourceUrl.trim()) {
    const urlCheck = validatePublicHttpsUrl(payload.sourceUrl.trim());
    if (!urlCheck.valid || !urlCheck.normalizedUrl) {
      return {
        summary: {
          ok: false,
          source: 'manual_import',
          syncedAt,
          importedArticles: 0,
          importedPhotos: 0,
          skippedDuplicates: 0,
          message: urlCheck.reason || 'Lien Facebook invalide.',
          error: urlCheck.reason || 'Lien Facebook invalide.'
        },
        importedMedia: []
      };
    }
    validatedSourceUrl = urlCheck.normalizedUrl;
  }

  const sanitizedPhotos = (Array.isArray(payload.photoUrls) ? payload.photoUrls : [])
    .map(u => String(u || '').trim())
    .filter(u => isSafeMediaUrl(u));

  const post: ExternalFeedPost = {
    externalId: validatedSourceUrl || `manual_fb_${Date.now()}`,
    sourceUrl: validatedSourceUrl,
    rawText,
    publishedAt: syncedAt,
    photoUrls: sanitizedPhotos
  };

  const cfg = repo.getState().facebookSync || createDefaultFacebookSyncConfig();
  const autoPublish =
    payload.publishImmediately !== undefined ? payload.publishImmediately : cfg.autoPublish;
  const markAsFeatured =
    payload.markAsFeatured !== undefined ? payload.markAsFeatured : cfg.markAsFeatured;

  const outcome = repo.mutate(db => {
    const result = ingestExternalPostsIntoDb(db, [post], {
      source: 'manual_import',
      actor,
      autoPublish,
      markAsFeatured,
      isPremium: Boolean(payload.isPremium),
      author: payload.author || 'La Rédaction · Facebook',
      categoryOverride: payload.categoryOverride
    });

    const isDup = result.importedArticles.length === 0 && result.skippedDuplicates > 0;
    const attachedCount = sanitizedPhotos.length;
    const newMediaCount = result.importedMedia.length;
    const photoSummary =
      newMediaCount > 0
        ? `avec ${newMediaCount} nouvelle(s) photo(s) ajoutée(s) à la Médiathèque`
        : attachedCount > 0
        ? `avec ${attachedCount} photo(s) associée(s)`
        : 'sans nouvelle photo';
    const msg = isDup
      ? 'Cette publication Facebook existe déjà dans le journal (doublon ignoré).'
      : `Publication importée dans « ${result.importedArticles[0]?.category} » ${photoSummary}.`;

    appendSyncLog(db, {
      id: 'fblog_' + Date.now(),
      syncedAt,
      source: 'manual_import',
      status: isDup ? 'error' : 'success',
      importedArticles: result.importedArticles.length,
      importedPhotos: result.importedMedia.length,
      skippedDuplicates: result.skippedDuplicates,
      message: msg
    });

    if (result.importedArticles[0]) {
      addSyncActivity(
        db,
        actor,
        autoPublish ? 'a importé et publié un post Facebook' : 'a importé un post Facebook en relecture',
        result.importedArticles[0].title
      );
    }

    return { ...result, msg, isDup };
  });

  return {
    summary: {
      ok: !outcome.isDup,
      source: 'manual_import',
      syncedAt,
      importedArticles: outcome.importedArticles.length,
      importedPhotos: outcome.importedMedia.length,
      skippedDuplicates: outcome.skippedDuplicates,
      message: outcome.msg,
      error: outcome.isDup ? outcome.msg : undefined
    },
    importedArticle: outcome.importedArticles[0],
    importedMedia: outcome.importedMedia
  };
}
