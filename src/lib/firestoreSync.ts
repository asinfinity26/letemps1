/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type { Article, Edition } from '../data/mockData';
import type { EmissionVideoItem } from '../data/youtubeResiste';
import { normalizeOfferCopy } from '../data/demoSeed';
import type {
  CategoryItem,
  CommentItem,
  ContactMessage,
  ContactMessageStatus,
  Journalist,
  MediaItem,
  PaymentGatewayMode,
  SubscriptionOffer,
  TeamActivity,
  Transaction,
  UserAccount,
  UserRole
} from '../data/types';

export const OWNER_ADMIN_EMAIL = 'armelemmanuelabbeassamoi@gmail.com';

function normalizeStaffRole(rawRole: unknown): Exclude<UserRole, 'visiteur'> {
  if (rawRole === 'administrateur') return 'administrateur';
  if (rawRole === 'redacteur') return 'redacteur';
  return 'lecteur';
}

function normalizePaymentMode(raw: unknown): PaymentGatewayMode | undefined {
  if (raw === 'live' || raw === 'sandbox' || raw === 'simulation') {
    return raw;
  }
  return undefined;
}

function clampString(value: string | undefined, max: number): string {
  return String(value ?? '').trim().slice(0, max);
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || 'doc_1';
}

function sanitizeSlug(raw: string): string {
  return (
    raw
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 80) || 'rubrique'
  );
}

function normalizeTimestampToIso(value: unknown, fallback?: string): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return fallback || new Date().toISOString();
}

function buildArticlePayload(article: Article): Record<string, unknown> {
  const artId = sanitizeId(article.id);
  const title = clampString(article.title, 300);
  const payload: Record<string, unknown> = {
    id: artId,
    title: title.length >= 3 ? title : `${title || 'Article'} Le Temps`,
    excerpt: clampString(article.excerpt || title || 'Article Le Temps', 1000) || 'Article Le Temps',
    category: clampString(article.category || 'Actualité', 80) || 'Actualité',
    author: clampString(article.author ?? '', 120),
    image_url: clampString(article.image_url || '', 1000),
    is_premium: Boolean(article.is_premium),
    status: article.status || 'published',
    is_featured: Boolean(article.is_featured),
    published_at: clampString(article.published_at || new Date().toISOString(), 64),
    views: Math.max(0, Math.round(Number(article.views) || 0)),
    content: clampString(article.content || '', 100000),
    updatedAt: serverTimestamp()
  };

  if (article.youtube_url && article.youtube_url.trim()) {
    payload.youtube_url = clampString(article.youtube_url, 500);
  }
  if (article.sourcePlatform === 'facebook') {
    payload.sourcePlatform = 'facebook';
  }
  if (article.sourceExternalId && article.sourceExternalId.trim()) {
    payload.sourceExternalId = clampString(article.sourceExternalId, 200);
  }
  if (article.sourceUrl && article.sourceUrl.trim()) {
    payload.sourceUrl = clampString(article.sourceUrl, 1000);
  }
  if (Array.isArray(article.gallery_images) && article.gallery_images.length > 0) {
    const cleanGallery = article.gallery_images
      .map(url => clampString(url, 1000))
      .filter(Boolean)
      .slice(0, 12);
    if (cleanGallery.length > 0) {
      payload.gallery_images = cleanGallery;
    }
  }

  return payload;
}

function buildCategoryPayload(category: CategoryItem): Record<string, unknown> {
  const id = sanitizeId(category.id);
  return {
    id,
    slug: sanitizeSlug(category.slug || category.name),
    name: clampString(category.name || 'Rubrique', 80) || 'Rubrique',
    color: clampString(category.color || '#277898', 20) || '#277898',
    description: clampString(category.description || '', 500)
  };
}

function buildMediaPayload(media: MediaItem): Record<string, unknown> {
  const id = sanitizeId(media.id);
  return {
    id,
    title: clampString(media.title || 'Média Le Temps', 200) || 'Média Le Temps',
    url: clampString(media.url || '', 1000),
    type: media.type === 'video' ? 'video' : 'image',
    addedAt: clampString(media.addedAt || new Date().toISOString(), 64),
    addedBy: clampString(media.addedBy ?? '', 120)
  };
}

