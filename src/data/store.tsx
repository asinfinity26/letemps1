/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { Article, Edition, INITIAL_EDITIONS } from './mockData';
import {
  EMISSION_SHOW_LABELS,
  extractYouTubeVideoId,
  isSafeEditionPdfUrl,
  type EmissionRubricKey,
  type EmissionVideoItem
} from './youtubeResiste';
import {
  ArticleStatus,
  CategoryItem,
  CommentItem,
  CommentStatus,
  ContactMessage,
  ContactMessageStatus,
  FacebookLinkPreview,
  FacebookQuickImportPayload,
  FacebookSyncConfig,
  FacebookSyncSummary,
  GuestAccess,
  Journalist,
  MediaItem,
  PaymentConfigResponse,
  PaymentGatewayKey,
  PaymentGatewayMode,
  PaymentProviderName,
  SubscriptionOffer,
  SubscriptionStatus,
  TeamActivity,
  ToastMessage,
  Transaction,
  UserAccount,
  UserRole
} from './types';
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
  normalizeOfferCopy
} from './demoSeed';
import {
  SINGLE_ARTICLE_PRICE,
  EUR_TO_FCFA_RATE,
  fcfaToEur,
  isEuroProvider,
  formatAmountWithCurrency
} from './currency';
import {
  auth,
  signInWithGoogle,
  signInWithEmail,
  registerWithEmail,
  resendVerificationEmail,
  refreshFirebaseUser,
  requestPasswordReset,
  deleteCurrentFirebaseUser,
  logOutFirebase,
  onAuthStateChanged,
  type FirebaseUser
} from '../lib/firebase';
import { formatFirebaseAuthError, isOwnerAdminEmail } from '../lib/authErrors';
import {
  type CloudCatalogSeedSummary,
  deleteAdminArticleInFirestore,
  deleteAdminCategoryInFirestore,
  deleteAdminContactMessageInFirestore,
  deleteAdminEditionInFirestore,
  deleteAdminEmissionVideoInFirestore,
  deleteAdminJournalistInFirestore,
  deleteAdminMediaInFirestore,
  deleteAuthenticatedUserProfileFromFirestore,
  deleteCommentInFirestore,
  fetchAdminWorkspaceFromFirestore,
  fetchEditorialWorkspaceFromFirestore,
  fetchPublicCatalogFromFirestore,
  fetchUserProfileAndTransactionsFromFirestore,
  recordAdminActivityInFirestore,
  recordAuthenticatedPaymentInFirestore,
  resolveUserRoleFromFirestore,
  seedCatalogToFirestore,
  setUserRoleInFirestore,
  submitCommentToFirestore,
  submitContactMessageToFirestore,
  syncAdminArticleToFirestore,
  syncAdminCategoryToFirestore,
  syncAdminCommentToFirestore,
  syncAdminEditionToFirestore,
  syncAdminEmissionVideoToFirestore,
  syncAdminJournalistToFirestore,
  syncAdminMediaToFirestore,
  syncAdminOfferToFirestore,
  syncAuthenticatedUserProfileToFirestore,
  updateAdminContactMessageStatusInFirestore
} from '../lib/firestoreSync';

export {
  SINGLE_ARTICLE_PRICE,
  EUR_TO_FCFA_RATE,
  fcfaToEur,
  isEuroProvider,
  formatAmountWithCurrency
};

const SESSION_KEYS = {
  CURRENT_USER_ID: 'letemps_proto_v1_current_user_id',
  SESSION_TOKEN: 'letemps_proto_v1_session_token',
  GUEST_TOKEN: 'letemps_proto_v1_guest_token',
  GUEST_ACCESS: 'letemps_proto_v1_guest_access',
  BOOKMARKS: 'letemps_proto_v1_bookmarks',
  HISTORY: 'letemps_proto_v1_history'
} as const;

function readSessionStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeSessionStorage<T>(key: string, value: T): void {
  try {
    if (value === null || value === undefined) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch (e) {
    console.error('Storage write error:', e);
  }
}

async function tryFetchJson<T = Record<string, unknown>>(
  url: string,
  init?: RequestInit
): Promise<{ ok: boolean; status: number; data: T } | null> {
  try {
    const res = await fetch(url, init);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return null;
    }
    const data = (await res.json()) as T;
    return { ok: res.ok, status: res.status, data };
  } catch {
    return null;
  }
}

const PENDING_CHECKOUT_KEY = 'letemps_pending_checkout';

const DEFAULT_PAYMENT_CONFIG: PaymentConfigResponse = {
  ok: true,
  gateways: {
    saspay: {
      mode: 'simulation',
      configured: false,
      label: 'SasPay (Wave, Orange, MTN, Moov)'
    },
    stripe: {
      mode: 'simulation',
      configured: false,
      label: 'Stripe (Carte bancaire & Apple Pay)'
    },
    paypal: {
      mode: 'simulation',
      configured: false,
      label: 'PayPal (EUR)'
    }
  },
  anyRealGatewayConfigured: false
};

interface PendingCheckoutRecord {
  mode: 'subscription' | 'single';
  provider: PaymentProviderName;
  gateway: PaymentGatewayKey;
  gatewayRef?: string;
  reference: string;
  offerId: string;
  offerName: string;
  articleId?: string;
  articleTitle?: string;
  payerName: string;
  payerPhone: string;
  payerEmail?: string;
  amount: number;
  amountFcfa: number;
  currency: 'FCFA' | 'EUR';
  durationDays: number;
  createdAt: string;
}

function buildUserFromFirebase(
  fbUser: FirebaseUser,
  cloudUser?: UserAccount | null,
  overrides?: { firstName?: string; lastName?: string },
  resolvedStaffRole?: Exclude<UserRole, 'visiteur'>
): UserAccount {
  const email = (fbUser.email || cloudUser?.email || '').trim().toLowerCase();
  const displayName = (fbUser.displayName || cloudUser?.name || '').trim();
  const nameParts = displayName ? displayName.split(/\s+/) : [];

  const firstName =
    overrides?.firstName?.trim() ||
    cloudUser?.firstName ||
    nameParts[0] ||
    (email ? email.split('@')[0] : 'Lecteur');
  const lastName =
    overrides?.lastName?.trim() ||
    cloudUser?.lastName ||
    (nameParts.length > 1 ? nameParts.slice(1).join(' ') : '');
  const fullName = `${firstName} ${lastName}`.trim() || displayName || email || 'Lecteur Le Temps';

  const isVerifiedOwner = Boolean(fbUser.emailVerified) && isOwnerAdminEmail(email);
  let role: Exclude<UserRole, 'visiteur'> = 'lecteur';
  if (isVerifiedOwner) {
    role = 'administrateur';
  } else if (fbUser.emailVerified) {
    if (resolvedStaffRole === 'administrateur' || cloudUser?.role === 'administrateur') {
      role = 'administrateur';
    } else if (resolvedStaffRole === 'redacteur' || cloudUser?.role === 'redacteur') {
      role = 'redacteur';
    }
  }

  return {
    id: fbUser.uid,
    uid: fbUser.uid,
    firstName,
    lastName,
    name: fullName,
    email,
    password: '',
    role,
    subscriptionStatus: cloudUser?.subscriptionStatus || 'none',
    planId: cloudUser?.planId,
    planName: cloudUser?.planName,
    startDate: cloudUser?.startDate,
    endDate: cloudUser?.endDate,
    paymentMethod: cloudUser?.paymentMethod,
    phone: cloudUser?.phone,
    purchasedArticleIds: cloudUser?.purchasedArticleIds ?? [],
    bookmarks: cloudUser?.bookmarks ?? [],
    history: cloudUser?.history ?? [],
    createdAt: cloudUser?.createdAt || fbUser.metadata.creationTime || new Date().toISOString()
  };
}

export interface PaymentSimulationResult {
  ok: boolean;
  transaction: Transaction;
  error?: string;
}

export interface GatewayCheckoutLaunchResult {
  ok: boolean;
  requiresSimulation?: boolean;
  checkoutUrl?: string;
  gateway?: PaymentGatewayKey;
  gatewayRef?: string;
  reference?: string;
  error?: string;
}

export interface GatewayVerifyReturnResult {
  ok: boolean;
  transaction?: Transaction;
  articleId?: string;
  error?: string;
}

interface NewsStoreContextValue {
  // Core Data
  articles: Article[];
  publishedArticles: Article[];
  editions: Edition[];
  emissionVideos: EmissionVideoItem[];
  resisteLiveVideos: EmissionVideoItem[];
  isSyncingResiste: boolean;
  resisteLastSyncedAt: string | null;
  users: UserAccount[];
  readers: UserAccount[];
  currentUser: UserAccount | null;
  guestAccess: GuestAccess | null;
  currentRole: UserRole;
  isLoadingStore: boolean;
  isFirebaseAuthUser: boolean;
  isEmailVerified: boolean;
  journalists: Journalist[];
  categories: CategoryItem[];
  media: MediaItem[];
  comments: CommentItem[];
  offers: SubscriptionOffer[];
  transactions: Transaction[];
  activities: TeamActivity[];
  contactMessages: ContactMessage[];
  bookmarks: string[];
  history: string[];
  toasts: ToastMessage[];
  isSyncingCloud: boolean;

  // Toast helpers
  addToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;

