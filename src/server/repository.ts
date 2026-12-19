/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { INITIAL_EDITIONS, type Article, type Edition } from '../data/mockData.ts';
import type { EmissionVideoItem } from '../data/youtubeResiste.ts';
import type {
  CategoryItem,
  CommentItem,
  ContactMessage,
  FacebookSyncConfig,
  GuestAccess,
  Journalist,
  MediaItem,
  SubscriptionOffer,
  TeamActivity,
  Transaction,
  UserAccount
} from '../data/types.ts';
import { createDefaultFacebookSyncConfig } from './facebookSyncService.ts';
import {
  SEED_ACTIVITIES,
  SEED_ARTICLES,
  SEED_CATEGORIES,
  SEED_COMMENTS,
  SEED_JOURNALISTS,
  SEED_MEDIA,
  SEED_OFFERS,
  SEED_TRANSACTIONS,
  SEED_USERS,
  normalizeOfferCopy,
  normalizeSubscriptionLabel
} from '../data/demoSeed.ts';

export interface StoredUserRecord extends Omit<UserAccount, 'password'> {
  passwordHash: string;
}

export const CURRENT_SEED_VERSION = 4;

export interface PersistedDatabase {
  seedVersion?: number;
  articles: Article[];
  editions: Edition[];
  emissionVideos: EmissionVideoItem[];
  users: StoredUserRecord[];
  guestAccesses: GuestAccess[];
  journalists: Journalist[];
  categories: CategoryItem[];
  media: MediaItem[];
  comments: CommentItem[];
  offers: SubscriptionOffer[];
  transactions: Transaction[];
  activities: TeamActivity[];
  contactMessages: ContactMessage[];
  facebookSync: FacebookSyncConfig;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash) return false;
  if (storedHash.startsWith('scrypt:')) {
    const parts = storedHash.split(':');
    if (parts.length !== 3) return false;
    const [, salt, keyHex] = parts;
    const derived = crypto.scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  }
  return false;
}

export function toPublicUser(record: StoredUserRecord): UserAccount {
  return {
    id: record.id,
    uid: record.uid ?? undefined,
    firstName: record.firstName,
    lastName: record.lastName,
    name: record.name,
    email: record.email,
    password: '',
    role: record.role,
    subscriptionStatus: record.subscriptionStatus,
    planId: record.planId ?? undefined,
    planName: record.planName ?? undefined,
    startDate: record.startDate ?? undefined,
    endDate: record.endDate ?? undefined,
    paymentMethod: record.paymentMethod ?? undefined,
    phone: record.phone ?? undefined,
    purchasedArticleIds: record.purchasedArticleIds ?? [],
    bookmarks: record.bookmarks ?? [],
    history: record.history ?? [],
    createdAt: record.createdAt
  };
}

function createInitialDatabase(): PersistedDatabase {
  return {
    seedVersion: CURRENT_SEED_VERSION,
    articles: SEED_ARTICLES.map(a => ({ ...a })),
    editions: INITIAL_EDITIONS.map(e => ({ ...e })),
    emissionVideos: [],
    users: SEED_USERS.map(u => {
      const { password, ...rest } = u;
      return {
        ...rest,
        email: u.email.toLowerCase(),
        passwordHash: hashPassword(password || crypto.randomUUID()),
        purchasedArticleIds: u.purchasedArticleIds ?? [],
        bookmarks: u.bookmarks ?? [],
        history: u.history ?? []
      };
    }),
    guestAccesses: [],
    journalists: SEED_JOURNALISTS.map(j => ({ ...j })),
    categories: SEED_CATEGORIES.map(c => ({ ...c })),
    media: SEED_MEDIA.map(m => ({ ...m })),
    comments: SEED_COMMENTS.map(c => ({ ...c })),
    offers: SEED_OFFERS.map(o => ({ ...o, features: [...o.features] })),
    transactions: SEED_TRANSACTIONS.map(t => ({ ...t })),
    activities: SEED_ACTIVITIES.map(a => ({ ...a })),
    contactMessages: [],
    facebookSync: createDefaultFacebookSyncConfig()
  };
}

export class FileRepository {
  private readonly filePath: string;
  private state: PersistedDatabase | null = null;

  constructor(filePath?: string) {
    this.filePath =
      filePath || path.resolve(process.cwd(), '.data', 'letemps-store.json');
  }

  private ensureLoaded(): PersistedDatabase {
    if (this.state) return this.state;

    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw) as Partial<PersistedDatabase>;
        const defaults = createInitialDatabase();
        let articles = Array.isArray(parsed.articles) && parsed.articles.length > 0 ? parsed.articles : defaults.articles;
        let categories =
          Array.isArray(parsed.categories) && parsed.categories.length > 0 ? parsed.categories : defaults.categories;
        let media = Array.isArray(parsed.media) && parsed.media.length > 0 ? parsed.media : defaults.media;
        const needsSeedUpgrade = !parsed.seedVersion || parsed.seedVersion < CURRENT_SEED_VERSION;