function buildEditionPayload(edition: Edition): Record<string, unknown> {
  const id = sanitizeId(edition.id);
  const title = clampString(edition.title || `Le Temps N° ${edition.number}`, 200);
  const payload: Record<string, unknown> = {
    id,
    number: Math.max(1, Math.min(999999, Math.round(Number(edition.number) || 1))),
    date: clampString(edition.date || new Date().toISOString().slice(0, 10), 64),
    title: title.length >= 2 ? title : `Édition ${id}`,
    cover_image_url: clampString(edition.cover_image_url || '', 450000),
    page_count: Math.max(1, Math.min(500, Math.round(Number(edition.page_count) || 16))),
    summary: clampString(edition.summary || '', 1500),
    updatedAt: serverTimestamp()
  };
  if (edition.pdf_url && edition.pdf_url.trim()) {
    payload.pdf_url = clampString(edition.pdf_url, 1000);
  }
  return payload;
}

function buildEmissionVideoPayload(video: EmissionVideoItem): Record<string, unknown> {
  const id = sanitizeId(video.id);
  const title = clampString(video.title || 'Émission Résiste Média', 240);
  const payload: Record<string, unknown> = {
    id,
    show: clampString(video.show || 'Le Grand Moment', 80) || 'Le Grand Moment',
    rubricKey: ['grand-format', 'cmon-crush', 'tranche-de-vie', 'temps-emploi'].includes(
      video.rubricKey
    )
      ? video.rubricKey
      : 'grand-format',
    title: title.length >= 2 ? title : 'Émission Résiste',
    duration: clampString(video.duration || 'YouTube RESISTE', 64),
    guest: clampString(video.guest || '', 200),
    date: clampString(video.date || '', 64),
    views: Math.max(0, Math.round(Number(video.views) || 0)),
    videoId: clampString(video.videoId || '', 32),
    description: clampString(video.description || '', 1500),
    thumbnail: clampString(
      video.thumbnail ||
        (video.videoId
          ? `https://img.youtube.com/vi/${video.videoId}/hqdefault.jpg`
          : '/assets/aistudio/IOJO_8aa94228.png'),
      1000
    ),
    updatedAt: serverTimestamp()
  };
  if (video.publishedAt && video.publishedAt.trim()) {
    payload.publishedAt = clampString(video.publishedAt, 64);
  }
  if (video.source === 'youtube_rss' || video.source === 'manual' || video.source === 'seed') {
    payload.source = video.source;
  }
  return payload;
}

function buildJournalistPayload(journalist: Journalist): Record<string, unknown> {
  const id = sanitizeId(journalist.id);
  return {
    id,
    name: clampString(journalist.name || 'Journaliste', 120) || 'Journaliste',
    role: clampString(journalist.role || 'Rédacteur', 120) || 'Rédacteur',
    email: clampString(journalist.email || 'redaction@letemps.ci', 200) || 'redaction@letemps.ci',
    bio: clampString(journalist.bio || '', 1000),
    avatar: clampString(journalist.avatar || '', 1000),
    active: Boolean(journalist.active),
    joinedAt: clampString(journalist.joinedAt || new Date().toISOString().split('T')[0], 64)
  };
}

function buildOfferPayload(offer: SubscriptionOffer): Record<string, unknown> {
  const normalized = normalizeOfferCopy(offer);
  const offerId = sanitizeId(normalized.id);
  const payload: Record<string, unknown> = {
    id: offerId,
    level: clampString(normalized.level, 120),
    name: clampString(normalized.name, 120),
    priceAmount: Math.max(0, Math.round(normalized.priceAmount)),
    priceFormatted: clampString(normalized.priceFormatted, 40),
    currency: normalized.currency === 'EUR' ? 'EUR' : 'FCFA',
    durationDays: Math.max(1, Math.round(normalized.durationDays)),
    period: clampString(normalized.period, 80),
    description: clampString(normalized.description, 500),
    popular: Boolean(normalized.popular),
    active: Boolean(normalized.active),
    features: (normalized.features ?? []).slice(0, 20).map(f => clampString(f, 128))
  };
  if (normalized.badge && normalized.badge.trim()) {
    payload.badge = clampString(normalized.badge, 60);
  }
  return payload;
}

async function safeList<T>(
  path: string,
  q: ReturnType<typeof query>,
  mapper?: (raw: Record<string, unknown>) => T
): Promise<T[]> {
  try {
    const snap = await getDocs(q);
    return snap.docs.map(d => {
      const raw = d.data() as Record<string, unknown>;
      return mapper ? mapper(raw) : (raw as unknown as T);
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, path);
    } catch {
      // Handled gracefully with fallback
    }
    return [];
  }
}