  // Auth & Guest actions
  login: (email: string, password: string) => Promise<{ ok: boolean; user?: UserAccount; error?: string }>;
  loginWithGoogle: () => Promise<{ ok: boolean; user?: UserAccount; error?: string }>;
  registerReader: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) => Promise<{ ok: boolean; user?: UserAccount; error?: string }>;
  sendPasswordResetLink: (email: string) => Promise<{ ok: boolean; error?: string }>;
  resendAccountVerification: () => Promise<{ ok: boolean; error?: string }>;
  refreshEmailVerificationStatus: () => Promise<{ ok: boolean; verified: boolean; error?: string }>;
  activateGuestAccess: (payload: {
    pseudo: string;
    phone: string;
  }) => Promise<{ ok: boolean; guestAccess?: GuestAccess; error?: string }>;
  logoutGuest: () => void;
  logout: () => void;
  deleteAccount: () => Promise<void>;

  // Bookmarks & Views
  toggleBookmark: (id: string) => void;
  recordView: (id: string) => void;

  // Articles CRUD & workflow
  addArticle: (newArticle: Omit<Article, 'id' | 'views' | 'published_at'>) => Article;
  updateArticle: (id: string, updated: Partial<Article>) => void;
  deleteArticle: (id: string) => void;
  changeArticleStatus: (id: string, status: ArticleStatus) => void;

  // Journalists CRUD
  addJournalist: (data: Omit<Journalist, 'id' | 'joinedAt'>) => Journalist;
  updateJournalist: (id: string, patch: Partial<Journalist>) => void;
  deleteJournalist: (id: string) => void;
  toggleJournalistActive: (id: string) => void;

  // Categories CRUD
  addCategory: (data: { name: string; color: string; description: string }) => CategoryItem;
  updateCategory: (id: string, patch: Partial<CategoryItem>) => void;
  deleteCategory: (id: string) => void;

  // Media CRUD
  addMedia: (data: { title: string; url: string; type: 'image' | 'video' }) => MediaItem;
  deleteMedia: (id: string) => void;

  // Kiosque Editions CRUD (Éditorial)
  addEdition: (data: Omit<Edition, 'id'>) => { ok: boolean; edition?: Edition; error?: string };
  updateEdition: (id: string, patch: Partial<Edition>) => { ok: boolean; error?: string };
  deleteEdition: (id: string) => void;

  // YouTube RESISTE Videos & Editorial CRUD
  refreshResisteVideos: (force?: boolean) => Promise<void>;
  addEmissionVideo: (data: {
    youtubeUrl: string;
    title: string;
    rubricKey: EmissionRubricKey;
    guest?: string;
    date?: string;
    description?: string;
    thumbnail?: string;
    duration?: string;
  }) => { ok: boolean; video?: EmissionVideoItem; error?: string };
  deleteEmissionVideo: (id: string) => void;

  // Comments & Moderation
  submitComment: (payload: {
    articleId: string;
    articleTitle: string;
    author: string;
    email?: string;
    text: string;
  }) => CommentItem;
  moderateComment: (id: string, status: Exclude<CommentStatus, 'pending'>) => void;
  deleteComment: (id: string) => void;
  likeComment: (id: string) => void;

  // Subscribers, Team Roles & Offers
  updateSubscriberStatus: (userId: string, status: SubscriptionStatus, planId?: string) => void;
  updateUserRole: (
    userId: string,
    role: Exclude<UserRole, 'visiteur'>
  ) => Promise<{ ok: boolean; error?: string }>;
  updateOffer: (id: string, patch: Partial<SubscriptionOffer>) => void;

  // Article access control
  hasArticleAccess: (articleId: string) => boolean;

  // Real Payment Gateways (SasPay FCFA, Stripe Card/Apple Pay EUR, PayPal EUR)
  paymentConfig: PaymentConfigResponse;
  refreshPaymentConfig: () => Promise<void>;
  initiateGatewayPayment: (payload: {
    mode: 'subscription' | 'single';
    provider: PaymentProviderName;
    offerId?: string;
    articleId?: string;
    articleTitle?: string;
    payerName: string;
    payerPhone: string;
    payerEmail?: string;
  }) => Promise<GatewayCheckoutLaunchResult>;
  verifyGatewayReturn: (payload: {
    gateway?: PaymentGatewayKey;
    gatewayRef?: string;
    ref?: string;
  }) => Promise<GatewayVerifyReturnResult>;

  // Simulated Payments fallback (when API keys are not yet configured)
  processSimulatedPayment: (payload: {
    offerId: string;
    provider: PaymentProviderName;
    payerName: string;
    payerPhone: string;
    payerEmail?: string;
    simulateOutcome: 'success' | 'failure';
  }) => Promise<PaymentSimulationResult>;

  processSingleArticlePayment: (payload: {
    articleId: string;
    articleTitle: string;
    provider: PaymentProviderName;
    payerName: string;
    payerPhone: string;
    payerEmail?: string;
    simulateOutcome: 'success' | 'failure';
  }) => Promise<PaymentSimulationResult>;

  // Facebook Sync & Quick Import (Admin)
  facebookSyncConfig: FacebookSyncConfig | null;
  metaGraphConfigured: boolean;
  isSyncingFacebook: boolean;
  refreshFacebookStatus: () => Promise<void>;
  saveFacebookSyncConfig: (patch: {
    pageUrl?: string;
    feedUrl?: string;
    autoSyncEnabled?: boolean;
    intervalMinutes?: number;
    autoPublish?: boolean;
    markAsFeatured?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  triggerFacebookSync: () => Promise<FacebookSyncSummary>;
  previewFacebookLink: (url: string) => Promise<FacebookLinkPreview>;
  importFacebookPost: (
    payload: FacebookQuickImportPayload
  ) => Promise<{ ok: boolean; summary: FacebookSyncSummary; importedArticle?: Article }>;

  // Contact Messages & Cloud Database Sync
  submitContactMessage: (payload: {
    name: string;
    contactInfo: string;
    subject: string;
    message: string;
  }) => Promise<{ ok: boolean; message?: ContactMessage; error?: string }>;
  refreshContactMessages: () => Promise<void>;
  updateContactMessageStatus: (id: string, status: ContactMessageStatus) => Promise<void>;
  deleteContactMessage: (id: string) => Promise<void>;
  syncAllDataToCloud: () => Promise<CloudCatalogSeedSummary>;
}

const NewsStoreContext = createContext<NewsStoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [articles, setArticles] = useState<Article[]>(SEED_ARTICLES);
  const [editions, setEditions] = useState<Edition[]>(INITIAL_EDITIONS);
  const [emissionVideos, setEmissionVideos] = useState<EmissionVideoItem[]>([]);
  const [resisteLiveVideos, setResisteLiveVideos] = useState<EmissionVideoItem[]>([]);
  const [isSyncingResiste, setIsSyncingResiste] = useState<boolean>(false);
  const [resisteLastSyncedAt, setResisteLastSyncedAt] = useState<string | null>(null);
  const [users, setUsers] = useState<UserAccount[]>(SEED_USERS);
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    readSessionStorage<string | null>(SESSION_KEYS.CURRENT_USER_ID, null)
  );
  const [sessionToken, setSessionToken] = useState<string | null>(() =>
    readSessionStorage<string | null>(SESSION_KEYS.SESSION_TOKEN, null)
  );
  const [guestToken, setGuestToken] = useState<string | null>(() =>
    readSessionStorage<string | null>(SESSION_KEYS.GUEST_TOKEN, null)
  );
  const [guestAccess, setGuestAccess] = useState<GuestAccess | null>(() =>
    readSessionStorage<GuestAccess | null>(SESSION_KEYS.GUEST_ACCESS, null)
  );
  const [isLoadingStore, setIsLoadingStore] = useState<boolean>(true);
  const [isFirebaseAuthUser, setIsFirebaseAuthUser] = useState<boolean>(false);
  const [isEmailVerified, setIsEmailVerified] = useState<boolean>(true);
  const [facebookSyncConfig, setFacebookSyncConfig] = useState<FacebookSyncConfig | null>(null);
  const [metaGraphConfigured, setMetaGraphConfigured] = useState<boolean>(false);
  const [isSyncingFacebook, setIsSyncingFacebook] = useState<boolean>(false);

  const [journalists, setJournalists] = useState<Journalist[]>(SEED_JOURNALISTS);
  const [categories, setCategories] = useState<CategoryItem[]>(SEED_CATEGORIES);
  const [media, setMedia] = useState<MediaItem[]>(SEED_MEDIA);
  const [comments, setComments] = useState<CommentItem[]>(SEED_COMMENTS);
  const [offers, setOffers] = useState<SubscriptionOffer[]>(SEED_OFFERS);
  const [transactions, setTransactions] = useState<Transaction[]>(SEED_TRANSACTIONS);
  const [activities, setActivities] = useState<TeamActivity[]>(SEED_ACTIVITIES);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [isSyncingCloud, setIsSyncingCloud] = useState<boolean>(false);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfigResponse>(DEFAULT_PAYMENT_CONFIG);
  const [localBookmarks, setLocalBookmarks] = useState<string[]>(() =>
    readSessionStorage(SESSION_KEYS.BOOKMARKS, [])
  );
  const [localHistory, setLocalHistory] = useState<string[]>(() =>
    readSessionStorage(SESSION_KEYS.HISTORY, [])
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const refreshPaymentConfig = useCallback(async () => {
    const res = await tryFetchJson<PaymentConfigResponse>('/api/payments/config');
    if (res?.ok && res.data?.ok && res.data.gateways) {
      setPaymentConfig(res.data);
    }
  }, []);

  useEffect(() => {
    void refreshPaymentConfig();
  }, [refreshPaymentConfig]);

  useEffect(() => writeSessionStorage(SESSION_KEYS.CURRENT_USER_ID, currentUserId), [currentUserId]);
  useEffect(() => writeSessionStorage(SESSION_KEYS.SESSION_TOKEN, sessionToken), [sessionToken]);
  useEffect(() => writeSessionStorage(SESSION_KEYS.GUEST_TOKEN, guestToken), [guestToken]);
  useEffect(() => writeSessionStorage(SESSION_KEYS.GUEST_ACCESS, guestAccess), [guestAccess]);
  useEffect(() => writeSessionStorage(SESSION_KEYS.BOOKMARKS, localBookmarks), [localBookmarks]);
  useEffect(() => writeSessionStorage(SESSION_KEYS.HISTORY, localHistory), [localHistory]);

  const hydrateFromBackend = useCallback(async (tokenOverride?: string | null) => {
    try {
      const effectiveToken = tokenOverride !== undefined ? tokenOverride : guestToken;
      const qs = effectiveToken ? `?guestToken=${encodeURIComponent(effectiveToken)}` : '';
      const apiResult = await tryFetchJson<Record<string, unknown>>(`/api/bootstrap${qs}`);
      if (apiResult?.ok && apiResult.data) {
        const data = apiResult.data;
        if (Array.isArray(data.articles)) setArticles(data.articles as Article[]);
        if (Array.isArray(data.editions) && data.editions.length > 0) {
          setEditions(
            [...(data.editions as Edition[])].sort(
              (a, b) => b.date.localeCompare(a.date) || Number(b.number) - Number(a.number)
            )
          );
        }
        if (Array.isArray(data.emissionVideos)) {
          setEmissionVideos(data.emissionVideos as EmissionVideoItem[]);
        }
        if (Array.isArray(data.users)) {
          setUsers(prev => {
            const map = new Map(prev.map(u => [u.id, u]));
            (data.users as UserAccount[]).forEach(u => map.set(u.id, u));
            return Array.from(map.values());
          });
        }
        if (Array.isArray(data.journalists)) setJournalists(data.journalists as Journalist[]);
        if (Array.isArray(data.categories)) setCategories(data.categories as CategoryItem[]);
        if (Array.isArray(data.media)) setMedia(data.media as MediaItem[]);
        if (Array.isArray(data.comments)) setComments(data.comments as CommentItem[]);
        if (Array.isArray(data.offers)) {
          setOffers((data.offers as SubscriptionOffer[]).map(normalizeOfferCopy));
        }
        if (Array.isArray(data.transactions)) {
          setTransactions(prev => {
            const map = new Map(prev.map(t => [t.id, t]));
            (data.transactions as Transaction[]).forEach(t => map.set(t.id, t));
            return Array.from(map.values());
          });
        }
        if (Array.isArray(data.activities)) setActivities(data.activities as TeamActivity[]);
        if ('guestAccess' in data && data.guestAccess) {
          setGuestAccess(data.guestAccess as GuestAccess);
        }
      }

      // Always merge live public editorial catalog stored in Firestore (works on Netlify static hosting)
      const cloudCatalog = await fetchPublicCatalogFromFirestore();
      if (cloudCatalog.articles.length > 0) {
        const demotedOctoberSeedIds = new Set([
          'act-1',
          'eco-1',
          'soc-1',
          'fd-1',
          'fl-1',
          'sp-1',
          'por-1',
          'int-1'
        ]);
        setArticles(prev => {
          const map = new Map(prev.map(a => [a.id, a]));
          cloudCatalog.articles.forEach(cloudArt => {
            const existing = map.get(cloudArt.id);
            if (existing && existing.published_at > cloudArt.published_at) {
              // Keep newer local December 2026 seed refresh over older Firestore snapshot
              return;
            }
            if (
              demotedOctoberSeedIds.has(cloudArt.id) &&
              cloudArt.published_at < '2026-12-01'
            ) {
              map.set(cloudArt.id, { ...cloudArt, is_featured: false });
              return;
            }
            map.set(cloudArt.id, cloudArt);
          });
          return Array.from(map.values()).sort((a, b) =>
            b.published_at.localeCompare(a.published_at)
          );
        });
      }
      if (cloudCatalog.categories.length > 0) {
        setCategories(prev => {
          const map = new Map(prev.map(c => [c.id, c]));
          cloudCatalog.categories.forEach(c => map.set(c.id, c));
          return Array.from(map.values());
        });
      }
      if (cloudCatalog.media.length > 0) {
        setMedia(prev => {
          const map = new Map(prev.map(m => [m.id, m]));
          cloudCatalog.media.forEach(cloudItem => {
            const existing = map.get(cloudItem.id);
            if (existing && existing.addedAt > cloudItem.addedAt) {
              return;
            }
            map.set(cloudItem.id, cloudItem);
          });
          return Array.from(map.values());
        });
      }
      if (cloudCatalog.offers.length > 0) {
        setOffers(prev => {
          const map = new Map(prev.map(o => [o.id, o]));
          cloudCatalog.offers.forEach(o => map.set(o.id, normalizeOfferCopy(o)));
          return Array.from(map.values());
        });
      }
      if (cloudCatalog.comments.length > 0) {
        setComments(prev => {
          const map = new Map(prev.map(c => [c.id, c]));
          cloudCatalog.comments.forEach(c => map.set(c.id, c));
          return Array.from(map.values());
        });
      }
      if (cloudCatalog.editions && cloudCatalog.editions.length > 0) {
        setEditions(prev => {
          const map = new Map(prev.map(e => [e.id, e]));
          cloudCatalog.editions.forEach(e => map.set(e.id, e));
          return Array.from(map.values()).sort(
            (a, b) => b.date.localeCompare(a.date) || Number(b.number) - Number(a.number)
          );
        });
      }
      if (cloudCatalog.emissionVideos && cloudCatalog.emissionVideos.length > 0) {
        setEmissionVideos(prev => {
          const map = new Map(prev.map(v => [v.id, v]));
          cloudCatalog.emissionVideos.forEach(v => map.set(v.id, v));
          return Array.from(map.values()).sort((a, b) =>
            (b.publishedAt || '').localeCompare(a.publishedAt || '')
          );
        });
      }
    } catch (err) {
      console.error('Failed to hydrate public catalog:', err);
    } finally {
      setIsLoadingStore(false);
    }
  }, [guestToken]);

  useEffect(() => {
    void hydrateFromBackend();
  }, [hydrateFromBackend]);

  // Automatically restore & synchronize Firebase Auth sessions across reloads (Google + Email/Password)
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async fbUser => {
      if (!active) return;
      if (!fbUser) {
        setIsFirebaseAuthUser(false);
        setIsEmailVerified(true);
        return;
      }

      setIsFirebaseAuthUser(true);
      setIsEmailVerified(Boolean(fbUser.emailVerified));

      try {
        const [{ user: cloudUser, transactions: cloudTxs }, resolvedRole] = await Promise.all([
          fetchUserProfileAndTransactionsFromFirestore(),
          resolveUserRoleFromFirestore(fbUser.uid, fbUser.email, Boolean(fbUser.emailVerified))
        ]);
        if (!active) return;

        const mergedUser = buildUserFromFirebase(fbUser, cloudUser, undefined, resolvedRole);
        setUsers(prev => {
          const exists = prev.some(u => u.id === mergedUser.id);
          return exists
            ? prev.map(u => (u.id === mergedUser.id ? { ...u, ...mergedUser } : u))
            : [mergedUser, ...prev];
        });
        setCurrentUserId(mergedUser.id);

        if (cloudTxs.length > 0) {
          setTransactions(prev => {
            const map = new Map(prev.map(t => [t.id, t]));
            cloudTxs.forEach(t => map.set(t.id, t));
            return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
          });
        }

        if (fbUser.emailVerified) {
          void syncAuthenticatedUserProfileToFirestore(mergedUser);
        }
      } catch {
        if (!active) return;
        const fallbackUser = buildUserFromFirebase(fbUser, null);
        setUsers(prev => {
          const exists = prev.some(u => u.id === fallbackUser.id);
          return exists ? prev : [fallbackUser, ...prev];
        });
        setCurrentUserId(fallbackUser.id);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const currentUser = useMemo(
    () => (currentUserId ? users.find(u => u.id === currentUserId) || null : null),
    [users, currentUserId]
  );

  // Sync local bookmarks/history with authenticated user when present
  const bookmarks = currentUser?.bookmarks ?? localBookmarks;
  const history = currentUser?.history ?? localHistory;

  const currentRole: UserRole = currentUser ? currentUser.role : 'visiteur';

  const publishedArticles = useMemo(
    () => articles.filter(a => a.status === 'published'),
    [articles]
  );

  const readers = useMemo(
    () => users.filter(u => u.role === 'lecteur'),
    [users]
  );

  const hasArticleAccess = useCallback(
    (articleId: string) => {
      if (currentRole === 'administrateur' || currentRole === 'redacteur') return true;
      if (currentUser) {
        if (currentUser.subscriptionStatus === 'active') return true;
        return Boolean(currentUser.purchasedArticleIds?.includes(articleId));
      }
      if (guestAccess) {
        const targetArticle = articles.find(a => a.id === articleId);
        if (targetArticle && !targetArticle.is_premium) return true;
        return Boolean(guestAccess.purchasedArticleIds?.includes(articleId));
      }
      return false;
    },
    [currentRole, currentUser, guestAccess, articles]
  );

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const addToast = useCallback((message: string, type: ToastMessage['type'] = 'info') => {
    const id = 'toast_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  }, []);

  const pushActivity = useCallback(
    (action: string, target: string, type: TeamActivity['type'], actorOverride?: string) => {
      const actor = actorOverride || currentUser?.name || guestAccess?.pseudo || 'Rédaction';
      const entry: TeamActivity = {
        id: 'actv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
        actor,
        action,
        target,
        timestamp: 'À l’instant',
        type
      };
      setActivities(prev => [entry, ...prev].slice(0, 30));
      if (currentRole === 'administrateur' || currentRole === 'redacteur') {
        void recordAdminActivityInFirestore(entry);
      }
    },
    [currentUser, guestAccess, currentRole]
  );

  // Auth (100% Firebase Auth client-side + optional Express mirror when running full-stack)
  const login = useCallback(
    async (email: string, password: string) => {
      const hostname = typeof window !== 'undefined' ? window.location.hostname : undefined;
      try {
        const credential = await signInWithEmail(email, password);
        const fbUser = credential.user;
        const [{ user: cloudUser, transactions: cloudTxs }, resolvedRole] = await Promise.all([
          fetchUserProfileAndTransactionsFromFirestore(),
          resolveUserRoleFromFirestore(fbUser.uid, fbUser.email, Boolean(fbUser.emailVerified))
        ]);
        const loggedUser = buildUserFromFirebase(fbUser, cloudUser, undefined, resolvedRole);

        setUsers(prev => {
          const exists = prev.some(u => u.id === loggedUser.id);
          return exists
            ? prev.map(u => (u.id === loggedUser.id ? loggedUser : u))
            : [loggedUser, ...prev];
        });
        if (cloudTxs.length > 0) {
          setTransactions(prev => {
            const map = new Map(prev.map(t => [t.id, t]));
            cloudTxs.forEach(t => map.set(t.id, t));
            return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
          });
        }
        setCurrentUserId(loggedUser.id);
        setIsFirebaseAuthUser(true);
        setIsEmailVerified(Boolean(fbUser.emailVerified));

        if (fbUser.emailVerified) {
          void syncAuthenticatedUserProfileToFirestore(loggedUser);
        }

        // Optional silent sync with local Express dev backend if available
        try {
          const idToken = await fbUser.getIdToken();
          const apiRes = await tryFetchJson<{ sessionToken?: string }>('/api/auth/google', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`
            }
          });
          if (apiRes?.ok && typeof apiRes.data?.sessionToken === 'string') {
            setSessionToken(apiRes.data.sessionToken);
          }
        } catch {
          // Static Netlify deployment: no Express API required
        }

        const roleLabel =
          loggedUser.role === 'administrateur'
            ? 'Administrateur'
            : loggedUser.role === 'redacteur'
            ? 'Rédacteur'
            : 'Lecteur';
        addToast(`Bienvenue, ${loggedUser.name} (${roleLabel})`, 'success');
        return { ok: true, user: loggedUser };
      } catch (fbErr: unknown) {
        // Fallback to local Express API only when running with a live JSON server
        const apiRes = await tryFetchJson<{
          ok?: boolean;
          user?: UserAccount;
          sessionToken?: string;
          error?: string;
        }>('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        if (apiRes?.ok && apiRes.data?.ok && apiRes.data.user) {
          const loggedUser = apiRes.data.user;
          setUsers(prev => {
            const exists = prev.some(u => u.id === loggedUser.id);
            return exists
              ? prev.map(u => (u.id === loggedUser.id ? loggedUser : u))
              : [loggedUser, ...prev];
          });
          setCurrentUserId(loggedUser.id);
          setIsFirebaseAuthUser(false);
          setIsEmailVerified(true);
          if (typeof apiRes.data.sessionToken === 'string') {
            setSessionToken(apiRes.data.sessionToken);
          }
          addToast(
            `Bienvenue, ${loggedUser.name} (${loggedUser.role === 'administrateur' ? 'Administrateur' : 'Lecteur'})`,
            'success'
          );
          return { ok: true, user: loggedUser };
        }

        return {
          ok: false,
          error: formatFirebaseAuthError(fbErr, hostname)
        };
      }
    },
    [addToast]
  );

  const loginWithGoogle = useCallback(async () => {
    const hostname = typeof window !== 'undefined' ? window.location.hostname : undefined;
    try {
      const credential = await signInWithGoogle();
      const fbUser = credential.user;
      const [{ user: cloudUser, transactions: cloudTxs }, resolvedRole] = await Promise.all([
        fetchUserProfileAndTransactionsFromFirestore(),
        resolveUserRoleFromFirestore(fbUser.uid, fbUser.email, Boolean(fbUser.emailVerified))
      ]);
      let syncedUser = buildUserFromFirebase(fbUser, cloudUser, undefined, resolvedRole);

      // Optional silent sync with local Express dev backend (skipped seamlessly on Netlify)
      try {
        const idToken = await fbUser.getIdToken();
        const apiRes = await tryFetchJson<{
          ok?: boolean;
          user?: UserAccount;
          activity?: TeamActivity;
          sessionToken?: string;
        }>('/api/auth/google', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`
          }
        });
        if (apiRes?.ok && apiRes.data?.ok) {
          if (typeof apiRes.data.sessionToken === 'string') {
            setSessionToken(apiRes.data.sessionToken);
          }
          if (apiRes.data.activity) {
            setActivities(prev => [apiRes.data.activity!, ...prev].slice(0, 30));
          }
          if (apiRes.data.user) {
            syncedUser = {
              ...apiRes.data.user,
              ...syncedUser,
              subscriptionStatus:
                syncedUser.subscriptionStatus !== 'none'
                  ? syncedUser.subscriptionStatus
                  : apiRes.data.user.subscriptionStatus
            };
          }
        }
      } catch {
        // Static Netlify deployment: Firebase Auth + Firestore handles everything directly
      }

      setUsers(prev => {
        const exists = prev.some(u => u.id === syncedUser.id);
        return exists
          ? prev.map(u => (u.id === syncedUser.id ? syncedUser : u))
          : [syncedUser, ...prev];
      });
      if (cloudTxs.length > 0) {
        setTransactions(prev => {
          const map = new Map(prev.map(t => [t.id, t]));
          cloudTxs.forEach(t => map.set(t.id, t));
          return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
        });
      }
      setCurrentUserId(syncedUser.id);
      setIsFirebaseAuthUser(true);
      setIsEmailVerified(Boolean(fbUser.emailVerified));

      if (fbUser.emailVerified) {
        void syncAuthenticatedUserProfileToFirestore(syncedUser);
      }

      addToast(`Bienvenue, ${syncedUser.name} (Compte Google)`, 'success');
      return { ok: true, user: syncedUser };
    } catch (err: unknown) {
      return {
        ok: false,
        error: formatFirebaseAuthError(err, hostname)
      };
    }
  }, [addToast]);

  const registerReader = useCallback(
    async ({
      firstName,
      lastName,
      email,
      password
    }: {
      firstName: string;
      lastName: string;
      email: string;
      password: string;
    }) => {
      const hostname = typeof window !== 'undefined' ? window.location.hostname : undefined;
      try {
        const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
        const credential = await registerWithEmail(email, password, fullName);
        const fbUser = credential.user;
        const newUser = buildUserFromFirebase(fbUser, null, {
          firstName: firstName.trim(),
          lastName: lastName.trim()
        });

        setUsers(prev => {
          const exists = prev.some(u => u.id === newUser.id);
          return exists
            ? prev.map(u => (u.id === newUser.id ? newUser : u))
            : [newUser, ...prev];
        });
        setCurrentUserId(newUser.id);
        setIsFirebaseAuthUser(true);
        setIsEmailVerified(Boolean(fbUser.emailVerified));

        // Optional silent mirror to Express dev backend
        void tryFetchJson<{ activity?: TeamActivity; sessionToken?: string }>('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ firstName, lastName, email, password })
        }).then(apiRes => {
          if (apiRes?.ok && apiRes.data) {
            if (apiRes.data.activity) {
              setActivities(prev => [apiRes.data.activity!, ...prev].slice(0, 30));
            }
            if (typeof apiRes.data.sessionToken === 'string') {
              setSessionToken(apiRes.data.sessionToken);
            }
          }
        });

        addToast(
          'Compte créé ! Un e-mail de vérification vient de vous être envoyé.',
          'success'
        );
        return { ok: true, user: newUser };
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (code === 'auth/operation-not-allowed') {
          const apiRes = await tryFetchJson<{
            ok?: boolean;
            user?: UserAccount;
            activity?: TeamActivity;
            sessionToken?: string;
            error?: string;
          }>('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ firstName, lastName, email, password })
          });
          if (apiRes?.ok && apiRes.data?.ok && apiRes.data.user) {
            const newUser = apiRes.data.user;
            setUsers(prev => [newUser, ...prev]);
            if (apiRes.data.activity) {
              setActivities(prev => [apiRes.data.activity!, ...prev].slice(0, 30));
            }
            setCurrentUserId(newUser.id);
            setIsFirebaseAuthUser(false);
            setIsEmailVerified(true);
            if (typeof apiRes.data.sessionToken === 'string') {
              setSessionToken(apiRes.data.sessionToken);
            }
            addToast('Compte lecteur créé avec succès !', 'success');
            return { ok: true, user: newUser };
          }
        }
        return {
          ok: false,
          error: formatFirebaseAuthError(err, hostname)
        };
      }
    },
    [addToast]
  );

  const sendPasswordResetLink = useCallback(
    async (email: string) => {
      const cleaned = email.trim();
      if (!cleaned || !cleaned.includes('@')) {
        return {
          ok: false,
          error: 'Saisissez d’abord votre adresse e-mail ci-dessus pour recevoir le lien de réinitialisation.'
        };
      }
      try {
        await requestPasswordReset(cleaned);
        addToast(`Un lien de réinitialisation a été envoyé à ${cleaned}.`, 'success');
        return { ok: true };
      } catch (err: unknown) {
        const hostname = typeof window !== 'undefined' ? window.location.hostname : undefined;
        return { ok: false, error: formatFirebaseAuthError(err, hostname) };
      }
    },
    [addToast]
  );

  const resendAccountVerification = useCallback(async () => {
    try {
      await resendVerificationEmail();
      addToast('E-mail de vérification renvoyé ! Pensez à vérifier vos courriers indésirables.', 'success');
      return { ok: true };
    } catch (err: unknown) {
      const hostname = typeof window !== 'undefined' ? window.location.hostname : undefined;
      const msg = formatFirebaseAuthError(err, hostname);
      addToast(msg, 'error');
      return { ok: false, error: msg };
    }
  }, [addToast]);

  const refreshEmailVerificationStatus = useCallback(async () => {
    try {
      const refreshed = await refreshFirebaseUser();
      if (!refreshed) {
        return { ok: false, verified: false, error: 'Aucun compte connecté.' };
      }
      const verified = Boolean(refreshed.emailVerified);
      setIsEmailVerified(verified);

      if (verified) {
        const [{ user: cloudUser, transactions: cloudTxs }, resolvedRole] = await Promise.all([
          fetchUserProfileAndTransactionsFromFirestore(),
          resolveUserRoleFromFirestore(refreshed.uid, refreshed.email, true)
        ]);
        const updatedUser = buildUserFromFirebase(refreshed, cloudUser, undefined, resolvedRole);
        setUsers(prev => {
          const exists = prev.some(u => u.id === updatedUser.id);
          return exists
            ? prev.map(u => (u.id === updatedUser.id ? updatedUser : u))
            : [updatedUser, ...prev];
        });
        if (cloudTxs.length > 0) {
          setTransactions(prev => {
            const map = new Map(prev.map(t => [t.id, t]));
            cloudTxs.forEach(t => map.set(t.id, t));
            return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
          });
        }
        setCurrentUserId(updatedUser.id);
        void syncAuthenticatedUserProfileToFirestore(updatedUser);
        addToast('Adresse e-mail confirmée ! Votre compte est désormais synchronisé.', 'success');
      } else {
        addToast('Votre adresse e-mail n’est pas encore confirmée. Cliquez sur le lien reçu par e-mail.', 'info');
      }
      return { ok: true, verified };
    } catch (err: unknown) {
      const hostname = typeof window !== 'undefined' ? window.location.hostname : undefined;
      const msg = formatFirebaseAuthError(err, hostname);
      addToast(msg, 'error');
      return { ok: false, verified: false, error: msg };
    }
  }, [addToast]);

  // Guest Access (Sans compte : Pseudo + Téléphone — autonome sur Netlify)
  const activateGuestAccess = useCallback(
    async ({ pseudo, phone }: { pseudo: string; phone: string }) => {
      const cleanPseudo = pseudo.trim();
      const cleanPhone = phone.trim();
      if (cleanPseudo.length < 2 || cleanPhone.length < 6) {
        return {
          ok: false,
          error: 'Veuillez saisir un pseudo (2 caractères min.) et un numéro de téléphone valide.'
        };
      }

      const apiRes = await tryFetchJson<{
        ok?: boolean;
        guestAccess?: GuestAccess;
        error?: string;
      }>('/api/guest/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pseudo: cleanPseudo,
          phone: cleanPhone,
          guestToken: guestToken || undefined
        })
      });

      if (apiRes) {
        if (!apiRes.ok || !apiRes.data?.ok || !apiRes.data.guestAccess) {
          return {
            ok: false,
            error: apiRes.data?.error || 'Impossible d’activer l’accès invité.'
          };
        }
        const guest = apiRes.data.guestAccess;
        setGuestToken(guest.guestToken);
        setGuestAccess(guest);
        addToast(`Accès invité activé pour ${guest.pseudo} !`, 'success');
        return { ok: true, guestAccess: guest };
      }

      // Autonomous local guest session (Netlify static hosting)
      const localToken =
        guestToken || `gst_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const nowIso = new Date().toISOString();
      const localGuest: GuestAccess = {
        id: guestAccess?.id || `guest_${Date.now()}`,
        guestToken: localToken,
        pseudo: cleanPseudo,
        phone: cleanPhone,
        purchasedArticleIds: guestAccess?.purchasedArticleIds ?? [],
        createdAt: guestAccess?.createdAt || nowIso,
        updatedAt: nowIso
      };
      setGuestToken(localToken);
      setGuestAccess(localGuest);
      addToast(`Accès invité activé pour ${localGuest.pseudo} !`, 'success');
      return { ok: true, guestAccess: localGuest };
    },
    [guestToken, guestAccess, addToast]
  );

  const logoutGuest = useCallback(() => {
    setGuestAccess(null);
    setGuestToken(null);
    addToast('Session invité fermée.', 'info');
  }, [addToast]);

  const logout = useCallback(() => {
    setCurrentUserId(null);
    setSessionToken(null);
    setIsFirebaseAuthUser(false);
    setIsEmailVerified(true);
    setFacebookSyncConfig(null);
    void logOutFirebase().catch(() => {});
    addToast('Vous êtes maintenant déconnecté.', 'info');
  }, [addToast]);

  const deleteAccount = useCallback(async () => {
    if (!currentUser) return;
    const targetId = currentUser.id;
    const targetEmail = currentUser.email.toLowerCase();
    const hadActiveSub = currentUser.subscriptionStatus === 'active';

    try {
      const apiRes = await tryFetchJson<{ activity?: TeamActivity }>(
        `/api/auth/account/${encodeURIComponent(targetId)}`,
        { method: 'DELETE' }
      );
      await deleteAuthenticatedUserProfileFromFirestore();
      await deleteCurrentFirebaseUser().catch(() => logOutFirebase().catch(() => {}));

      setUsers(prev => prev.filter(u => u.id !== targetId));
      setTransactions(prev =>
        prev.filter(t => t.userId !== targetId && t.userEmail.toLowerCase() !== targetEmail)
      );
      setLocalBookmarks([]);
      setLocalHistory([]);
      if (apiRes?.ok && apiRes.data?.activity) {
        setActivities(prev => [apiRes.data.activity!, ...prev].slice(0, 30));
      }
      setCurrentUserId(null);
      setSessionToken(null);
      setIsFirebaseAuthUser(false);
      setIsEmailVerified(true);
      setFacebookSyncConfig(null);

      addToast(
        hadActiveSub
          ? 'Votre compte a été supprimé et votre abonnement en cours a été résilié.'
          : 'Votre compte a été définitivement supprimé.',
        'info'
      );
    } catch {
      addToast('Erreur lors de la suppression du compte.', 'error');
    }
  }, [currentUser, addToast]);

  // Bookmarks & Views
  const toggleBookmark = useCallback(
    (id: string) => {
      if (currentUser) {
        const currentBms = currentUser.bookmarks ?? localBookmarks;
        const next = currentBms.includes(id)
          ? currentBms.filter(item => item !== id)
          : [...currentBms, id];
        const updatedUser = { ...currentUser, bookmarks: next };
        setUsers(prev => prev.map(u => (u.id === currentUser.id ? updatedUser : u)));
        void fetch(`/api/users/${encodeURIComponent(currentUser.id)}/preferences`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bookmarks: next })
        }).catch(() => {});
        void syncAuthenticatedUserProfileToFirestore(updatedUser);
      } else {
        setLocalBookmarks(prev => (prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]));
      }
    },
    [currentUser, localBookmarks]
  );

  const recordView = useCallback(
    (id: string) => {
      setArticles(prev => prev.map(art => (art.id === id ? { ...art, views: art.views + 1 } : art)));
      void fetch(`/api/articles/${encodeURIComponent(id)}/view`, { method: 'POST' }).catch(() => {});

      if (currentUser) {
        const currentHist = currentUser.history ?? localHistory;
        const next = [id, ...currentHist.filter(item => item !== id)].slice(0, 20);
        const updatedUser = { ...currentUser, history: next };
        setUsers(prev => prev.map(u => (u.id === currentUser.id ? updatedUser : u)));
        void fetch(`/api/users/${encodeURIComponent(currentUser.id)}/preferences`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ history: next })
        }).catch(() => {});
        void syncAuthenticatedUserProfileToFirestore(updatedUser);
      } else {
        setLocalHistory(prev => [id, ...prev.filter(item => item !== id)].slice(0, 20));
      }
    },
    [currentUser, localHistory]
  );

  // Articles CRUD
  const addArticle = useCallback(
    (newArticle: Omit<Article, 'id' | 'views' | 'published_at'>) => {
      const tempId = 'art_' + Date.now();
      const article: Article = {
        ...newArticle,
        id: tempId,
        views: newArticle.status === 'published' ? 1 : 0,
        published_at: new Date().toISOString()
      };
      setArticles(prev => [article, ...prev]);
      void syncAdminArticleToFirestore(article);

      void tryFetchJson<{ article?: Article; activity?: TeamActivity }>('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newArticle, actor: currentUser?.name || 'Rédaction' })
      }).then(apiRes => {
        if (apiRes?.ok && apiRes.data?.article) {
          setArticles(prev => prev.map(a => (a.id === tempId ? apiRes.data.article! : a)));
          void syncAdminArticleToFirestore(apiRes.data.article);
        }
        if (apiRes?.ok && apiRes.data?.activity) {
          setActivities(prev => [apiRes.data.activity!, ...prev].slice(0, 30));
        }
      });

      addToast('Article enregistré avec succès.', 'success');
      return article;
    },
    [currentUser, addToast]
  );

  const updateArticle = useCallback(
    (id: string, updated: Partial<Article>) => {
      setArticles(prev =>
        prev.map(art => {
          if (art.id !== id) return art;
          const next = { ...art, ...updated };
          pushActivity('a modifié l’article', next.title, 'article');
          void syncAdminArticleToFirestore(next);
          return next;
        })
      );
      void fetch(`/api/articles/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated)
      }).catch(() => {});
      addToast('Article mis à jour.', 'success');
    },
    [pushActivity, addToast]
  );

  const deleteArticle = useCallback(
    (id: string) => {
      setArticles(prev => {
        const target = prev.find(a => a.id === id);
        if (target) pushActivity('a supprimé l’article', target.title, 'article');
        return prev.filter(art => art.id !== id);
      });
      void fetch(`/api/articles/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
      void deleteAdminArticleInFirestore(id);
      addToast('Article supprimé.', 'info');
    },
    [pushActivity, addToast]
  );

  const changeArticleStatus = useCallback(
    (id: string, status: ArticleStatus) => {
      const statusLabels: Record<ArticleStatus, string> = {
        published: 'Publié',
        draft: 'Brouillon',
        pending_review: 'En attente de relecture',
        unpublished: 'Dépublié',
        archived: 'Archivé'
      };
      const publishedAt = status === 'published' ? new Date().toISOString() : undefined;
      setArticles(prev =>
        prev.map(art => {
          if (art.id !== id) return art;
          const next = {
            ...art,
            status,
            published_at: publishedAt || art.published_at
          };
          pushActivity(`a passé en statut « ${statusLabels[status]} »`, art.title, 'article');
          void syncAdminArticleToFirestore(next);
          return next;
        })
      );
      void fetch(`/api/articles/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(publishedAt ? { status, published_at: publishedAt } : { status })
      }).catch(() => {});
      addToast(`Statut mis à jour : ${statusLabels[status]}`, 'success');
    },
    [pushActivity, addToast]
  );

  // Journalists CRUD
  const addJournalist = useCallback(
    (data: Omit<Journalist, 'id' | 'joinedAt'>) => {
      const tempId = 'j_' + Date.now();
      const j: Journalist = {
        ...data,
        id: tempId,
        joinedAt: new Date().toISOString().split('T')[0]
      };
      setJournalists(prev => [j, ...prev]);
      pushActivity('a ajouté le journaliste', j.name, 'journalist');
      void syncAdminJournalistToFirestore(j);

      void tryFetchJson<{ journalist?: Journalist }>('/api/journalists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      }).then(apiRes => {
        if (apiRes?.ok && apiRes.data?.journalist) {
          setJournalists(prev =>
            prev.map(item => (item.id === tempId ? apiRes.data.journalist! : item))
          );
          void syncAdminJournalistToFirestore(apiRes.data.journalist);
        }
      });
      addToast(`Journaliste ${j.name} ajouté à l’équipe.`, 'success');
      return j;
    },
    [pushActivity, addToast]
  );

  const updateJournalist = useCallback(
    (id: string, patch: Partial<Journalist>) => {
      setJournalists(prev =>
        prev.map(j => {
          if (j.id !== id) return j;
          const next = { ...j, ...patch };
          if (patch.name && patch.name !== j.name) {
            setArticles(arts => arts.map(a => (a.author === j.name ? { ...a, author: patch.name! } : a)));
          }
          pushActivity('a modifié la fiche journaliste', next.name, 'journalist');
          void syncAdminJournalistToFirestore(next);
          return next;
        })
      );
      void fetch(`/api/journalists/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch)
      }).catch(() => {});
      addToast('Profil journaliste mis à jour.', 'success');
    },
    [pushActivity, addToast]
  );

  const deleteJournalist = useCallback(
    (id: string) => {
      setJournalists(prev => {
        const target = prev.find(j => j.id === id);
        if (target) pushActivity('a retiré le journaliste', target.name, 'journalist');
        return prev.filter(j => j.id !== id);
      });
      void fetch(`/api/journalists/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
      void deleteAdminJournalistInFirestore(id);
      addToast('Journaliste supprimé.', 'info');
    },
    [pushActivity, addToast]
  );

  const toggleJournalistActive = useCallback(
    (id: string) => {
      setJournalists(prev =>
        prev.map(j => {
          if (j.id !== id) return j;
          const nextActive = !j.active;
          const next = { ...j, active: nextActive };
          pushActivity(nextActive ? 'a activé le profil' : 'a désactivé le profil', j.name, 'journalist');
          void fetch(`/api/journalists/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ active: nextActive })
          }).catch(() => {});
          void syncAdminJournalistToFirestore(next);
          return next;
        })
      );
    },
    [pushActivity]
  );

  // Categories CRUD
  const addCategory = useCallback(
    (data: { name: string; color: string; description: string }) => {
      const slug = data.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const cat: CategoryItem = {
        id: 'cat_' + Date.now(),
        slug: slug || 'categorie-' + Date.now(),
        name: data.name.trim(),
        color: data.color || '#277898',
        description: data.description.trim()
      };
      setCategories(prev => [...prev, cat]);
      pushActivity('a créé la catégorie', cat.name, 'category');
      void fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cat)
      }).catch(() => {});
      void syncAdminCategoryToFirestore(cat);
      addToast(`Catégorie « ${cat.name} » créée.`, 'success');
      return cat;
    },
    [pushActivity, addToast]
  );

  const updateCategory = useCallback(
    (id: string, patch: Partial<CategoryItem>) => {
      setCategories(prev =>
        prev.map(c => {
          if (c.id !== id) return c;
          const next = { ...c, ...patch };
          if (patch.name && patch.name !== c.name) {
            setArticles(arts => arts.map(a => (a.category === c.name ? { ...a, category: patch.name! } : a)));
          }
          pushActivity('a mis à jour la catégorie', next.name, 'category');
          void syncAdminCategoryToFirestore(next);
          return next;
        })
      );
      void fetch(`/api/categories/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch)
      }).catch(() => {});
      addToast('Catégorie modifiée.', 'success');
    },
    [pushActivity, addToast]
  );

  const deleteCategory = useCallback(
    (id: string) => {
      setCategories(prev => {
        const target = prev.find(c => c.id === id);
        if (target) pushActivity('a supprimé la catégorie', target.name, 'category');
        return prev.filter(c => c.id !== id);
      });
      void fetch(`/api/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
      void deleteAdminCategoryInFirestore(id);
      addToast('Catégorie supprimée.', 'info');
    },
    [pushActivity, addToast]
  );

  // Media CRUD
  const addMedia = useCallback(
    (data: { title: string; url: string; type: 'image' | 'video' }) => {
      const item: MediaItem = {
        id: 'med_' + Date.now(),
        title: data.title.trim(),
        url: data.url.trim(),
        type: data.type,
        addedAt: new Date().toISOString(),
        addedBy: currentUser?.name || 'Admin'
      };
      setMedia(prev => [item, ...prev]);
      pushActivity('a ajouté un média', item.title, 'media');
      void fetch('/api/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item)
      }).catch(() => {});
      void syncAdminMediaToFirestore(item);
      addToast('Média ajouté à la bibliothèque.', 'success');
      return item;
    },
    [currentUser, pushActivity, addToast]
  );

  const deleteMedia = useCallback(
    (id: string) => {
      setMedia(prev => {
        const target = prev.find(m => m.id === id);
        if (target) pushActivity('a supprimé le média', target.title, 'media');
        return prev.filter(m => m.id !== id);
      });
      void fetch(`/api/media/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
      void deleteAdminMediaInFirestore(id);
      addToast('Média supprimé.', 'info');
    },
    [pushActivity, addToast]
  );

  // Kiosque Editions CRUD (Rédacteurs & Administrateurs)
  const addEdition = useCallback(
    (data: Omit<Edition, 'id'>) => {
      const title = data.title.trim();
      const number = Number(data.number);
      const cover_image_url = data.cover_image_url.trim();
      const pdf_url = data.pdf_url ? data.pdf_url.trim() : '';

      if (!title || !Number.isFinite(number) || number <= 0 || !cover_image_url) {
        return {
          ok: false,
          error: 'Veuillez renseigner le titre, un numéro valide et l’image de couverture.'
        };
      }
      if (pdf_url && !isSafeEditionPdfUrl(pdf_url)) {
        return {
          ok: false,
          error: 'Le lien PDF doit être une adresse HTTPS valide (ex. Google Drive).'
        };
      }

      const edition: Edition = {
        id: 'ed_' + Date.now(),
        title,
        number: Math.round(number),
        date: data.date.trim() || new Date().toISOString().split('T')[0],
        cover_image_url,
        summary: data.summary.trim(),
        page_count: Math.min(Math.max(Number(data.page_count) || 12, 1), 400),
        ...(pdf_url ? { pdf_url } : {})
      };

      setEditions(prev =>
        [edition, ...prev.filter(e => e.id !== edition.id)].sort(
          (a, b) => b.date.localeCompare(a.date) || Number(b.number) - Number(a.number)
        )
      );
      pushActivity('a ajouté une édition au Kiosque', `${edition.title} N°${edition.number}`, 'edition');
      void fetch('/api/editions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...edition, actor: currentUser?.name || 'Rédaction' })
      }).catch(() => {});
      void syncAdminEditionToFirestore(edition);
      addToast(`Édition N°${edition.number} ajoutée au Kiosque.`, 'success');
      return { ok: true, edition };
    },
    [currentUser, pushActivity, addToast]
  );

  const updateEdition = useCallback(
    (id: string, patch: Partial<Edition>) => {
      const cleanPdf = patch.pdf_url !== undefined ? patch.pdf_url.trim() : undefined;
      if (cleanPdf && !isSafeEditionPdfUrl(cleanPdf)) {
        return {
          ok: false,
          error: 'Le lien PDF doit être une adresse HTTPS valide (ex. Google Drive).'
        };
      }

      setEditions(prev =>
        prev
          .map(e => {
            if (e.id !== id) return e;
            const next: Edition = {
              ...e,
              ...patch,
              ...(cleanPdf !== undefined ? { pdf_url: cleanPdf || undefined } : {})
            };
            pushActivity('a modifié une édition du Kiosque', `${next.title} N°${next.number}`, 'edition');
            void syncAdminEditionToFirestore(next);
            return next;
          })
          .sort((a, b) => b.date.localeCompare(a.date) || Number(b.number) - Number(a.number))
      );
      void fetch(`/api/editions/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch)
      }).catch(() => {});
      addToast('Édition du Kiosque mise à jour.', 'success');
      return { ok: true };
    },
    [pushActivity, addToast]
  );

  const deleteEdition = useCallback(
    (id: string) => {
      setEditions(prev => {
        const target = prev.find(e => e.id === id);
        if (target) {
          pushActivity('a retiré une édition du Kiosque', `${target.title} N°${target.number}`, 'edition');
        }
        return prev.filter(e => e.id !== id);
      });
      void fetch(`/api/editions/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
      void deleteAdminEditionInFirestore(id);
      addToast('Édition retirée du Kiosque.', 'info');
    },
    [pushActivity, addToast]
  );

  // YouTube RESISTE Live Feed & Editorial Videos CRUD
  const refreshResisteVideos = useCallback(
    async (force = false) => {
      setIsSyncingResiste(true);
      try {
        const qs = force ? '?refresh=1' : '';
        const res = await tryFetchJson<{
          ok?: boolean;
          videos?: EmissionVideoItem[];
          fetchedAt?: string;
          error?: string;
        }>(`/api/youtube/resiste${qs}`);
        if (res?.ok && res.data?.ok && Array.isArray(res.data.videos)) {
          setResisteLiveVideos(res.data.videos);
          setResisteLastSyncedAt(res.data.fetchedAt || new Date().toISOString());
          if (force) {
            addToast(
              `${res.data.videos.length} vidéos récentes synchronisées depuis YouTube RESISTE.`,
              'success'
            );
          }
        } else if (force) {
          addToast(
            res?.data?.error || 'Impossible de joindre le flux YouTube RESISTE pour le moment.',
            'error'
          );
        }
      } finally {
        setIsSyncingResiste(false);
      }
    },
    [addToast]
  );

  useEffect(() => {
    void refreshResisteVideos(false);
  }, [refreshResisteVideos]);

  const addEmissionVideo = useCallback(
    (data: {
      youtubeUrl: string;
      title: string;
      rubricKey: EmissionRubricKey;
      guest?: string;
      date?: string;
      description?: string;
      thumbnail?: string;
      duration?: string;
    }) => {
      const videoId = extractYouTubeVideoId(data.youtubeUrl);
      const title = data.title.trim();
      if (!videoId) {
        return {
          ok: false,
          error: 'Lien ou identifiant YouTube invalide. Collez un lien youtube.com ou youtu.be.'
        };
      }
      if (!title) {
        return {
          ok: false,
          error: 'Veuillez saisir le titre de la vidéo.'
        };
      }

      const nowIso = new Date().toISOString();
      const video: EmissionVideoItem = {
        id: `yt_${videoId}_${Date.now()}`,
        show: EMISSION_SHOW_LABELS[data.rubricKey],
        rubricKey: data.rubricKey,
        title,
        duration: data.duration?.trim() || 'YouTube RESISTE',
        guest: data.guest?.trim() || '',
        date:
          data.date?.trim() ||
          new Date().toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          }),
        publishedAt: nowIso,
        views: 0,
        videoId,
        description: data.description?.trim() || '',
        thumbnail: data.thumbnail?.trim() || `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
        source: 'manual'
      };

      setEmissionVideos(prev => [
        video,
        ...prev.filter(v => v.id !== video.id && v.videoId !== video.videoId)
      ]);
      pushActivity('a ajouté une vidéo YouTube RESISTE', video.title, 'video');
      void fetch('/api/emission-videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...video, actor: currentUser?.name || 'Rédaction' })
      }).catch(() => {});
      void syncAdminEmissionVideoToFirestore(video);
      addToast('Vidéo ajoutée à la rubrique Émissions.', 'success');
      return { ok: true, video };
    },
    [currentUser, pushActivity, addToast]
  );

  const deleteEmissionVideo = useCallback(
    (id: string) => {
      setEmissionVideos(prev => {
        const target = prev.find(v => v.id === id);
        if (target) pushActivity('a retiré une vidéo RESISTE', target.title, 'video');
        return prev.filter(v => v.id !== id);
      });
      void fetch(`/api/emission-videos/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
      void deleteAdminEmissionVideoInFirestore(id);
      addToast('Vidéo retirée de la sélection éditoriale.', 'info');
    },
    [pushActivity, addToast]
  );

  // Comments & Moderation
  const submitComment = useCallback(
    ({
      articleId,
      articleTitle,
      author,
      email,
      text
    }: {
      articleId: string;
      articleTitle: string;
      author: string;
      email?: string;
      text: string;
    }) => {
      const item: CommentItem = {
        id: 'com_' + Date.now(),
        articleId,
        articleTitle,
        author: author.trim(),
        email: email || currentUser?.email,
        date: 'À l’instant',
        text: text.trim(),
        likes: 0,
        status: 'pending'
      };
      setComments(prev => [item, ...prev]);
      pushActivity('a soumis un commentaire à modérer', articleTitle, 'comment', author.trim());
      void fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item)
      }).catch(() => {});
      void submitCommentToFirestore(item);
      addToast('Commentaire envoyé ! Il apparaîtra après validation de la rédaction.', 'info');
      return item;
    },
    [currentUser, pushActivity, addToast]
  );

  const moderateComment = useCallback(
    (id: string, status: Exclude<CommentStatus, 'pending'>) => {
      setComments(prev =>
        prev.map(c => {
          if (c.id !== id) return c;
          const next = { ...c, status };
          pushActivity(
            status === 'approved' ? 'a approuvé le commentaire de' : 'a rejeté le commentaire de',
            c.author,
            'comment'
          );
          void syncAdminCommentToFirestore(next);
          return next;
        })
      );
      void fetch(`/api/comments/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      }).catch(() => {});
      addToast(status === 'approved' ? 'Commentaire approuvé et visible sur l’article.' : 'Commentaire rejeté.', 'success');
    },
    [pushActivity, addToast]
  );

  const deleteComment = useCallback(
    (id: string) => {
      setComments(prev => prev.filter(c => c.id !== id));
      void fetch(`/api/comments/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
      void deleteCommentInFirestore(id);
      addToast('Commentaire supprimé.', 'info');
    },
    [addToast]
  );

  const likeComment = useCallback((id: string) => {
    setComments(prev =>
      prev.map(c => {
        if (c.id !== id) return c;
        const nextLikes = c.likes + 1;
        const next = { ...c, likes: nextLikes };
        void fetch(`/api/comments/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ likes: nextLikes })
        }).catch(() => {});
        void syncAdminCommentToFirestore(next);
        return next;
      })
    );
  }, []);

  // Subscribers & Offers
  const updateSubscriberStatus = useCallback(
    (userId: string, status: SubscriptionStatus, planId?: string) => {
      const targetOffer = offers.find(o => o.id === (planId || 'mensuel')) || offers[1] || offers[0];
      const now = new Date();
      const end = new Date(now.getTime() + (targetOffer?.durationDays || 30) * 86400000);

      setUsers(prev =>
        prev.map(u => {
          if (u.id !== userId) return u;
          const next: UserAccount = {
            ...u,
            subscriptionStatus: status,
            planId: status === 'none' ? undefined : planId || u.planId || targetOffer?.id,
            planName: status === 'none' ? undefined : targetOffer?.name || u.planName || 'Abonnement Mensuel',
            startDate: status === 'active' ? now.toISOString() : u.startDate,
            endDate:
              status === 'active'
                ? end.toISOString()
                : status === 'expired'
                ? new Date(now.getTime() - 86400000).toISOString()
                : u.endDate,
            paymentMethod: status === 'none' ? undefined : u.paymentMethod || 'Orange Money'
          };
          pushActivity(`a défini le statut « ${status} » pour`, u.name, 'subscriber');
          void fetch(`/api/subscribers/${encodeURIComponent(userId)}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              subscriptionStatus: next.subscriptionStatus,
              planId: next.planId ?? null,
              planName: next.planName ?? null,
              startDate: next.startDate ?? null,
              endDate: next.endDate ?? null,
              paymentMethod: next.paymentMethod ?? null
            })
          }).catch(() => {});
          return next;
        })
      );
      const labelMap: Record<SubscriptionStatus, string> = {
        none: 'Non abonné',
        active: 'Actif',
        expired: 'Expiré',
        pending: 'En attente'
      };
      addToast(`Statut abonné mis à jour : ${labelMap[status]}`, 'success');
    },
    [offers, pushActivity, addToast]
  );

  const updateUserRole = useCallback(
    async (
      userId: string,
      nextRole: Exclude<UserRole, 'visiteur'>
    ): Promise<{ ok: boolean; error?: string }> => {
      const target = users.find(u => u.id === userId || u.uid === userId);
      if (!target) {
        const err = 'Utilisateur introuvable.';
        addToast(err, 'error');
        return { ok: false, error: err };
      }

      if (isOwnerAdminEmail(target.email) && nextRole !== 'administrateur') {
        const err = 'Le compte propriétaire principal ne peut pas être rétrogradé.';
        addToast(err, 'error');
        return { ok: false, error: err };
      }

      if (auth.currentUser && target.uid) {
        const cloudRes = await setUserRoleInFirestore(
          { uid: target.uid, email: target.email },
          nextRole
        );
        if (!cloudRes.ok) {
          const err = cloudRes.error || 'Impossible de mettre à jour le rôle dans Firestore.';
          addToast(err, 'error');
          return { ok: false, error: err };
        }
      }

      setUsers(prev =>
        prev.map(u => (u.id === target.id ? { ...u, role: nextRole } : u))
      );

      const roleLabel: Record<Exclude<UserRole, 'visiteur'>, string> = {
        administrateur: 'Administrateur',
        redacteur: 'Rédacteur',
        lecteur: 'Lecteur'
      };
      pushActivity(
        `a attribué le rôle ${roleLabel[nextRole]} à`,
        `${target.name} (${target.email})`,
        'subscriber'
      );
      addToast(`Rôle de ${target.name} mis à jour : ${roleLabel[nextRole]}`, 'success');
      return { ok: true };
    },
    [users, pushActivity, addToast]
  );

  const updateOffer = useCallback(
    (id: string, patch: Partial<SubscriptionOffer>) => {
      setOffers(prev =>
        prev.map(o => {
          if (o.id !== id) return o;
          const next = normalizeOfferCopy({ ...o, ...patch });
          pushActivity('a modifié l’offre', next.name, 'offer');
          void syncAdminOfferToFirestore(next);
          return next;
        })
      );
      void tryFetchJson<{ offer?: SubscriptionOffer }>(`/api/offers/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch)
      }).then(apiRes => {
        if (apiRes?.ok && apiRes.data?.offer) {
          void syncAdminOfferToFirestore(apiRes.data.offer);
        }
      });
      addToast('Offre d’abonnement mise à jour.', 'success');
    },
    [pushActivity, addToast]
  );

  // Real Payment Gateways (SasPay FCFA, Stripe Card/Apple Pay EUR, PayPal EUR)
  const initiateGatewayPayment = useCallback(
    async ({
      mode,
      provider,
      offerId,
      articleId,
      articleTitle,
      payerName,
      payerPhone,
      payerEmail
    }: {
      mode: 'subscription' | 'single';
      provider: PaymentProviderName;
      offerId?: string;
      articleId?: string;
      articleTitle?: string;
      payerName: string;
      payerPhone: string;
      payerEmail?: string;
    }): Promise<GatewayCheckoutLaunchResult> => {
      try {
        const returnOrigin =
          typeof window !== 'undefined' ? window.location.origin : 'https://letemps.ci';

        const res = await fetch('/api/payments/create-checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode,
            provider,
            offerId,
            articleId,
            articleTitle,
            payerName: payerName.trim(),
            payerPhone: payerPhone.trim(),
            payerEmail: payerEmail?.trim() || currentUser?.email || undefined,
            userId: currentUser?.id || guestAccess?.id || undefined,
            returnOrigin
          })
        });

        const data = await res.json().catch(() => ({}));
        if (data?.requiresSimulation) {
          return { ok: true, requiresSimulation: true, gateway: data.gateway };
        }

        if (!res.ok || !data?.ok || !data?.checkoutUrl) {
          const err = data?.error || 'Impossible d’initialiser la session de paiement sécurisée.';
          addToast(err, 'error');
          return { ok: false, error: err };
        }

        const matchedOffer = offers.find(o => o.id === offerId) || offers[1] || offers[0];
        const useEuro = isEuroProvider(provider);
        const amountFcfa =
          mode === 'single' ? SINGLE_ARTICLE_PRICE : matchedOffer?.priceAmount || 4000;

        const pending: PendingCheckoutRecord = {
          mode,
          provider,
          gateway: data.gateway as PaymentGatewayKey,
          gatewayRef: data.gatewayRef,
          reference: data.reference || `LT-${Date.now().toString().slice(-6)}`,
          offerId: mode === 'single' ? `article:${articleId || ''}` : matchedOffer?.id || 'mensuel',
          offerName:
            mode === 'single'
              ? `Achat à l’unité — ${articleTitle || 'Article Le Temps'}`
              : matchedOffer?.name || 'Abonnement Mensuel',
          articleId,
          articleTitle,
          payerName: payerName.trim(),
          payerPhone: payerPhone.trim(),
          payerEmail: payerEmail?.trim() || currentUser?.email || undefined,
          amount:
            typeof data.amount === 'number'
              ? data.amount
              : useEuro
              ? fcfaToEur(amountFcfa)
              : amountFcfa,
          amountFcfa: typeof data.amountFcfa === 'number' ? data.amountFcfa : amountFcfa,
          currency: data.currency === 'EUR' || useEuro ? 'EUR' : 'FCFA',
          durationDays: mode === 'single' ? 0 : matchedOffer?.durationDays || 30,
          createdAt: new Date().toISOString()
        };

        try {
          sessionStorage.setItem(PENDING_CHECKOUT_KEY, JSON.stringify(pending));
        } catch {
          // Ignore storage quota issues
        }

        return {
          ok: true,
          checkoutUrl: data.checkoutUrl,
          gateway: data.gateway,
          gatewayRef: data.gatewayRef,
          reference: pending.reference
        };
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Erreur réseau lors de la connexion au prestataire de paiement.';
        addToast(message, 'error');
        return { ok: false, error: message };
      }
    },
    [offers, currentUser, guestAccess, addToast]
  );

  const verifyGatewayReturn = useCallback(
    async ({
      gateway,
      gatewayRef,
      ref
    }: {
      gateway?: PaymentGatewayKey;
      gatewayRef?: string;
      ref?: string;
    }): Promise<GatewayVerifyReturnResult> => {
      let pending: PendingCheckoutRecord | null = null;
      try {
        const raw = sessionStorage.getItem(PENDING_CHECKOUT_KEY);
        if (raw) pending = JSON.parse(raw) as PendingCheckoutRecord;
      } catch {
        pending = null;
      }

      const resolvedGateway = gateway || pending?.gateway;
      const resolvedGatewayRef = gatewayRef || pending?.gatewayRef;
      const resolvedRef = ref || pending?.reference;

      if (!resolvedGateway || !resolvedGatewayRef) {
        return {
          ok: false,
          error:
            'Impossible de retrouver la référence de transaction à vérifier. Consultez votre espace abonné si vous avez déjà payé.'
        };
      }

      try {
        const res = await fetch('/api/payments/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            gateway: resolvedGateway,
            gatewayRef: resolvedGatewayRef,
            reference: resolvedRef
          })
        });
        const data = await res.json().catch(() => ({}));

        if (!res.ok || !data?.ok || !data?.paid) {
          return {
            ok: false,
            error:
              data?.error ||
              'Le paiement n’a pas encore été confirmé par le prestataire. Veuillez réessayer.'
          };
        }

        // Prevent duplicate transaction recording on page reload
        const existingTx = transactions.find(
          t =>
            (resolvedGatewayRef && t.gatewayRef === resolvedGatewayRef) ||
            (resolvedRef && t.reference === resolvedRef)
        );
        if (existingTx) {
          try {
            sessionStorage.removeItem(PENDING_CHECKOUT_KEY);
          } catch {
            // ignore
          }
          return { ok: true, transaction: existingTx, articleId: existingTx.articleId };
        }

        const providerName: PaymentProviderName =
          pending?.provider ||
          (resolvedGateway === 'paypal'
            ? 'PayPal'
            : resolvedGateway === 'stripe'
            ? 'Stripe'
            : 'SasPay');

        const isSingle = pending?.mode === 'single' || Boolean(pending?.articleId);
        const now = new Date();
        const nowIso = now.toISOString();
        const durationDays = pending?.durationDays || 30;
        const verifiedCurrency: 'FCFA' | 'EUR' =
          data.currency === 'EUR' || pending?.currency === 'EUR' ? 'EUR' : 'FCFA';
        const verifiedAmount =
          typeof data.amount === 'number' && data.amount > 0
            ? data.amount
            : pending?.amount || (verifiedCurrency === 'EUR' ? fcfaToEur(4000) : 4000);
        const verifiedAmountFcfa =
          pending?.amountFcfa ||
          (verifiedCurrency === 'EUR'
            ? Math.round(verifiedAmount * EUR_TO_FCFA_RATE)
            : verifiedAmount);

        const tx: Transaction = {
          id: 'tx_' + Date.now(),
          reference: resolvedRef || `LT-${Math.floor(100000 + Math.random() * 900000)}`,
          gatewayRef: data.gatewayRef || resolvedGatewayRef,
          paymentMode: (data.mode as PaymentGatewayMode) || 'live',
          userId: currentUser?.id || guestAccess?.id || 'guest',
          userName: pending?.payerName || currentUser?.name || guestAccess?.pseudo || 'Lecteur',
          userEmail:
            pending?.payerEmail ||
            currentUser?.email ||
            (isSingle ? 'Accès Invité (sans compte)' : ''),
          accessType: currentUser ? 'subscriber' : 'guest',
          offerId: pending?.offerId || (isSingle ? `article:${pending?.articleId || ''}` : 'mensuel'),
          offerName: pending?.offerName || 'Abonnement Mensuel',
          articleId: pending?.articleId,
          amount: verifiedAmount,
          amountFcfa: verifiedAmountFcfa,
          currency: verifiedCurrency,
          provider: providerName,
          phone: pending?.payerPhone || currentUser?.phone || guestAccess?.phone || '',
          status: 'succeeded',
          date: nowIso
        };

        setTransactions(prev => [tx, ...prev]);

        if (isSingle && pending?.articleId) {
          const targetArticleId = pending.articleId;
          if (currentUser) {
            const updatedUser: UserAccount = {
              ...currentUser,
              purchasedArticleIds: Array.from(
                new Set([...(currentUser.purchasedArticleIds ?? []), targetArticleId])
              ),
              phone: tx.phone || currentUser.phone
            };
            setUsers(prev => prev.map(u => (u.id === updatedUser.id ? updatedUser : u)));
            void recordAuthenticatedPaymentInFirestore(tx, updatedUser);
          } else {
            const localToken = guestToken || `guest_${Date.now()}`;
            const updatedGuest: GuestAccess = {
              id: guestAccess?.id || `guest_${Date.now()}`,
              guestToken: localToken,
              pseudo: tx.userName || guestAccess?.pseudo || 'Invité',
              phone: tx.phone || guestAccess?.phone || '',
              purchasedArticleIds: Array.from(
                new Set([...(guestAccess?.purchasedArticleIds ?? []), targetArticleId])
              ),
              createdAt: guestAccess?.createdAt || nowIso,
              updatedAt: nowIso
            };
            setGuestToken(localToken);
            setGuestAccess(updatedGuest);
          }
        } else if (currentUser) {
          const end = new Date(now.getTime() + durationDays * 86400000);
          const updatedUser: UserAccount = {
            ...currentUser,
            subscriptionStatus: 'active',
            planId: pending?.offerId || 'mensuel',
            planName: pending?.offerName || 'Abonnement Mensuel',
            startDate: nowIso,
            endDate: end.toISOString(),
            paymentMethod: providerName,
            phone: tx.phone || currentUser.phone
          };
          setUsers(prev => prev.map(u => (u.id === updatedUser.id ? updatedUser : u)));
          void recordAuthenticatedPaymentInFirestore(tx, updatedUser);
        }

        try {
          sessionStorage.removeItem(PENDING_CHECKOUT_KEY);
        } catch {
          // ignore
        }

        addToast(
          isSingle
            ? 'Paiement confirmé ! Votre article est débloqué.'
            : `Paiement ${providerName} confirmé ! Votre abonnement est actif.`,
          'success'
        );

        return { ok: true, transaction: tx, articleId: pending?.articleId };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Impossible de vérifier le statut du paiement auprès du serveur.'
        };
      }
    },
    [transactions, currentUser, guestAccess, guestToken, addToast]
  );

  // Simulated Payments (Mobile Money FCFA & PayPal / Apple Pay / Carte bancaire EUR — autonome sur Netlify)
  const processSimulatedPayment = useCallback(
    async ({
      offerId,
      provider,
      payerName,
      payerPhone,
      payerEmail,
      simulateOutcome
    }: {
      offerId: string;
      provider: PaymentProviderName;
      payerName: string;
      payerPhone: string;
      payerEmail?: string;
      simulateOutcome: 'success' | 'failure';
    }): Promise<PaymentSimulationResult> => {
      const offer = offers.find(o => o.id === offerId) || offers[1] || offers[0];
      const useEuro = isEuroProvider(provider);
      const txBase: Transaction = {
        id: 'tx_' + Date.now(),
        reference: 'LT-' + Math.floor(100000 + Math.random() * 900000),
        userId: currentUser?.id || 'pending',
        userName: payerName.trim(),
        userEmail: payerEmail?.trim() || currentUser?.email || '',
        accessType: 'subscriber',
        offerId: offer.id,
        offerName: offer.name,
        amount: useEuro ? fcfaToEur(offer.priceAmount) : offer.priceAmount,
        amountFcfa: offer.priceAmount,
        currency: useEuro ? 'EUR' : offer.currency,
        provider,
        phone: payerPhone.trim(),
        status: simulateOutcome === 'success' ? 'succeeded' : 'failed',
        failureReason: simulateOutcome === 'failure' ? 'Paiement refusé — Simulation' : undefined,
        date: new Date().toISOString()
      };

      const apiRes = await tryFetchJson<{
        ok?: boolean;
        transaction?: Transaction;
        activity?: TeamActivity;
        user?: UserAccount;
        error?: string;
      }>('/api/payments/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'subscription',
          offerId: offer.id,
          provider,
          payerName: payerName.trim(),
          payerPhone: payerPhone.trim(),
          payerEmail: payerEmail?.trim() || undefined,
          userId: currentUser?.id || undefined,
          simulateOutcome
        })
      });

      if (apiRes) {
        const tx: Transaction = apiRes.data.transaction || txBase;
        if (apiRes.data.transaction) {
          setTransactions(prev => [tx, ...prev]);
        }
        if (apiRes.data.activity) {
          setActivities(prev => [apiRes.data.activity!, ...prev].slice(0, 30));
        }
        if (apiRes.data.user) {
          const updatedUser: UserAccount = apiRes.data.user;
          setUsers(prev => {
            const exists = prev.some(u => u.id === updatedUser.id);
            return exists
              ? prev.map(u => (u.id === updatedUser.id ? updatedUser : u))
              : [updatedUser, ...prev];
          });
          setCurrentUserId(updatedUser.id);
          if (apiRes.data.transaction) {
            void recordAuthenticatedPaymentInFirestore(tx, updatedUser);
          }
        }

        if (!apiRes.ok || !apiRes.data.ok) {
          const err = apiRes.data.error || 'Paiement refusé — Simulation';
          addToast(err, 'error');
          return { ok: false, transaction: tx, error: err };
        }

        addToast(`Paiement ${provider} validé ! Votre ${offer.name} est actif.`, 'success');
        return { ok: true, transaction: tx };
      }

      // Autonomous client + Firestore payment flow (Netlify static hosting)
      setTransactions(prev => [txBase, ...prev]);

      if (simulateOutcome === 'failure') {
        if (currentUser) {
          void recordAuthenticatedPaymentInFirestore(txBase, currentUser);
        }
        const err = 'Paiement refusé — Simulation';
        addToast(err, 'error');
        return { ok: false, transaction: txBase, error: err };
      }

      const now = new Date();
      const end = new Date(now.getTime() + (offer.durationDays || 30) * 86400000);
      if (currentUser) {
        const updatedUser: UserAccount = {
          ...currentUser,
          subscriptionStatus: 'active',
          planId: offer.id,
          planName: offer.name,
          startDate: now.toISOString(),
          endDate: end.toISOString(),
          paymentMethod: provider,
          phone: payerPhone.trim() || currentUser.phone
        };
        setUsers(prev => prev.map(u => (u.id === updatedUser.id ? updatedUser : u)));
        void recordAuthenticatedPaymentInFirestore(txBase, updatedUser);
      }

      addToast(`Paiement ${provider} validé ! Votre ${offer.name} est actif.`, 'success');
      return { ok: true, transaction: txBase };
    },
    [offers, currentUser, addToast]
  );

  const processSingleArticlePayment = useCallback(
    async ({
      articleId,
      articleTitle,
      provider,
      payerName,
      payerPhone,
      payerEmail,
      simulateOutcome
    }: {
      articleId: string;
      articleTitle: string;
      provider: PaymentProviderName;
      payerName: string;
      payerPhone: string;
      payerEmail?: string;
      simulateOutcome: 'success' | 'failure';
    }): Promise<PaymentSimulationResult> => {
      const useEuro = isEuroProvider(provider);
      const txBase: Transaction = {
        id: 'tx_' + Date.now(),
        reference: 'LT-' + Math.floor(100000 + Math.random() * 900000),
        userId: currentUser?.id || guestAccess?.id || 'guest',
        userName: payerName.trim(),
        userEmail: currentUser?.email || 'Accès Invité (sans compte)',
        accessType: currentUser ? 'subscriber' : 'guest',
        offerId: `article:${articleId}`,
        offerName: `Achat à l’unité — ${articleTitle}`,
        articleId,
        amount: useEuro ? fcfaToEur(SINGLE_ARTICLE_PRICE) : SINGLE_ARTICLE_PRICE,
        amountFcfa: SINGLE_ARTICLE_PRICE,
        currency: useEuro ? 'EUR' : 'FCFA',
        provider,
        phone: payerPhone.trim(),
        status: simulateOutcome === 'success' ? 'succeeded' : 'failed',
        failureReason: simulateOutcome === 'failure' ? 'Paiement refusé — Simulation' : undefined,
        date: new Date().toISOString()
      };

      const apiRes = await tryFetchJson<{
        ok?: boolean;
        transaction?: Transaction;
        activity?: TeamActivity;
        user?: UserAccount;
        guestAccess?: GuestAccess;
        error?: string;
      }>('/api/payments/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'single',
          articleId,
          articleTitle,
          provider,
          payerName: payerName.trim(),
          payerPhone: payerPhone.trim(),
          payerEmail: payerEmail?.trim() || undefined,
          userId: currentUser?.id || undefined,
          guestToken: !currentUser ? guestToken || undefined : undefined,
          simulateOutcome
        })
      });

      if (apiRes) {
        const tx: Transaction = apiRes.data.transaction || txBase;
        if (apiRes.data.transaction) {
          setTransactions(prev => [tx, ...prev]);
        }
        if (apiRes.data.activity) {
          setActivities(prev => [apiRes.data.activity!, ...prev].slice(0, 30));
        }
        if (apiRes.data.user) {
          const updatedUser: UserAccount = apiRes.data.user;
          setUsers(prev => {
            const exists = prev.some(u => u.id === updatedUser.id);
            return exists
              ? prev.map(u => (u.id === updatedUser.id ? updatedUser : u))
              : [updatedUser, ...prev];
          });
          setCurrentUserId(updatedUser.id);
          if (apiRes.data.transaction) {
            void recordAuthenticatedPaymentInFirestore(tx, updatedUser);
          }
        }
        if (apiRes.data.guestAccess) {
          const updatedGuest: GuestAccess = apiRes.data.guestAccess;
          setGuestToken(updatedGuest.guestToken);
          setGuestAccess(updatedGuest);
        }

        if (!apiRes.ok || !apiRes.data.ok) {
          const err = apiRes.data.error || 'Paiement refusé — Simulation';
          addToast(err, 'error');
          return { ok: false, transaction: tx, error: err };
        }

        addToast(
          currentUser
            ? 'Paiement validé ! Cet article est maintenant débloqué sur votre compte.'
            : 'Paiement validé ! Article débloqué en accès invité (sans compte).',
          'success'
        );
        return { ok: true, transaction: tx };
      }

      // Autonomous client + Firestore / localStorage single-article payment (Netlify static hosting)
      setTransactions(prev => [txBase, ...prev]);

      if (simulateOutcome === 'failure') {
        if (currentUser) {
          void recordAuthenticatedPaymentInFirestore(txBase, currentUser);
        }
        const err = 'Paiement refusé — Simulation';
        addToast(err, 'error');
        return { ok: false, transaction: txBase, error: err };
      }

      if (currentUser) {
        const nextIds = Array.from(
          new Set([...(currentUser.purchasedArticleIds ?? []), articleId])
        );
        const updatedUser: UserAccount = {
          ...currentUser,
          purchasedArticleIds: nextIds,
          phone: payerPhone.trim() || currentUser.phone
        };
        setUsers(prev => prev.map(u => (u.id === updatedUser.id ? updatedUser : u)));
        void recordAuthenticatedPaymentInFirestore(txBase, updatedUser);
      } else {
        const localToken =
          guestToken || `gst_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const nowIso = new Date().toISOString();
        const updatedGuest: GuestAccess = {
          id: guestAccess?.id || `guest_${Date.now()}`,
          guestToken: localToken,
          pseudo: guestAccess?.pseudo || payerName.trim() || 'Lecteur invité',
          phone: payerPhone.trim() || guestAccess?.phone || '',
          purchasedArticleIds: Array.from(
            new Set([...(guestAccess?.purchasedArticleIds ?? []), articleId])
          ),
          createdAt: guestAccess?.createdAt || nowIso,
          updatedAt: nowIso
        };
        setGuestToken(localToken);
        setGuestAccess(updatedGuest);
      }

      addToast(
        currentUser
          ? 'Paiement validé ! Cet article est maintenant débloqué sur votre compte.'
          : 'Paiement validé ! Article débloqué en accès invité (sans compte).',
        'success'
      );
      return { ok: true, transaction: txBase };
    },
    [currentUser, guestAccess, guestToken, addToast]
  );

  // Facebook Sync & Quick Import (Admin)
  const buildAdminHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (sessionToken) {
      headers['X-Session-Token'] = sessionToken;
    }
    try {
      const fbUser = auth.currentUser;
      if (fbUser) {
        const idToken = await fbUser.getIdToken();
        if (idToken) headers.Authorization = `Bearer ${idToken}`;
      }
    } catch {
      // Fall back to signed session token header
    }
    return headers;
  }, [sessionToken]);

  const refreshFacebookStatus = useCallback(async () => {
    if (currentRole !== 'administrateur') return;
    try {
      const headers = await buildAdminHeaders();
      const res = await fetch('/api/facebook/status', { headers });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.facebookSync) setFacebookSyncConfig(data.facebookSync);
      if (typeof data?.metaGraphConfigured === 'boolean') {
        setMetaGraphConfigured(data.metaGraphConfigured);
      }
    } catch {
      // Ignore silent refresh failures
    }
  }, [currentRole, buildAdminHeaders]);

  const refreshContactMessages = useCallback(async () => {
    if (currentRole !== 'administrateur') return;
    try {
      const headers = await buildAdminHeaders();
      const apiRes = await tryFetchJson<{ messages?: ContactMessage[] }>('/api/contact', {
        headers
      });
      if (apiRes?.ok && Array.isArray(apiRes.data?.messages)) {
        setContactMessages(apiRes.data.messages);
      }
      const cloudWorkspace = await fetchAdminWorkspaceFromFirestore();
      if (cloudWorkspace) {
        if (cloudWorkspace.contactMessages.length > 0) {
          setContactMessages(prev => {
            const map = new Map(prev.map(m => [m.id, m]));
            cloudWorkspace.contactMessages.forEach(m => map.set(m.id, m));
            return Array.from(map.values()).sort((a, b) =>
              b.createdAt.localeCompare(a.createdAt)
            );
          });
        }
        if (cloudWorkspace.articles.length > 0) {
          setArticles(prev => {
            const map = new Map(prev.map(a => [a.id, a]));
            cloudWorkspace.articles.forEach(a => map.set(a.id, a));
            return Array.from(map.values()).sort((a, b) =>
              b.published_at.localeCompare(a.published_at)
            );
          });
        }
        if (cloudWorkspace.categories.length > 0) {
          setCategories(prev => {
            const map = new Map(prev.map(c => [c.id, c]));
            cloudWorkspace.categories.forEach(c => map.set(c.id, c));
            return Array.from(map.values());
          });
        }
        if (cloudWorkspace.media.length > 0) {
          setMedia(prev => {
            const map = new Map(prev.map(m => [m.id, m]));
            cloudWorkspace.media.forEach(m => map.set(m.id, m));
            return Array.from(map.values());
          });
        }
        if (cloudWorkspace.journalists.length > 0) {
          setJournalists(prev => {
            const map = new Map(prev.map(j => [j.id, j]));
            cloudWorkspace.journalists.forEach(j => map.set(j.id, j));
            return Array.from(map.values());
          });
        }
        if (cloudWorkspace.comments.length > 0) {
          setComments(prev => {
            const map = new Map(prev.map(c => [c.id, c]));
            cloudWorkspace.comments.forEach(c => map.set(c.id, c));
            return Array.from(map.values());
          });
        }
        if (cloudWorkspace.offers.length > 0) {
          setOffers(prev => {
            const map = new Map(prev.map(o => [o.id, o]));
            cloudWorkspace.offers.forEach(o => map.set(o.id, normalizeOfferCopy(o)));
            return Array.from(map.values());
          });
        }
        if (cloudWorkspace.users.length > 0) {
          setUsers(prev => {
            const map = new Map(prev.map(u => [u.id, u]));
            cloudWorkspace.users.forEach(u => map.set(u.id, u));
            return Array.from(map.values());
          });
        }
        if (cloudWorkspace.transactions.length > 0) {
          setTransactions(prev => {
            const map = new Map(prev.map(t => [t.id, t]));
            cloudWorkspace.transactions.forEach(t => map.set(t.id, t));
            return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
          });
        }
        if (cloudWorkspace.activities.length > 0) {
          setActivities(prev => {
            const map = new Map(prev.map(a => [a.id, a]));
            cloudWorkspace.activities.forEach(a => map.set(a.id, a));
            return Array.from(map.values()).slice(0, 30);
          });
        }
      }
    } catch {
      // Ignore silent refresh failures
    }
  }, [currentRole, buildAdminHeaders]);

  useEffect(() => {
    if (currentRole === 'administrateur') {
      void refreshFacebookStatus();
      void refreshContactMessages();
    } else if (currentRole === 'redacteur') {
      void fetchEditorialWorkspaceFromFirestore().then(editorial => {
        if (!editorial) return;
        if (editorial.articles.length > 0) {
          setArticles(prev => {
            const map = new Map(prev.map(a => [a.id, a]));
            editorial.articles.forEach(a => map.set(a.id, a));
            return Array.from(map.values()).sort((a, b) =>
              b.published_at.localeCompare(a.published_at)
            );
          });
        }
        if (editorial.categories.length > 0) {
          setCategories(prev => {
            const map = new Map(prev.map(c => [c.id, c]));
            editorial.categories.forEach(c => map.set(c.id, c));
            return Array.from(map.values());
          });
        }
        if (editorial.media.length > 0) {
          setMedia(prev => {
            const map = new Map(prev.map(m => [m.id, m]));
            editorial.media.forEach(m => map.set(m.id, m));
            return Array.from(map.values());
          });
        }
        if (editorial.comments.length > 0) {
          setComments(prev => {
            const map = new Map(prev.map(c => [c.id, c]));
            editorial.comments.forEach(c => map.set(c.id, c));
            return Array.from(map.values()).sort((a, b) =>
              b.date.localeCompare(a.date)
            );
          });
        }
      });
    }
  }, [currentRole, refreshFacebookStatus, refreshContactMessages]);

  const saveFacebookSyncConfig = useCallback(
    async (patch: {
      pageUrl?: string;
      feedUrl?: string;
      autoSyncEnabled?: boolean;
      intervalMinutes?: number;
      autoPublish?: boolean;
      markAsFeatured?: boolean;
    }): Promise<{ ok: boolean; error?: string }> => {
      try {
        const headers = await buildAdminHeaders();
        const res = await fetch('/api/facebook/config', {
          method: 'PUT',
          headers,
          body: JSON.stringify(patch)
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          const err = data?.error || 'Impossible d’enregistrer la configuration Facebook.';
          addToast(err, 'error');
          return { ok: false, error: err };
        }
        if (data.facebookSync) setFacebookSyncConfig(data.facebookSync);
        if (typeof data.metaGraphConfigured === 'boolean') {
          setMetaGraphConfigured(data.metaGraphConfigured);
        }
        addToast('Configuration Sync Facebook enregistrée.', 'success');
        return { ok: true };
      } catch {
        const err = 'Impossible de joindre le serveur de synchronisation.';
        addToast(err, 'error');
        return { ok: false, error: err };
      }
    },
    [buildAdminHeaders, addToast]
  );

  const triggerFacebookSync = useCallback(async (): Promise<FacebookSyncSummary> => {
    setIsSyncingFacebook(true);
    try {
      const headers = await buildAdminHeaders();
      const res = await fetch('/api/facebook/sync', {
        method: 'POST',
        headers
      });
      const data = await res.json();
      if (Array.isArray(data.articles)) setArticles(data.articles);
      if (Array.isArray(data.media)) setMedia(data.media);
      if (Array.isArray(data.activities)) setActivities(data.activities);
      if (data.facebookSync) setFacebookSyncConfig(data.facebookSync);
      if (typeof data.metaGraphConfigured === 'boolean') {
        setMetaGraphConfigured(data.metaGraphConfigured);
      }
      if (Array.isArray(data.importedArticles)) {
        data.importedArticles.forEach((art: Article) => {
          void syncAdminArticleToFirestore(art);
        });
      }

      const summary: FacebookSyncSummary = data.summary || {
        ok: Boolean(res.ok && data.ok),
        source: 'rss_feed',
        syncedAt: new Date().toISOString(),
        importedArticles: 0,
        importedPhotos: 0,
        skippedDuplicates: 0,
        message: data.error || 'Synchronisation terminée.',
        error: data.error
      };
      addToast(summary.message, summary.ok ? 'success' : 'error');
      return summary;
    } catch {
      const fallback: FacebookSyncSummary = {
        ok: false,
        source: 'rss_feed',
        syncedAt: new Date().toISOString(),
        importedArticles: 0,
        importedPhotos: 0,
        skippedDuplicates: 0,
        message: 'Erreur réseau lors de la synchronisation Facebook.',
        error: 'Erreur réseau lors de la synchronisation Facebook.'
      };
      addToast(fallback.message, 'error');
      return fallback;
    } finally {
      setIsSyncingFacebook(false);
    }
  }, [buildAdminHeaders, addToast]);

  const previewFacebookLink = useCallback(
    async (url: string): Promise<FacebookLinkPreview> => {
      try {
        const headers = await buildAdminHeaders();
        const res = await fetch('/api/facebook/preview-link', {
          method: 'POST',
          headers,
          body: JSON.stringify({ url })
        });
        const data = (await res.json()) as FacebookLinkPreview;
        if (!res.ok || !data.ok) {
          addToast(data.error || 'Lien Facebook invalide.', 'error');
        } else if (data.warning) {
          addToast(data.warning, 'info');
        } else {
          addToast('Métadonnées récupérées depuis le lien Facebook.', 'success');
        }
        return data;
      } catch {
        const fallback: FacebookLinkPreview = {
          ok: false,
          url,
          error: 'Impossible d’analyser ce lien pour le moment.'
        };
        addToast(fallback.error!, 'error');
        return fallback;
      }
    },
    [buildAdminHeaders, addToast]
  );

  const importFacebookPost = useCallback(
    async (
      payload: FacebookQuickImportPayload
    ): Promise<{ ok: boolean; summary: FacebookSyncSummary; importedArticle?: Article }> => {
      setIsSyncingFacebook(true);
      try {
        const headers = await buildAdminHeaders();
        const res = await fetch('/api/facebook/import-post', {
          method: 'POST',
          headers,
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (Array.isArray(data.articles)) setArticles(data.articles);
        if (Array.isArray(data.media)) setMedia(data.media);
        if (Array.isArray(data.activities)) setActivities(data.activities);
        if (data.facebookSync) setFacebookSyncConfig(data.facebookSync);
        if (data.importedArticle) {
          void syncAdminArticleToFirestore(data.importedArticle);
        }

        const summary: FacebookSyncSummary = data.summary || {
          ok: Boolean(res.ok && data.ok),
          source: 'manual_import',
          syncedAt: new Date().toISOString(),
          importedArticles: data.importedArticle ? 1 : 0,
          importedPhotos: Array.isArray(data.importedMedia) ? data.importedMedia.length : 0,
          skippedDuplicates: 0,
          message: data.error || 'Import terminé.',
          error: data.error
        };
        addToast(summary.message, summary.ok ? 'success' : 'error');
        return {
          ok: summary.ok,
          summary,
          importedArticle: data.importedArticle
        };
      } catch {
        const fallback: FacebookSyncSummary = {
          ok: false,
          source: 'manual_import',
          syncedAt: new Date().toISOString(),
          importedArticles: 0,
          importedPhotos: 0,
          skippedDuplicates: 0,
          message: 'Erreur réseau lors de l’import Facebook.',
          error: 'Erreur réseau lors de l’import Facebook.'
        };
        addToast(fallback.message, 'error');
        return { ok: false, summary: fallback };
      } finally {
        setIsSyncingFacebook(false);
      }
    },
    [buildAdminHeaders, addToast]
  );

  // Contact Messages & Cloud Database Sync (autonome sur Netlify via Firestore)
  const submitContactMessage = useCallback(
    async (payload: {
      name: string;
      contactInfo: string;
      subject: string;
      message: string;
    }): Promise<{ ok: boolean; message?: ContactMessage; error?: string }> => {
      const apiRes = await tryFetchJson<{
        ok?: boolean;
        message?: ContactMessage;
        activity?: TeamActivity;
        error?: string;
      }>('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          ownerUid: auth.currentUser?.uid || undefined
        })
      });

      if (apiRes) {
        if (!apiRes.ok || !apiRes.data?.ok || !apiRes.data.message) {
          const err =
            apiRes.data?.error || 'Impossible d’enregistrer votre message pour le moment.';
          addToast(err, 'error');
          return { ok: false, error: err };
        }
        const created = apiRes.data.message;
        setContactMessages(prev => [created, ...prev]);
        if (apiRes.data.activity) {
          setActivities(prev => [apiRes.data.activity!, ...prev].slice(0, 30));
        }
        void submitContactMessageToFirestore(created);
        addToast('Votre message a bien été enregistré pour la rédaction de Le Temps.', 'success');
        return { ok: true, message: created };
      }

      // Autonomous Netlify static hosting path: write directly to Firestore for verified accounts
      const created: ContactMessage = {
        id: 'msg_' + Date.now(),
        ownerUid: auth.currentUser?.uid,
        name: payload.name.trim(),
        contactInfo: payload.contactInfo.trim(),
        subject: payload.subject.trim(),
        message: payload.message.trim(),
        status: 'new',
        createdAt: new Date().toISOString()
      };
      const savedToCloud = await submitContactMessageToFirestore(created);
      if (savedToCloud) {
        setContactMessages(prev => [created, ...prev]);
        addToast('Votre message a bien été enregistré pour la rédaction de Le Temps.', 'success');
        return { ok: true, message: created };
      }

      const err =
        'Connectez-vous à votre compte vérifié pour envoyer ce formulaire en ligne, ou écrivez directement à redaction@letemps.ci.';
      addToast(err, 'error');
      return { ok: false, error: err };
    },
    [addToast]
  );

  const updateContactMessageStatus = useCallback(
    async (id: string, status: ContactMessageStatus) => {
      setContactMessages(prev => prev.map(m => (m.id === id ? { ...m, status } : m)));
      try {
        const headers = await buildAdminHeaders();
        await fetch(`/api/contact/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ status })
        });
      } catch {
        // Keep optimistic update and mirror to Firestore
      }
      void updateAdminContactMessageStatusInFirestore(id, status);
      addToast(
        status === 'read'
          ? 'Message marqué comme lu.'
          : status === 'archived'
          ? 'Message archivé.'
          : 'Message remis en non lu.',
        'success'
      );
    },
    [buildAdminHeaders, addToast]
  );

  const deleteContactMessage = useCallback(
    async (id: string) => {
      setContactMessages(prev => prev.filter(m => m.id !== id));
      try {
        const headers = await buildAdminHeaders();
        await fetch(`/api/contact/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers
        });
      } catch {
        // Keep optimistic removal
      }
      void deleteAdminContactMessageInFirestore(id);
      addToast('Message supprimé.', 'info');
    },
    [buildAdminHeaders, addToast]
  );

  const syncAllDataToCloud = useCallback(async (): Promise<CloudCatalogSeedSummary> => {
    setIsSyncingCloud(true);
    try {
      const summary = await seedCatalogToFirestore({
        articles,
        categories,
        offers,
        media,
        journalists,
        editions,
        emissionVideos
      });
      if (summary.ok) {
        addToast(
          `Base cloud synchronisée : ${summary.syncedArticles} articles, ${summary.syncedCategories} catégories, ${summary.syncedOffers} offres, ${summary.syncedMedia} médias et ${summary.syncedJournalists} journalistes.`,
          'success'
        );
      } else {
        addToast(summary.error || 'Synchronisation cloud impossible.', 'error');
      }
      return summary;
    } finally {
      setIsSyncingCloud(false);
    }
  }, [articles, categories, offers, media, journalists, editions, emissionVideos, addToast]);

  const value: NewsStoreContextValue = {
    articles,
    publishedArticles,
    editions,
    emissionVideos,
    resisteLiveVideos,
    isSyncingResiste,
    resisteLastSyncedAt,
    users,
    readers,
    currentUser,
    guestAccess,
    currentRole,
    isLoadingStore,
    isFirebaseAuthUser,
    isEmailVerified,
    journalists,
    categories,
    media,
    comments,
    offers,
    transactions,
    activities,
    contactMessages,
    bookmarks,
    history,
    toasts,
    isSyncingCloud,
    addToast,
    dismissToast,
    login,
    loginWithGoogle,
    registerReader,
    sendPasswordResetLink,
    resendAccountVerification,
    refreshEmailVerificationStatus,
    activateGuestAccess,
    logoutGuest,
    logout,
    deleteAccount,
    toggleBookmark,
    recordView,
    addArticle,
    updateArticle,
    deleteArticle,
    changeArticleStatus,
    addJournalist,
    updateJournalist,
    deleteJournalist,
    toggleJournalistActive,
    addCategory,
    updateCategory,
    deleteCategory,
    addMedia,
    deleteMedia,
    addEdition,
    updateEdition,
    deleteEdition,
    refreshResisteVideos,
    addEmissionVideo,
    deleteEmissionVideo,
    submitComment,
    moderateComment,
    deleteComment,
    likeComment,
    updateSubscriberStatus,
    updateUserRole,
    updateOffer,
    hasArticleAccess,
    paymentConfig,
    refreshPaymentConfig,
    initiateGatewayPayment,
    verifyGatewayReturn,
    processSimulatedPayment,
    processSingleArticlePayment,
    facebookSyncConfig,
    metaGraphConfigured,
    isSyncingFacebook,
    refreshFacebookStatus,
    saveFacebookSyncConfig,
    triggerFacebookSync,
    previewFacebookLink,
    importFacebookPost,
    submitContactMessage,
    refreshContactMessages,
    updateContactMessageStatus,
    deleteContactMessage,
    syncAllDataToCloud
  };

  return <NewsStoreContext.Provider value={value}>{children}</NewsStoreContext.Provider>;
}

export function useNewsStore(): NewsStoreContextValue {
  const ctx = useContext(NewsStoreContext);
  if (!ctx) {
    throw new Error('useNewsStore doit être utilisé à l’intérieur de StoreProvider');
  }
  return ctx;
}

export function formatDateFr(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  } catch {
    return dateString;
  }
}

export function formatDateTimeFr(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dateString;
  }
}

export function formatTimeFr(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return '';
  }
}

export function formatPriceFcfa(amount: number): string {
  return amount.toLocaleString('fr-FR') + ' FCFA';
}

export function calculateReadingTime(content: string): number {
  const words = (content || '').replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
