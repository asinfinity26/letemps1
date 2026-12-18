/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type { Article } from '../data/mockData';
import type {
  CategoryItem,
  CommentItem,
  SubscriptionOffer,
  Transaction,
  UserAccount
} from '../data/types';

function clampString(value: string | undefined, max: number): string {
  return String(value ?? '').trim().slice(0, max);
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || 'doc_1';
}

export async function fetchPublicCatalogFromFirestore(): Promise<{
  articles: Article[];
  categories: CategoryItem[];
  offers: SubscriptionOffer[];
  comments: CommentItem[];
}> {
  const result = {
    articles: [] as Article[],
    categories: [] as CategoryItem[],
    offers: [] as SubscriptionOffer[],
    comments: [] as CommentItem[]
  };

  const safeList = async <T,>(
    path: string,
    q: ReturnType<typeof query>
  ): Promise<T[]> => {
    try {
      const snap = await getDocs(q);
      return snap.docs.map(d => d.data() as T);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Handled gracefully with fallback
      }
      return [];
    }
  };

  const [articles, categories, offers, comments] = await Promise.all([
    safeList<Article>(
      'articles',
      query(collection(db, 'articles'), where('status', '==', 'published'), limit(50))
    ),
    safeList<CategoryItem>('categories', query(collection(db, 'categories'), limit(30))),
    safeList<SubscriptionOffer>(
      'subscription_offers',
      query(collection(db, 'subscription_offers'), where('active', '==', true), limit(10))
    ),
    safeList<CommentItem>(
      'comments',
      query(collection(db, 'comments'), where('status', '==', 'approved'), limit(50))
    )
  ]);

  result.articles = articles;
  result.categories = categories;
  result.offers = offers;
  result.comments = comments;

  return result;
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
        firstName: clampString(user.firstName || 'Lecteur', 80),
        lastName: clampString(user.lastName || 'Le Temps', 80),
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
    const payload: Record<string, unknown> = {
      id: artId,
      title: clampString(article.title, 300),
      excerpt: clampString(article.excerpt, 1000),
      category: clampString(article.category, 80),
      author: clampString(article.author, 120),
      image_url: clampString(article.image_url, 1000),
      is_premium: Boolean(article.is_premium),
      status: article.status,
      is_featured: Boolean(article.is_featured),
      published_at: clampString(article.published_at, 64),
      views: Math.max(0, Math.round(article.views || 0)),
      content: clampString(article.content, 100000),
      updatedAt: serverTimestamp()
    };
    if (article.youtube_url) {
      payload.youtube_url = clampString(article.youtube_url, 500);
    }
    await setDoc(doc(db, 'articles', artId), payload);
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `articles/${artId}`);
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
    const payload: Record<string, unknown> = {
      id: offerId,
      level: clampString(offer.level, 120),
      name: clampString(offer.name, 120),
      priceAmount: Math.max(0, Math.round(offer.priceAmount)),
      priceFormatted: clampString(offer.priceFormatted, 40),
      currency: offer.currency === 'EUR' ? 'EUR' : 'FCFA',
      durationDays: Math.max(1, Math.round(offer.durationDays)),
      period: clampString(offer.period, 80),
      description: clampString(offer.description, 500),
      popular: Boolean(offer.popular),
      active: Boolean(offer.active),
      features: (offer.features ?? []).slice(0, 20).map(f => clampString(f, 128))
    };
    if (offer.badge) {
      payload.badge = clampString(offer.badge, 60);
    }
    await setDoc(doc(db, 'subscription_offers', offerId), payload);
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `subscription_offers/${offerId}`);
    } catch {
      // Non-blocking cloud mirror
    }
  }
}