export async function fetchPublicCatalogFromFirestore(): Promise<{
  articles: Article[];
  categories: CategoryItem[];
  media: MediaItem[];
  offers: SubscriptionOffer[];
  comments: CommentItem[];
  editions: Edition[];
  emissionVideos: EmissionVideoItem[];
}> {
  const [articles, categories, media, offers, comments, editions, emissionVideos] =
    await Promise.all([
      safeList<Article>(
        'articles',
        query(collection(db, 'articles'), where('status', '==', 'published'), limit(50))
      ),
      safeList<CategoryItem>('categories', query(collection(db, 'categories'), limit(50))),
      safeList<MediaItem>('media_items', query(collection(db, 'media_items'), limit(50))),
      safeList<SubscriptionOffer>(
        'subscription_offers',
        query(collection(db, 'subscription_offers'), where('active', '==', true), limit(10))
      ),
      safeList<CommentItem>(
        'comments',
        query(collection(db, 'comments'), where('status', '==', 'approved'), limit(50))
      ),
      safeList<Edition>('editions', query(collection(db, 'editions'), limit(60))),
      safeList<EmissionVideoItem>(
        'emission_videos',
        query(collection(db, 'emission_videos'), limit(80))
      )
    ]);

  return { articles, categories, media, offers, comments, editions, emissionVideos };
}

/**
 * Resolves the authoritative RBAC role for the currently signed-in verified user
 * by checking the bootstrapped owner email, /admins/{uid}, and /editors/{uid}.
 */
export async function resolveUserRoleFromFirestore(
  uid: string,
  email: string | null | undefined,
  emailVerified: boolean
): Promise<Exclude<UserRole, 'visiteur'>> {
  const normalizedEmail = (email || '').trim().toLowerCase();
  if (emailVerified && normalizedEmail === OWNER_ADMIN_EMAIL) {
    return 'administrateur';
  }
  if (!emailVerified || !uid) {
    return 'lecteur';
  }

  const cleanUid = sanitizeId(uid);
  try {
    const [adminSnap, editorSnap] = await Promise.all([
      getDoc(doc(db, 'admins', cleanUid)).catch(() => null),
      getDoc(doc(db, 'editors', cleanUid)).catch(() => null)
    ]);
    if (adminSnap && adminSnap.exists()) {
      return 'administrateur';
    }
    if (editorSnap && editorSnap.exists()) {
      return 'redacteur';
    }
  } catch {
    // Fallback to lecteur if offline or unauthenticated
  }
  return 'lecteur';
}

/**
 * Loads editorial collections accessible to a Rédacteur (articles, categories, media, comments).
 * Never queries Admin-only PII collections (users, transactions, contact_messages, journalists).
 */
export async function fetchEditorialWorkspaceFromFirestore(): Promise<{
  articles: Article[];
  categories: CategoryItem[];
  media: MediaItem[];
  comments: CommentItem[];
} | null> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return null;

  const [articles, categories, media, comments] = await Promise.all([
    safeList<Article>('articles', query(collection(db, 'articles'), limit(50))),
    safeList<CategoryItem>('categories', query(collection(db, 'categories'), limit(50))),
    safeList<MediaItem>('media_items', query(collection(db, 'media_items'), limit(50))),
    safeList<CommentItem>('comments', query(collection(db, 'comments'), limit(50)))
  ]);

  return { articles, categories, media, comments };
}

/**
 * Atomically promotes or demotes a verified user's role across /users/{uid}, /admins/{uid}, and /editors/{uid}.
 * Admin-only operation enforced by Firestore security rules.
 */
export async function setUserRoleInFirestore(
  targetUser: { uid: string; email: string },
  nextRole: Exclude<UserRole, 'visiteur'>
): Promise<{ ok: boolean; error?: string }> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) {
    return { ok: false, error: 'Authentification administrateur vérifiée requise.' };
  }

  const normalizedTargetEmail = targetUser.email.trim().toLowerCase();
  if (normalizedTargetEmail === OWNER_ADMIN_EMAIL && nextRole !== 'administrateur') {
    return {
      ok: false,
      error: 'Le compte administrateur principal ne peut pas être rétrogradé.'
    };
  }

  const cleanUid = sanitizeId(targetUser.uid);
  const userRef = doc(db, 'users', cleanUid);
  const adminRef = doc(db, 'admins', cleanUid);
  const editorRef = doc(db, 'editors', cleanUid);

  try {
    const batch = writeBatch(db);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      batch.update(userRef, {
        role: nextRole,
        updatedAt: serverTimestamp()
      });
    }

    if (nextRole === 'administrateur') {
      batch.set(adminRef, {
        uid: cleanUid,
        email: clampString(normalizedTargetEmail, 200),
        grantedAt: serverTimestamp()
      });
      batch.delete(editorRef);
    } else if (nextRole === 'redacteur') {
      batch.set(editorRef, {
        uid: cleanUid,
        email: clampString(normalizedTargetEmail, 200),
        grantedAt: serverTimestamp()
      });
      batch.delete(adminRef);
    } else {
      batch.delete(adminRef);
      batch.delete(editorRef);
    }

    await batch.commit();
    return { ok: true };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `users/${cleanUid}`);
    } catch {
      // Handled via return object
    }
    return {
      ok: false,
      error: 'Droits Firestore insuffisants pour modifier ce rôle. Vérifiez votre session administrateur.'
    };
  }
}