        if (needsSeedUpgrade) {
          const refreshedArticleIds = new Set(['act-fb-3', 'fd-fb-4', 'fl-fb-1', 'fl-fb-2']);
          const demotedOctoberIds = new Set(['act-1', 'eco-1', 'soc-1', 'fd-1', 'fl-1', 'sp-1', 'por-1', 'int-1']);
          const defaultsArticleMap = new Map(defaults.articles.map(a => [a.id, a]));
          articles = articles.map(existingArt => {
            if (refreshedArticleIds.has(existingArt.id)) {
              const latest = defaultsArticleMap.get(existingArt.id);
              if (latest) {
                return {
                  ...existingArt,
                  title: latest.title,
                  excerpt: latest.excerpt,
                  author: latest.author,
                  image_url: latest.image_url,
                  published_at: latest.published_at,
                  is_featured: latest.is_featured
                };
              }
            }
            if (demotedOctoberIds.has(existingArt.id)) {
              return { ...existingArt, is_featured: false };
            }
            return existingArt;
          });

          const existingArticleIds = new Set(articles.map(a => a.id));
          const missingArticles = defaults.articles.filter(a => !existingArticleIds.has(a.id));
          if (missingArticles.length > 0) {
            articles = [...missingArticles, ...articles];
          }

          const existingCategorySlugs = new Set(categories.map(c => c.slug));
          const missingCategories = defaults.categories.filter(c => !existingCategorySlugs.has(c.slug));
          if (missingCategories.length > 0) {
            categories = [...categories, ...missingCategories];
          }

          const refreshedMediaIds = new Set(['med_fb_1', 'med_fb_2', 'med_fb_3', 'med_fb_4']);
          const defaultsMediaMap = new Map(defaults.media.map(m => [m.id, m]));
          media = media.map(existingMedia => {
            if (refreshedMediaIds.has(existingMedia.id)) {
              const latest = defaultsMediaMap.get(existingMedia.id);
              if (latest) return { ...latest };
            }
            return existingMedia;
          });
          const existingMediaIds = new Set(media.map(m => m.id));
          const missingMedia = defaults.media.filter(m => !existingMediaIds.has(m.id));
          if (missingMedia.length > 0) {
            media = [...missingMedia, ...media];
          }
        }

        const loadedOffers =
          Array.isArray(parsed.offers) && parsed.offers.length > 0 ? parsed.offers : defaults.offers;
        const normalizedOffers = loadedOffers.map(normalizeOfferCopy);
        const loadedUsers = Array.isArray(parsed.users) ? parsed.users : defaults.users;
        const normalizedUsers = loadedUsers.map(u =>
          u.planName ? { ...u, planName: normalizeSubscriptionLabel(u.planName) } : u
        );
        const loadedTransactions = Array.isArray(parsed.transactions)
          ? parsed.transactions
          : defaults.transactions;
        const normalizedTransactions = loadedTransactions.map(tx => ({
          ...tx,
          offerName: normalizeSubscriptionLabel(tx.offerName)
        }));

        this.state = {
          seedVersion: CURRENT_SEED_VERSION,
          articles,
          editions:
            Array.isArray(parsed.editions) && parsed.editions.length > 0
              ? parsed.editions
              : defaults.editions,
          emissionVideos: Array.isArray(parsed.emissionVideos) ? parsed.emissionVideos : [],
          users: normalizedUsers,
          guestAccesses: Array.isArray(parsed.guestAccesses) ? parsed.guestAccesses : [],
          journalists: Array.isArray(parsed.journalists) && parsed.journalists.length > 0 ? parsed.journalists : defaults.journalists,
          categories,
          media,
          comments: Array.isArray(parsed.comments) ? parsed.comments : defaults.comments,
          offers: normalizedOffers,
          transactions: normalizedTransactions,
          activities: Array.isArray(parsed.activities) ? parsed.activities : defaults.activities,
          contactMessages: Array.isArray(parsed.contactMessages) ? parsed.contactMessages : [],
          facebookSync: parsed.facebookSync
            ? {
                ...createDefaultFacebookSyncConfig(),
                ...parsed.facebookSync,
                recentLogs: Array.isArray(parsed.facebookSync.recentLogs)
                  ? parsed.facebookSync.recentLogs
                  : []
              }
            : createDefaultFacebookSyncConfig()
        };
        if (needsSeedUpgrade) {
          this.flush();
        }
        return this.state;
      }
    } catch (error) {
      console.error('Failed to load repository file, initializing defaults:', error);
    }

    this.state = createInitialDatabase();
    this.flush();
    return this.state;
  }

  public getState(): PersistedDatabase {
    return this.ensureLoaded();
  }

  public flush(): void {
    if (!this.state) return;
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmpPath = `${this.filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.state, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.filePath);
  }

  public mutate<T>(fn: (db: PersistedDatabase) => T): T {
    const db = this.ensureLoaded();
    const result = fn(db);
    this.flush();
    return result;
  }
}

export const repository = new FileRepository();

let cachedSessionSecret: string | null = null;

export function getOrCreateSessionSecret(): string {
  if (cachedSessionSecret) return cachedSessionSecret;
  if (process.env.SESSION_SECRET?.trim()) {
    cachedSessionSecret = process.env.SESSION_SECRET.trim();
    return cachedSessionSecret;
  }
  const secretPath = path.resolve(process.cwd(), '.data', '.session-secret');
  try {
    if (fs.existsSync(secretPath)) {
      const existing = fs.readFileSync(secretPath, 'utf8').trim();
      if (existing.length >= 32) {
        cachedSessionSecret = existing;
        return cachedSessionSecret;
      }
    }
    const dir = path.dirname(secretPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretPath, generated, { encoding: 'utf8', mode: 0o600 });
    cachedSessionSecret = generated;
    return cachedSessionSecret;
  } catch {
    cachedSessionSecret = crypto.randomBytes(32).toString('hex');
    return cachedSessionSecret;
  }
}

