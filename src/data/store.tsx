/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { Article, Edition, INITIAL_EDITIONS } from './mockData';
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
import { auth, signInWithGoogle, logOutFirebase } from '../lib/firebase';
import {
  type CloudCatalogSeedSummary,
  deleteAdminArticleInFirestore,
  deleteAdminCategoryInFirestore,
  deleteAdminContactMessageInFirestore,
  deleteAdminJournalistInFirestore,
  deleteAdminMediaInFirestore,
  deleteCommentInFirestore,
  fetchAdminWorkspaceFromFirestore,
  fetchPublicCatalogFromFirestore,
  recordAdminActivityInFirestore,
  recordAuthenticatedPaymentInFirestore,
  seedCatalogToFirestore,
  submitCommentToFirestore,
  submitContactMessageToFirestore,
  syncAdminArticleToFirestore,
  syncAdminCategoryToFirestore,
  syncAdminCommentToFirestore,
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

export interface PaymentSimulationResult {
  ok: boolean;
  transaction: Transaction;
  error?: string;
}

interface NewsStoreContextValue {
  // Core Data
  articles: Article[];
  publishedArticles: Article[];
  editions: Edition[];
  users: UserAccount[];
  readers: UserAccount[];
  currentUser: UserAccount | null;
  guestAccess: GuestAccess | null;
  currentRole: UserRole;
  isLoadingStore: boolean;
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

  // Subscribers & Offers
  updateSubscriberStatus: (userId: string, status: SubscriptionStatus, planId?: string) => void;
  updateOffer: (id: string, patch: Partial<SubscriptionOffer>) => void;

  // Article access control
  hasArticleAccess: (articleId: string) => boolean;

  // Simulated Payments (Mobile Money FCFA & PayPal / Apple Pay / Carte bancaire EUR)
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
  const [editions] = useState<Edition[]>(INITIAL_EDITIONS);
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
  const [guestAccess, setGuestAccess] = useState<GuestAccess | null>(null);
  const [isLoadingStore, setIsLoadingStore] = useState<boolean>(true);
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
  const [localBookmarks, setLocalBookmarks] = useState<string[]>(() =>
    readSessionStorage(SESSION_KEYS.BOOKMARKS, [])
  );
  const [localHistory, setLocalHistory] = useState<string[]>(() =>
    readSessionStorage(SESSION_KEYS.HISTORY, [])
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => writeSessionStorage(SESSION_KEYS.CURRENT_USER_ID, currentUserId), [currentUserId]);
  useEffect(() => writeSessionStorage(SESSION_KEYS.SESSION_TOKEN, sessionToken), [sessionToken]);
  useEffect(() => writeSessionStorage(SESSION_KEYS.GUEST_TOKEN, guestToken), [guestToken]);
  useEffect(() => writeSessionStorage(SESSION_KEYS.BOOKMARKS, localBookmarks), [localBookmarks]);
  useEffect(() => writeSessionStorage(SESSION_KEYS.HISTORY, localHistory), [localHistory]);

  const hydrateFromBackend = useCallback(async (tokenOverride?: string | null) => {
    try {
      const effectiveToken = tokenOverride !== undefined ? tokenOverride : guestToken;
      const qs = effectiveToken ? `?guestToken=${encodeURIComponent(effectiveToken)}` : '';
      const res = await fetch(`/api/bootstrap${qs}`);
      if (!res.ok) throw new Error('Bootstrap HTTP error');
      const data = await res.json();
      if (Array.isArray(data.articles)) setArticles(data.articles);
      if (Array.isArray(data.users)) setUsers(data.users);
      if (Array.isArray(data.journalists)) setJournalists(data.journalists);
      if (Array.isArray(data.categories)) setCategories(data.categories);
      if (Array.isArray(data.media)) setMedia(data.media);
      if (Array.isArray(data.comments)) setComments(data.comments);
      if (Array.isArray(data.offers)) setOffers(data.offers.map(normalizeOfferCopy));
      if (Array.isArray(data.transactions)) setTransactions(data.transactions);
      if (Array.isArray(data.activities)) setActivities(data.activities);
      if ('guestAccess' in data) {
        setGuestAccess(data.guestAccess || null);
      }

      // Merge any live public editorial updates stored in Firestore
      const cloudCatalog = await fetchPublicCatalogFromFirestore();
      if (cloudCatalog.articles.length > 0) {
        setArticles(prev => {
          const map = new Map(prev.map(a => [a.id, a]));
          cloudCatalog.articles.forEach(a => map.set(a.id, a));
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
          cloudCatalog.media.forEach(m => map.set(m.id, m));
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
    } catch (err) {
      console.error('Failed to hydrate store from API:', err);
    } finally {
      setIsLoadingStore(false);
    }
  }, [guestToken]);

  useEffect(() => {
    void hydrateFromBackend();
  }, [hydrateFromBackend]);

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
      if (currentRole === 'administrateur') return true;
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
      if (currentRole === 'administrateur') {
        void recordAdminActivityInFirestore(entry);
      }
    },
    [currentUser, guestAccess, currentRole]
  );

  // Auth
  const login = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (!res.ok || !data.ok || !data.user) {
          return {
            ok: false,
            error: data.error || 'Identifiants incorrects. Vérifiez votre e-mail et votre mot de passe.'
          };
        }
        const loggedUser: UserAccount = data.user;
        setUsers(prev => {
          const exists = prev.some(u => u.id === loggedUser.id);
          return exists ? prev.map(u => (u.id === loggedUser.id ? loggedUser : u)) : [loggedUser, ...prev];
        });
        setCurrentUserId(loggedUser.id);
        if (typeof data.sessionToken === 'string') {
          setSessionToken(data.sessionToken);
        }
        addToast(
          `Bienvenue, ${loggedUser.name} (${loggedUser.role === 'administrateur' ? 'Administrateur' : 'Lecteur'})`,
          'success'
        );
        return { ok: true, user: loggedUser };
      } catch {
        return { ok: false, error: 'Impossible de contacter le serveur d’authentification.' };
      }
    },
    [addToast]
  );

  const loginWithGoogle = useCallback(async () => {
    try {
      const credential = await signInWithGoogle();
      const idToken = await credential.user.getIdToken();
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`
        }
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.user) {
        return {
          ok: false,
          error: data.error || 'Connexion Google refusée par le serveur.'
        };
      }
      const syncedUser: UserAccount = data.user;
      setUsers(prev => {
        const exists = prev.some(u => u.id === syncedUser.id);
        return exists ? prev.map(u => (u.id === syncedUser.id ? syncedUser : u)) : [syncedUser, ...prev];
      });
      if (data.activity) {
        setActivities(prev => [data.activity, ...prev].slice(0, 30));
      }
      setCurrentUserId(syncedUser.id);
      if (typeof data.sessionToken === 'string') {
        setSessionToken(data.sessionToken);
      }
      void syncAuthenticatedUserProfileToFirestore(syncedUser);
      addToast(`Bienvenue, ${syncedUser.name} (Compte Google)`, 'success');
      return { ok: true, user: syncedUser };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        return { ok: false, error: 'Fenêtre de connexion Google fermée avant validation.' };
      }
      return {
        ok: false,
        error: 'Connexion Google impossible dans cet environnement. Utilisez votre e-mail et mot de passe.'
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
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ firstName, lastName, email, password })
        });
        const data = await res.json();
        if (!res.ok || !data.ok || !data.user) {
          return {
            ok: false,
            error: data.error || 'Impossible de créer le compte lecteur.'
          };
        }
        const newUser: UserAccount = data.user;
        setUsers(prev => [newUser, ...prev]);
        if (data.activity) {
          setActivities(prev => [data.activity, ...prev].slice(0, 30));
        }
        setCurrentUserId(newUser.id);
        if (typeof data.sessionToken === 'string') {
          setSessionToken(data.sessionToken);
        }
        addToast('Compte lecteur créé avec succès !', 'success');
        return { ok: true, user: newUser };
      } catch {
        return { ok: false, error: 'Erreur réseau lors de la création du compte.' };
      }
    },
    [addToast]
  );

  // Guest Access (Sans compte : Pseudo + Téléphone)
  const activateGuestAccess = useCallback(
    async ({ pseudo, phone }: { pseudo: string; phone: string }) => {
      try {
        const res = await fetch('/api/guest/activate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pseudo: pseudo.trim(),
            phone: phone.trim(),
            guestToken: guestToken || undefined
          })
        });
        const data = await res.json();
        if (!res.ok || !data.ok || !data.guestAccess) {
          return {
            ok: false,
            error: data.error || 'Impossible d’activer l’accès invité.'
          };
        }
        const guest: GuestAccess = data.guestAccess;
        setGuestToken(guest.guestToken);
        setGuestAccess(guest);
        addToast(`Accès invité activé pour ${guest.pseudo} !`, 'success');
        return { ok: true, guestAccess: guest };
      } catch {
        return { ok: false, error: 'Erreur réseau lors de l’activation de l’accès invité.' };
      }
    },
    [guestToken, addToast]
  );

  const logoutGuest = useCallback(() => {
    setGuestAccess(null);
    setGuestToken(null);
    addToast('Session invité fermée.', 'info');
  }, [addToast]);

  const logout = useCallback(() => {
    setCurrentUserId(null);
    setSessionToken(null);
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
      const res = await fetch(`/api/auth/account/${encodeURIComponent(targetId)}`, {
        method: 'DELETE'
      });
      const data = await res.json();

      setUsers(prev => prev.filter(u => u.id !== targetId));
      setTransactions(prev =>
        prev.filter(t => t.userId !== targetId && t.userEmail.toLowerCase() !== targetEmail)
      );
      setLocalBookmarks([]);
      setLocalHistory([]);
      if (data.activity) {
        setActivities(prev => [data.activity, ...prev].slice(0, 30));
      }
      setCurrentUserId(null);
      setSessionToken(null);
      setFacebookSyncConfig(null);
      void logOutFirebase().catch(() => {});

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

      void fetch('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newArticle, actor: currentUser?.name || 'Rédaction' })
      })
        .then(r => r.json())
        .then(data => {
          if (data?.article) {
            setArticles(prev => prev.map(a => (a.id === tempId ? data.article : a)));
            void syncAdminArticleToFirestore(data.article);
          }
          if (data?.activity) {
            setActivities(prev => [data.activity, ...prev].slice(0, 30));
          }
        })
        .catch(() => {});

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
      void fetch('/api/journalists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })
        .then(r => r.json())
        .then(res => {
          if (res?.journalist) {
            setJournalists(prev => prev.map(item => (item.id === tempId ? res.journalist : item)));
            void syncAdminJournalistToFirestore(res.journalist);
          }
        })
        .catch(() => {});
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

  const updateOffer = useCallback(
    (id: string, patch: Partial<SubscriptionOffer>) => {
      setOffers(prev =>
        prev.map(o => {
          if (o.id !== id) return o;
          const next = { ...o, ...patch };
          pushActivity('a modifié l’offre', next.name, 'offer');
          return next;
        })
      );
      void fetch(`/api/offers/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch)
      })
        .then(r => r.json())
        .then(data => {
          if (data?.offer) void syncAdminOfferToFirestore(data.offer);
        })
        .catch(() => {});
      addToast('Offre d’abonnement mise à jour.', 'success');
    },
    [pushActivity, addToast]
  );

  // Simulated Payments (Mobile Money FCFA & PayPal / Apple Pay / Carte bancaire EUR -> PostgreSQL)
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
      const fallbackTx: Transaction = {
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
        status: 'failed',
        failureReason: 'Erreur réseau lors du paiement',
        date: new Date().toISOString()
      };

      try {
        const res = await fetch('/api/payments/simulate', {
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
        const data = await res.json();
        const tx: Transaction = data.transaction || fallbackTx;
        if (data.transaction) {
          setTransactions(prev => [tx, ...prev]);
        }
        if (data.activity) {
          setActivities(prev => [data.activity, ...prev].slice(0, 30));
        }
        if (data.user) {
          const updatedUser: UserAccount = data.user;
          setUsers(prev => {
            const exists = prev.some(u => u.id === updatedUser.id);
            return exists ? prev.map(u => (u.id === updatedUser.id ? updatedUser : u)) : [updatedUser, ...prev];
          });
          setCurrentUserId(updatedUser.id);
          if (data.transaction) {
            void recordAuthenticatedPaymentInFirestore(tx, updatedUser);
          }
        }

        if (!res.ok || !data.ok) {
          const err = data.error || 'Paiement refusé — Simulation';
          addToast(err, 'error');
          return { ok: false, transaction: tx, error: err };
        }

        addToast(`Paiement ${provider} validé ! Votre ${offer.name} est actif.`, 'success');
        return { ok: true, transaction: tx };
      } catch {
        addToast('Impossible de joindre le serveur de paiement.', 'error');
        return { ok: false, transaction: fallbackTx, error: 'Impossible de joindre le serveur de paiement.' };
      }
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
      const fallbackTx: Transaction = {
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
        status: 'failed',
        failureReason: 'Erreur réseau lors du paiement',
        date: new Date().toISOString()
      };

      try {
        const res = await fetch('/api/payments/simulate', {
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
        const data = await res.json();
        const tx: Transaction = data.transaction || fallbackTx;
        if (data.transaction) {
          setTransactions(prev => [tx, ...prev]);
        }
        if (data.activity) {
          setActivities(prev => [data.activity, ...prev].slice(0, 30));
        }
        if (data.user) {
          const updatedUser: UserAccount = data.user;
          setUsers(prev => {
            const exists = prev.some(u => u.id === updatedUser.id);
            return exists ? prev.map(u => (u.id === updatedUser.id ? updatedUser : u)) : [updatedUser, ...prev];
          });
          setCurrentUserId(updatedUser.id);
          if (data.transaction) {
            void recordAuthenticatedPaymentInFirestore(tx, updatedUser);
          }
        }
        if (data.guestAccess) {
          const updatedGuest: GuestAccess = data.guestAccess;
          setGuestToken(updatedGuest.guestToken);
          setGuestAccess(updatedGuest);
        }

        if (!res.ok || !data.ok) {
          const err = data.error || 'Paiement refusé — Simulation';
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
      } catch {
        addToast('Impossible de joindre le serveur de paiement.', 'error');
        return { ok: false, transaction: fallbackTx, error: 'Impossible de joindre le serveur de paiement.' };
      }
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
      const res = await fetch('/api/contact', { headers });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.messages)) {
          setContactMessages(data.messages);
        }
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
      }
    } catch {
      // Ignore silent refresh failures
    }
  }, [currentRole, buildAdminHeaders]);

  useEffect(() => {
    if (currentRole === 'administrateur') {
      void refreshFacebookStatus();
      void refreshContactMessages();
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

  // Contact Messages & Cloud Database Sync
  const submitContactMessage = useCallback(
    async (payload: {
      name: string;
      contactInfo: string;
      subject: string;
      message: string;
    }): Promise<{ ok: boolean; message?: ContactMessage; error?: string }> => {
      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            ownerUid: auth.currentUser?.uid || undefined
          })
        });
        const data = await res.json();
        if (!res.ok || !data.ok || !data.message) {
          const err = data?.error || 'Impossible d’enregistrer votre message pour le moment.';
          addToast(err, 'error');
          return { ok: false, error: err };
        }
        const created: ContactMessage = data.message;
        setContactMessages(prev => [created, ...prev]);
        if (data.activity) {
          setActivities(prev => [data.activity, ...prev].slice(0, 30));
        }
        void submitContactMessageToFirestore(created);
        addToast('Votre message a bien été enregistré pour la rédaction de Le Temps.', 'success');
        return { ok: true, message: created };
      } catch {
        const err = 'Impossible de joindre le serveur pour envoyer votre message.';
        addToast(err, 'error');
        return { ok: false, error: err };
      }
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
        journalists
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
  }, [articles, categories, offers, media, journalists, addToast]);

  const value: NewsStoreContextValue = {
    articles,
    publishedArticles,
    editions,
    users,
    readers,
    currentUser,
    guestAccess,
    currentRole,
    isLoadingStore,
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
    submitComment,
    moderateComment,
    deleteComment,
    likeComment,
    updateSubscriberStatus,
    updateOffer,
    hasArticleAccess,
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