export async function fetchAdminWorkspaceFromFirestore(): Promise<{
  articles: Article[];
  categories: CategoryItem[];
  media: MediaItem[];
  journalists: Journalist[];
  comments: CommentItem[];
  offers: SubscriptionOffer[];
  users: UserAccount[];
  transactions: Transaction[];
  activities: TeamActivity[];
  contactMessages: ContactMessage[];
} | null> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return null;

  const [
    articles,
    categories,
    media,
    journalists,
    comments,
    offers,
    users,
    transactions,
    activities,
    contactMessages
  ] = await Promise.all([
    safeList<Article>('articles', query(collection(db, 'articles'), limit(50))),
    safeList<CategoryItem>('categories', query(collection(db, 'categories'), limit(50))),
    safeList<MediaItem>('media_items', query(collection(db, 'media_items'), limit(50))),
    safeList<Journalist>('journalists', query(collection(db, 'journalists'), limit(50))),
    safeList<CommentItem>('comments', query(collection(db, 'comments'), limit(50))),
    safeList<SubscriptionOffer>(
      'subscription_offers',
      query(collection(db, 'subscription_offers'), limit(20))
    ),
    safeList<UserAccount>('users', query(collection(db, 'users'), limit(50)), raw => ({
      id: String(raw.uid || ''),
      uid: String(raw.uid || ''),
      firstName: String(raw.firstName || 'Lecteur'),
      lastName: String(raw.lastName || ''),
      name: String(raw.name || 'Lecteur'),
      email: String(raw.email || ''),
      password: '',
      role: normalizeStaffRole(raw.role),
      subscriptionStatus: (raw.subscriptionStatus as UserAccount['subscriptionStatus']) || 'none',
      planId: raw.planId ? String(raw.planId) : undefined,
      planName: raw.planName ? String(raw.planName) : undefined,
      startDate: raw.startDate ? String(raw.startDate) : undefined,
      endDate: raw.endDate ? String(raw.endDate) : undefined,
      paymentMethod: raw.paymentMethod ? String(raw.paymentMethod) : undefined,
      phone: raw.phone ? String(raw.phone) : undefined,
      purchasedArticleIds: Array.isArray(raw.purchasedArticleIds)
        ? (raw.purchasedArticleIds as string[])
        : [],
      bookmarks: Array.isArray(raw.bookmarks) ? (raw.bookmarks as string[]) : [],
      history: Array.isArray(raw.history) ? (raw.history as string[]) : [],
      createdAt: normalizeTimestampToIso(raw.createdAt)
    })),
    safeList<Transaction>(
      'transactions',
      query(collection(db, 'transactions'), limit(50)),
      raw => ({
        id: String(raw.id || ''),
        reference: String(raw.reference || ''),
        userId: String(raw.ownerUid || ''),
        userName: String(raw.userName || ''),
        userEmail: String(raw.userEmail || ''),
        accessType: raw.accessType === 'guest' ? 'guest' : 'subscriber',
        offerId: String(raw.offerId || ''),
        offerName: String(raw.offerName || ''),
        articleId: raw.articleId ? String(raw.articleId) : undefined,
        amount: Number(raw.amount || 0),
        amountFcfa: Number(raw.amountFcfa ?? raw.amount ?? 0),
        currency: String(raw.currency || 'FCFA'),
        provider: (raw.provider as Transaction['provider']) || 'Wave',
        phone: String(raw.phone || ''),
        status: raw.status === 'succeeded' ? 'succeeded' : 'failed',
        failureReason: raw.failureReason ? String(raw.failureReason) : undefined,
        gatewayRef: raw.gatewayRef ? String(raw.gatewayRef) : undefined,
        paymentMode: normalizePaymentMode(raw.paymentMode),
        date: String(raw.date || normalizeTimestampToIso(raw.createdAt))
      })
    ),
    safeList<TeamActivity>(
      'activities',
      query(collection(db, 'activities'), limit(30)),
      raw => ({
        id: String(raw.id || ''),
        actor: String(raw.actor || 'Rédaction'),
        action: String(raw.action || ''),
        target: String(raw.target || ''),
        timestamp: String(raw.timestamp || 'Récemment'),
        type: (raw.type as TeamActivity['type']) || 'article'
      })
    ),
    safeList<ContactMessage>(
      'contact_messages',
      query(collection(db, 'contact_messages'), limit(50)),
      raw => ({
        id: String(raw.id || ''),
        ownerUid: raw.ownerUid ? String(raw.ownerUid) : undefined,
        name: String(raw.name || ''),
        contactInfo: String(raw.contactInfo || ''),
        subject: String(raw.subject || ''),
        message: String(raw.message || ''),
        status: (raw.status as ContactMessageStatus) || 'new',
        createdAt: normalizeTimestampToIso(raw.createdAt)
      })
    )
  ]);

  return {
    articles,
    categories,
    media,
    journalists,
    comments,
    offers,
    users,
    transactions,
    activities,
    contactMessages
  };
}

export async function fetchUserProfileAndTransactionsFromFirestore(): Promise<{
  user: UserAccount | null;
  transactions: Transaction[];
}> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) {
    return { user: null, transactions: [] };
  }

  const uid = sanitizeId(fbUser.uid);
  let user: UserAccount | null = null;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      const raw = snap.data() as Record<string, unknown>;
      user = {
        id: uid,
        uid,
        firstName: String(raw.firstName || 'Lecteur'),
        lastName: String(raw.lastName || ''),
        name: String(raw.name || fbUser.displayName || 'Lecteur'),
        email: String(raw.email || fbUser.email || ''),
        password: '',
        role: normalizeStaffRole(raw.role),
        subscriptionStatus: (raw.subscriptionStatus as UserAccount['subscriptionStatus']) || 'none',
        planId: raw.planId ? String(raw.planId) : undefined,
        planName: raw.planName ? String(raw.planName) : undefined,
        startDate: raw.startDate ? String(raw.startDate) : undefined,
        endDate: raw.endDate ? String(raw.endDate) : undefined,
        paymentMethod: raw.paymentMethod ? String(raw.paymentMethod) : undefined,
        phone: raw.phone ? String(raw.phone) : undefined,
        purchasedArticleIds: Array.isArray(raw.purchasedArticleIds)
          ? (raw.purchasedArticleIds as string[])
          : [],
        bookmarks: Array.isArray(raw.bookmarks) ? (raw.bookmarks as string[]) : [],
        history: Array.isArray(raw.history) ? (raw.history as string[]) : [],
        createdAt: normalizeTimestampToIso(raw.createdAt)
      };
    }
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    } catch {
      // Fall back gracefully
    }
  }

  const transactions = await safeList<Transaction>(
    'transactions',
    query(collection(db, 'transactions'), where('ownerUid', '==', uid), limit(50)),
    raw => ({
      id: String(raw.id || ''),
      reference: String(raw.reference || ''),
      userId: uid,
      userName: String(raw.userName || ''),
      userEmail: String(raw.userEmail || fbUser.email || ''),
      accessType: raw.accessType === 'guest' ? 'guest' : 'subscriber',
      offerId: String(raw.offerId || ''),
      offerName: String(raw.offerName || ''),
      articleId: raw.articleId ? String(raw.articleId) : undefined,
      amount: Number(raw.amount || 0),
      amountFcfa: Number(raw.amountFcfa ?? raw.amount ?? 0),
      currency: String(raw.currency || 'FCFA'),
      provider: (raw.provider as Transaction['provider']) || 'Wave',
      phone: String(raw.phone || ''),
      status: raw.status === 'succeeded' ? 'succeeded' : 'failed',
      failureReason: raw.failureReason ? String(raw.failureReason) : undefined,
      gatewayRef: raw.gatewayRef ? String(raw.gatewayRef) : undefined,
      paymentMode: normalizePaymentMode(raw.paymentMode),
      date: String(raw.date || normalizeTimestampToIso(raw.createdAt))
    })
  );

  return { user, transactions };
}

export async function deleteAuthenticatedUserProfileFromFirestore(): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const uid = sanitizeId(fbUser.uid);
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
    } catch {
      // Best-effort cloud cleanup
    }
  }
}

export async function syncAuthenticatedUserProfileToFirestore(user: UserAccount): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const uid = sanitizeId(fbUser.uid);
  const userRef = doc(db, 'users', uid);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid,
        firstName: clampString(user.firstName || 'Lecteur', 80) || 'Lecteur',
        lastName: clampString(user.lastName || 'Le Temps', 80) || 'Le Temps',
        name: clampString(user.name || fbUser.displayName || 'Lecteur Le Temps', 160),
        email: clampString(fbUser.email || user.email, 200),
        role: 'lecteur',
        subscriptionStatus: 'none',
        purchasedArticleIds: (user.purchasedArticleIds ?? []).slice(0, 200),
        bookmarks: (user.bookmarks ?? []).slice(0, 100),
        history: (user.history ?? []).slice(0, 50),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else {
      await updateDoc(userRef, {
        bookmarks: (user.bookmarks ?? []).slice(0, 100),
        history: (user.history ?? []).slice(0, 50),
        ...(user.phone ? { phone: clampString(user.phone, 40) } : {}),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}

export async function recordAuthenticatedPaymentInFirestore(
  tx: Transaction,
  updatedUser: UserAccount
): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const uid = sanitizeId(fbUser.uid);
  const txId = sanitizeId(tx.id);
  const txRef = doc(db, 'transactions', txId);
  const userRef = doc(db, 'users', uid);

  try {
    const batch = writeBatch(db);

    const txPayload: Record<string, unknown> = {
      id: txId,
      ownerUid: uid,
      reference: clampString(tx.reference, 64),
      userName: clampString(tx.userName, 160),
      userEmail: clampString(tx.userEmail || fbUser.email || '', 200),
      accessType: tx.accessType === 'guest' ? 'guest' : 'subscriber',
      offerId: clampString(tx.offerId, 128),
      offerName: clampString(tx.offerName, 240),
      amount: Number(tx.amount) || 0,
      amountFcfa: Math.round(Number(tx.amountFcfa ?? tx.amount) || 0),
      currency: tx.currency === 'EUR' ? 'EUR' : 'FCFA',
      provider: tx.provider,
      phone: clampString(tx.phone || '0000', 40),
      status: tx.status === 'succeeded' ? 'succeeded' : 'failed',
      date: clampString(tx.date, 64),
      createdAt: serverTimestamp()
    };

    if (tx.articleId) {
      txPayload.articleId = clampString(tx.articleId, 128);
    }
    if (tx.failureReason) {
      txPayload.failureReason = clampString(tx.failureReason, 240);
    }
    if (tx.gatewayRef) {
      txPayload.gatewayRef = clampString(tx.gatewayRef, 200);
    }
    if (tx.paymentMode) {
      txPayload.paymentMode = tx.paymentMode;
    }

    batch.set(txRef, txPayload);

    if (tx.status === 'succeeded') {
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const updatePayload: Record<string, unknown> = {
          subscriptionStatus: updatedUser.subscriptionStatus,
          purchasedArticleIds: (updatedUser.purchasedArticleIds ?? []).slice(0, 200),
          lastTransactionId: txId,
          updatedAt: serverTimestamp()
        };
        if (updatedUser.planId) updatePayload.planId = clampString(updatedUser.planId, 64);
        if (updatedUser.planName) updatePayload.planName = clampString(updatedUser.planName, 120);
        if (updatedUser.startDate) updatePayload.startDate = clampString(updatedUser.startDate, 64);
        if (updatedUser.endDate) updatePayload.endDate = clampString(updatedUser.endDate, 64);
        if (updatedUser.paymentMethod) {
          updatePayload.paymentMethod = clampString(String(updatedUser.paymentMethod), 60);
        }
        if (updatedUser.phone) updatePayload.phone = clampString(updatedUser.phone, 40);

        batch.update(userRef, updatePayload);
      }
    }

    await batch.commit();
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `transactions/${txId}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}

export async function syncAdminArticleToFirestore(article: Article): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const artId = sanitizeId(article.id);
  try {
    await setDoc(doc(db, 'articles', artId), buildArticlePayload(article));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `articles/${artId}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}

export async function deleteAdminArticleInFirestore(articleId: string): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const artId = sanitizeId(articleId);
  try {
    await deleteDoc(doc(db, 'articles', artId));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, `articles/${artId}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}

export async function syncAdminCategoryToFirestore(category: CategoryItem): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const id = sanitizeId(category.id);
  try {
    await setDoc(doc(db, 'categories', id), buildCategoryPayload(category));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `categories/${id}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}

export async function deleteAdminCategoryInFirestore(categoryId: string): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const id = sanitizeId(categoryId);
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}

export async function syncAdminMediaToFirestore(media: MediaItem): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const id = sanitizeId(media.id);
  try {
    await setDoc(doc(db, 'media_items', id), buildMediaPayload(media));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `media_items/${id}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}

export async function deleteAdminMediaInFirestore(mediaId: string): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const id = sanitizeId(mediaId);
  try {
    await deleteDoc(doc(db, 'media_items', id));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, `media_items/${id}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}

export async function syncAdminJournalistToFirestore(journalist: Journalist): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const id = sanitizeId(journalist.id);
  try {
    await setDoc(doc(db, 'journalists', id), buildJournalistPayload(journalist));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `journalists/${id}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}

export async function deleteAdminJournalistInFirestore(journalistId: string): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const id = sanitizeId(journalistId);
  try {
    await deleteDoc(doc(db, 'journalists', id));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, `journalists/${id}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}

export async function syncAdminOfferToFirestore(offer: SubscriptionOffer): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const offerId = sanitizeId(offer.id);
  try {
    await setDoc(doc(db, 'subscription_offers', offerId), buildOfferPayload(offer));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `subscription_offers/${offerId}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}

export async function submitCommentToFirestore(comment: CommentItem): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const id = sanitizeId(comment.id);
  try {
    await setDoc(doc(db, 'comments', id), {
      id,
      ownerUid: sanitizeId(fbUser.uid),
      articleId: sanitizeId(comment.articleId),
      articleTitle: clampString(comment.articleTitle || 'Article', 300) || 'Article',
      author: clampString(comment.author || fbUser.displayName || 'Lecteur', 120) || 'Lecteur',
      date: clampString(comment.date || 'À l’instant', 64),
      text: clampString(comment.text, 2000),
      likes: 0,
      status: 'pending',
      createdAt: serverTimestamp()
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.CREATE, `comments/${id}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}

export async function syncAdminCommentToFirestore(comment: CommentItem): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const id = sanitizeId(comment.id);
  const ref = doc(db, 'comments', id);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        status: comment.status,
        likes: Math.max(0, Math.round(Number(comment.likes) || 0))
      });
    } else {
      await setDoc(ref, {
        id,
        ownerUid: sanitizeId(fbUser.uid),
        articleId: sanitizeId(comment.articleId),
        articleTitle: clampString(comment.articleTitle || 'Article', 300) || 'Article',
        author: clampString(comment.author || 'Lecteur', 120) || 'Lecteur',
        date: clampString(comment.date || 'Récemment', 64),
        text: clampString(comment.text, 2000),
        likes: Math.max(0, Math.round(Number(comment.likes) || 0)),
        status: comment.status,
        createdAt: serverTimestamp()
      });
    }
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `comments/${id}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}

export async function deleteCommentInFirestore(commentId: string): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const id = sanitizeId(commentId);
  try {
    await deleteDoc(doc(db, 'comments', id));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, `comments/${id}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}

export async function recordAdminActivityInFirestore(activity: TeamActivity): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const id = sanitizeId(activity.id);
  try {
    await setDoc(doc(db, 'activities', id), {
      id,
      actor: clampString(activity.actor || 'Rédaction', 120) || 'Rédaction',
      action: clampString(activity.action || 'Action éditoriale', 240) || 'Action éditoriale',
      target: clampString(activity.target || 'Le Temps', 240) || 'Le Temps',
      timestamp: clampString(activity.timestamp || 'À l’instant', 64),
      type: activity.type,
      createdAt: serverTimestamp()
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.CREATE, `activities/${id}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}

export async function submitContactMessageToFirestore(message: ContactMessage): Promise<boolean> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return false;

  const id = sanitizeId(message.id);
  try {
    await setDoc(doc(db, 'contact_messages', id), {
      id,
      ownerUid: sanitizeId(fbUser.uid),
      name: clampString(message.name, 160),
      contactInfo: clampString(message.contactInfo, 200),
      subject: clampString(message.subject, 160),
      message: clampString(message.message, 4000),
      status: 'new',
      createdAt: serverTimestamp()
    });
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.CREATE, `contact_messages/${id}`);
    } catch {
      // Handled via boolean return
    }
    return false;
  }
}

export async function updateAdminContactMessageStatusInFirestore(
  messageId: string,
  status: ContactMessageStatus
): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const id = sanitizeId(messageId);
  try {
    await updateDoc(doc(db, 'contact_messages', id), { status });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.UPDATE, `contact_messages/${id}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}

export async function deleteAdminContactMessageInFirestore(messageId: string): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const id = sanitizeId(messageId);
  try {
    await deleteDoc(doc(db, 'contact_messages', id));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, `contact_messages/${id}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}

export async function syncAdminEditionToFirestore(edition: Edition): Promise<boolean> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return false;

  const id = sanitizeId(edition.id);
  try {
    await setDoc(doc(db, 'editions', id), buildEditionPayload(edition));
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `editions/${id}`);
    } catch {
      // Non-blocking cloud mirror
    }
    return false;
  }
}

export async function deleteAdminEditionInFirestore(editionId: string): Promise<boolean> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return false;

  const id = sanitizeId(editionId);
  try {
    await deleteDoc(doc(db, 'editions', id));
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, `editions/${id}`);
    } catch {
      // Non-blocking cloud mirror
    }
    return false;
  }
}

export async function syncAdminEmissionVideoToFirestore(
  video: EmissionVideoItem
): Promise<boolean> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return false;

  const id = sanitizeId(video.id);
  try {
    await setDoc(doc(db, 'emission_videos', id), buildEmissionVideoPayload(video));
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `emission_videos/${id}`);
    } catch {
      // Non-blocking cloud mirror
    }
    return false;
  }
}

export async function deleteAdminEmissionVideoInFirestore(videoId: string): Promise<boolean> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return false;

  const id = sanitizeId(videoId);
  try {
    await deleteDoc(doc(db, 'emission_videos', id));
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, `emission_videos/${id}`);
    } catch {
      // Non-blocking cloud mirror
    }
    return false;
  }
}

export interface CloudCatalogSeedSummary {
  ok: boolean;
  syncedArticles: number;
  syncedCategories: number;
  syncedOffers: number;
  syncedMedia: number;
  syncedJournalists: number;
  syncedEditions?: number;
  syncedVideos?: number;
  error?: string;
}

/**
 * Explicit admin-triggered synchronization of the current catalog into Firestore.
 * Never called automatically on mount to preserve Firestore write quota.
 */
export async function seedCatalogToFirestore(payload: {
  articles: Article[];
  categories: CategoryItem[];
  offers: SubscriptionOffer[];
  media: MediaItem[];
  journalists: Journalist[];
  editions?: Edition[];
  emissionVideos?: EmissionVideoItem[];
}): Promise<CloudCatalogSeedSummary> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) {
    return {
      ok: false,
      syncedArticles: 0,
      syncedCategories: 0,
      syncedOffers: 0,
      syncedMedia: 0,
      syncedJournalists: 0,
      error:
        'Connectez-vous avec votre compte Google administrateur vérifié pour synchroniser la base cloud.'
    };
  }

  const operations: { col: string; id: string; data: Record<string, unknown> }[] = [];

  for (const article of payload.articles) {
    const id = sanitizeId(article.id);
    operations.push({ col: 'articles', id, data: buildArticlePayload(article) });
  }
  for (const category of payload.categories) {
    const id = sanitizeId(category.id);
    operations.push({ col: 'categories', id, data: buildCategoryPayload(category) });
  }
  for (const offer of payload.offers) {
    const id = sanitizeId(offer.id);
    operations.push({ col: 'subscription_offers', id, data: buildOfferPayload(offer) });
  }
  for (const mediaItem of payload.media) {
    const id = sanitizeId(mediaItem.id);
    operations.push({ col: 'media_items', id, data: buildMediaPayload(mediaItem) });
  }
  for (const journalist of payload.journalists) {
    const id = sanitizeId(journalist.id);
    operations.push({ col: 'journalists', id, data: buildJournalistPayload(journalist) });
  }
  for (const edition of payload.editions ?? []) {
    const id = sanitizeId(edition.id);
    operations.push({ col: 'editions', id, data: buildEditionPayload(edition) });
  }
  for (const video of payload.emissionVideos ?? []) {
    const id = sanitizeId(video.id);
    operations.push({ col: 'emission_videos', id, data: buildEmissionVideoPayload(video) });
  }

  try {
    const CHUNK_SIZE = 350;
    for (let i = 0; i < operations.length; i += CHUNK_SIZE) {
      const chunk = operations.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const op of chunk) {
        batch.set(doc(db, op.col, op.id), op.data);
      }
      await batch.commit();
    }

    return {
      ok: true,
      syncedArticles: payload.articles.length,
      syncedCategories: payload.categories.length,
      syncedOffers: payload.offers.length,
      syncedMedia: payload.media.length,
      syncedJournalists: payload.journalists.length
    };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, 'batch_catalog_sync');
    } catch {
      // Logged via handleFirestoreError
    }
    return {
      ok: false,
      syncedArticles: 0,
      syncedCategories: 0,
      syncedOffers: 0,
      syncedMedia: 0,
      syncedJournalists: 0,
      error:
        'Droits Firestore insuffisants ou erreur réseau. Vérifiez que vous êtes connecté avec votre compte Google administrateur.'
    };
  }
}
