/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import 'dotenv/config';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { desc, eq, or } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  articles,
  categories,
  comments,
  guestAccesses,
  journalists,
  mediaItems,
  subscriptionOffers,
  teamActivities,
  transactions,
  users
} from './src/db/schema.ts';
import {
  SEED_ACTIVITIES,
  SEED_ARTICLES,
  SEED_CATEGORIES,
  SEED_COMMENTS,
  SEED_JOURNALISTS,
  SEED_MEDIA,
  SEED_OFFERS,
  SEED_TRANSACTIONS,
  SEED_USERS
} from './src/data/demoSeed.ts';
import {
  SINGLE_ARTICLE_PRICE,
  fcfaToEur,
  isEuroProvider
} from './src/data/currency.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OWNER_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'armelemmanuelabbeassamoi@gmail.com').trim().toLowerCase();

let seedInFlight: Promise<void> | null = null;

function toClientArticle(row: typeof articles.$inferSelect) {
  return {
    id: row.id,
    title: row.title,
    excerpt: row.excerpt,
    category: row.category,
    author: row.author,
    image_url: row.imageUrl,
    youtube_url: row.youtubeUrl ?? undefined,
    is_premium: row.isPremium,
    status: row.status as 'published' | 'draft' | 'pending_review' | 'unpublished' | 'archived',
    is_featured: row.isFeatured,
    published_at: row.publishedAt,
    views: row.views,
    content: row.content
  };
}

function toClientUser(row: typeof users.$inferSelect) {
  return {
    id: row.id,
    uid: row.uid ?? undefined,
    firstName: row.firstName,
    lastName: row.lastName,
    name: row.name,
    email: row.email,
    password: row.password,
    role: row.role as 'lecteur' | 'administrateur',
    subscriptionStatus: row.subscriptionStatus as 'none' | 'active' | 'expired' | 'pending',
    planId: row.planId ?? undefined,
    planName: row.planName ?? undefined,
    startDate: row.startDate ?? undefined,
    endDate: row.endDate ?? undefined,
    paymentMethod: row.paymentMethod ?? undefined,
    phone: row.phone ?? undefined,
    purchasedArticleIds: row.purchasedArticleIds ?? [],
    bookmarks: row.bookmarks ?? [],
    history: row.history ?? [],
    createdAt: row.createdAt
  };
}

function toClientGuest(row: typeof guestAccesses.$inferSelect) {
  return {
    id: row.id,
    guestToken: row.guestToken,
    pseudo: row.pseudo,
    phone: row.phone,
    purchasedArticleIds: row.purchasedArticleIds ?? [],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}

async function seedDatabaseRows(forceReset = false): Promise<void> {
  if (forceReset) {
    await db.delete(teamActivities);
    await db.delete(transactions);
    await db.delete(comments);
    await db.delete(mediaItems);
    await db.delete(categories);
    await db.delete(journalists);
    await db.delete(subscriptionOffers);
    await db.delete(guestAccesses);
    await db.delete(users);
    await db.delete(articles);
  }

  const existingArticles = await db.select({ id: articles.id }).from(articles).limit(1);
  if (existingArticles.length === 0) {
    await db
      .insert(articles)
      .values(
        SEED_ARTICLES.map(a => ({
          id: a.id,
          title: a.title,
          excerpt: a.excerpt,
          category: a.category,
          author: a.author,
          imageUrl: a.image_url,
          youtubeUrl: a.youtube_url ?? null,
          isPremium: a.is_premium,
          status: a.status,
          isFeatured: a.is_featured,
          publishedAt: a.published_at,
          views: a.views,
          content: a.content
        }))
      )
      .onConflictDoNothing();
  }

  const existingUsers = await db.select({ id: users.id }).from(users).limit(1);
  if (existingUsers.length === 0 && SEED_USERS.length > 0) {
    await db
      .insert(users)
      .values(
        SEED_USERS.map(u => ({
          id: u.id,
          uid: null,
          firstName: u.firstName,
          lastName: u.lastName,
          name: u.name,
          email: u.email.toLowerCase(),
          password: u.password,
          role: u.role,
          subscriptionStatus: u.subscriptionStatus,
          planId: u.planId ?? null,
          planName: u.planName ?? null,
          startDate: u.startDate ?? null,
          endDate: u.endDate ?? null,
          paymentMethod: u.paymentMethod ?? null,
          phone: u.phone ?? null,
          purchasedArticleIds: u.purchasedArticleIds ?? [],
          bookmarks: [],
          history: [],
          createdAt: u.createdAt
        }))
      )
      .onConflictDoNothing();
  }

  const existingJournalists = await db.select({ id: journalists.id }).from(journalists).limit(1);
  if (existingJournalists.length === 0) {
    await db.insert(journalists).values(SEED_JOURNALISTS).onConflictDoNothing();
  }

  const existingCategories = await db.select({ id: categories.id }).from(categories).limit(1);
  if (existingCategories.length === 0) {
    await db.insert(categories).values(SEED_CATEGORIES).onConflictDoNothing();
  }

  const existingMedia = await db.select({ id: mediaItems.id }).from(mediaItems).limit(1);
  if (existingMedia.length === 0) {
    await db.insert(mediaItems).values(SEED_MEDIA).onConflictDoNothing();
  }

  const existingComments = await db.select({ id: comments.id }).from(comments).limit(1);
  if (existingComments.length === 0) {
    await db
      .insert(comments)
      .values(
        SEED_COMMENTS.map(c => ({
          id: c.id,
          articleId: c.articleId,
          articleTitle: c.articleTitle,
          author: c.author,
          email: c.email ?? null,
          date: c.date,
          text: c.text,
          likes: c.likes,
          status: c.status
        }))
      )
      .onConflictDoNothing();
  }

  const existingOffers = await db.select({ id: subscriptionOffers.id }).from(subscriptionOffers).limit(1);
  if (existingOffers.length === 0) {
    await db
      .insert(subscriptionOffers)
      .values(
        SEED_OFFERS.map(o => ({
          id: o.id,
          level: o.level,
          name: o.name,
          priceAmount: o.priceAmount,
          priceFormatted: o.priceFormatted,
          currency: o.currency,
          durationDays: o.durationDays,
          period: o.period,
          description: o.description,
          badge: o.badge ?? null,
          popular: Boolean(o.popular),
          active: o.active,
          features: o.features
        }))
      )
      .onConflictDoNothing();
  }

  const existingTxs = await db.select({ id: transactions.id }).from(transactions).limit(1);
  if (existingTxs.length === 0 && SEED_TRANSACTIONS.length > 0) {
    await db
      .insert(transactions)
      .values(
        SEED_TRANSACTIONS.map(t => ({
          id: t.id,
          reference: t.reference,
          userId: t.userId,
          userName: t.userName,
          userEmail: t.userEmail,
          accessType: t.accessType || 'subscriber',
          offerId: t.offerId,
          offerName: t.offerName,
          articleId: t.articleId ?? null,
          amount: t.amount,
          amountFcfa: t.amountFcfa ?? Math.round(t.amount),
          currency: t.currency,
          provider: t.provider,
          phone: t.phone,
          status: t.status,
          failureReason: t.failureReason ?? null,
          date: t.date
        }))
      )
      .onConflictDoNothing();
  }

  const existingActivities = await db.select({ id: teamActivities.id }).from(teamActivities).limit(1);
  if (existingActivities.length === 0 && SEED_ACTIVITIES.length > 0) {
    await db.insert(teamActivities).values(SEED_ACTIVITIES).onConflictDoNothing();
  }
}

async function ensureSeeded(): Promise<void> {
  if (!seedInFlight) {
    seedInFlight = seedDatabaseRows(false).finally(() => {
      seedInFlight = null;
    });
  }
  await seedInFlight;
}

async function pushDbActivity(actor: string, action: string, target: string, type: string) {
  const entry = {
    id: 'actv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    actor,
    action,
    target,
    timestamp: 'À l’instant',
    type
  };
  await db.insert(teamActivities).values(entry);
  return entry;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  // ------------------------------------------------------------------
  // Bootstrap
  // ------------------------------------------------------------------
  app.get('/api/bootstrap', async (req, res) => {
    try {
      await ensureSeeded();
      const guestToken = typeof req.query.guestToken === 'string' ? req.query.guestToken.trim() : '';

      const [
        articleRows,
        userRows,
        journalistRows,
        categoryRows,
        mediaRows,
        commentRows,
        offerRows,
        txRows,
        activityRows,
        guestRows
      ] = await Promise.all([
        db.select().from(articles).orderBy(desc(articles.publishedAt)),
        db.select().from(users),
        db.select().from(journalists),
        db.select().from(categories),
        db.select().from(mediaItems),
        db.select().from(comments),
        db.select().from(subscriptionOffers),
        db.select().from(transactions).orderBy(desc(transactions.date)),
        db.select().from(teamActivities).orderBy(desc(teamActivities.createdAt)).limit(30),
        guestToken
          ? db.select().from(guestAccesses).where(eq(guestAccesses.guestToken, guestToken)).limit(1)
          : Promise.resolve([])
      ]);

      const offerOrder = ['hebdo', 'mensuel', 'trimestriel'];
      const sortedOffers = [...offerRows].sort((a, b) => {
        const ia = offerOrder.indexOf(a.id);
        const ib = offerOrder.indexOf(b.id);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      });

      res.json({
        articles: articleRows.map(toClientArticle),
        users: userRows.map(toClientUser),
        journalists: journalistRows,
        categories: categoryRows,
        media: mediaRows,
        comments: commentRows.map(c => ({ ...c, email: c.email ?? undefined })),
        offers: sortedOffers.map(o => ({
          ...o,
          badge: o.badge ?? undefined,
          features: o.features ?? []
        })),
        transactions: txRows.map(t => ({
          ...t,
          accessType: (t.accessType as 'guest' | 'subscriber') || 'subscriber',
          articleId: t.articleId ?? undefined,
          failureReason: t.failureReason ?? undefined
        })),
        activities: activityRows,
        guestAccess: guestRows[0] ? toClientGuest(guestRows[0]) : null
      });
    } catch (error) {
      console.error('Bootstrap failed:', error);
      res.status(500).json({ error: 'Erreur lors du chargement de la base de données.' });
    }
  });

  // ------------------------------------------------------------------
  // Authentication & Accounts
  // ------------------------------------------------------------------
  app.post('/api/auth/login', async (req, res) => {
    try {
      await ensureSeeded();
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');

      const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
      const found = rows[0];
      if (!found || found.password !== password) {
        res.status(401).json({
          ok: false,
          error: 'Identifiants incorrects. Vérifiez votre e-mail et votre mot de passe.'
        });
        return;
      }
      res.json({ ok: true, user: toClientUser(found) });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ ok: false, error: 'Erreur serveur lors de la connexion.' });
    }
  });

  app.post('/api/auth/google', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const uid = req.user!.uid;
      const email = (req.user!.email || '').trim().toLowerCase();
      if (!email) {
        res.status(400).json({ ok: false, error: 'Compte Google sans adresse e-mail.' });
        return;
      }

      const displayName = String(req.user!.name || email.split('@')[0] || 'Lecteur Le Temps').trim();
      const parts = displayName.split(/\s+/);
      const firstName = parts[0] || 'Lecteur';
      const lastName = parts.slice(1).join(' ') || 'Le Temps';

      const existing = await db
        .select()
        .from(users)
        .where(or(eq(users.uid, uid), eq(users.email, email)))
        .limit(1);

      const isOwnerAdmin = email === OWNER_ADMIN_EMAIL;

      if (existing[0]) {
        const updated = await db
          .update(users)
          .set({
            uid,
            email,
            ...(isOwnerAdmin
              ? {
                  role: 'administrateur',
                  subscriptionStatus: 'active',
                  planId: existing[0].planId ?? 'trimestriel',
                  planName: existing[0].planName ?? 'Accès Rédaction & Admin'
                }
              : {})
          })
          .where(eq(users.id, existing[0].id))
          .returning();
        res.json({ ok: true, user: toClientUser(updated[0]) });
        return;
      }

      const now = new Date().toISOString();
      const newUser = {
        id: 'usr_' + Date.now(),
        uid,
        firstName,
        lastName,
        name: displayName,
        email,
        password: crypto.randomUUID(),
        role: isOwnerAdmin ? 'administrateur' : 'lecteur',
        subscriptionStatus: isOwnerAdmin ? 'active' : 'none',
        planId: isOwnerAdmin ? 'trimestriel' : null,
        planName: isOwnerAdmin ? 'Accès Rédaction & Admin' : null,
        purchasedArticleIds: [] as string[],
        bookmarks: [] as string[],
        history: [] as string[],
        createdAt: now
      };
      const inserted = await db.insert(users).values(newUser).returning();
      const activity = await pushDbActivity(displayName, 's’est connecté avec Google', email, 'subscriber');
      res.json({ ok: true, user: toClientUser(inserted[0]), activity });
    } catch (error) {
      console.error('Google auth sync error:', error);
      res.status(500).json({ ok: false, error: 'Erreur lors de la synchronisation du compte Google.' });
    }
  });

  app.post('/api/auth/register', async (req, res) => {
    try {
      await ensureSeeded();
      const firstName = String(req.body?.firstName || '').trim();
      const lastName = String(req.body?.lastName || '').trim();
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');

      if (!firstName || !lastName || !email || !password) {
        res.status(400).json({ ok: false, error: 'Veuillez renseigner tous les champs obligatoires.' });
        return;
      }

      const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
      if (existing.length > 0) {
        res.status(409).json({ ok: false, error: 'Cette adresse e-mail est déjà associée à un compte.' });
        return;
      }

      const isOwnerAdmin = email === OWNER_ADMIN_EMAIL;
      const newUser = {
        id: 'usr_' + Date.now(),
        uid: null,
        firstName,
        lastName,
        name: `${firstName} ${lastName}`,
        email,
        password,
        role: isOwnerAdmin ? 'administrateur' : 'lecteur',
        subscriptionStatus: isOwnerAdmin ? 'active' : 'none',
        planId: isOwnerAdmin ? 'trimestriel' : null,
        planName: isOwnerAdmin ? 'Accès Rédaction & Admin' : null,
        purchasedArticleIds: [] as string[],
        bookmarks: [] as string[],
        history: [] as string[],
        createdAt: new Date().toISOString()
      };

      const inserted = await db.insert(users).values(newUser).returning();
      const activity = await pushDbActivity(newUser.name, 's’est inscrit comme nouveau lecteur', email, 'subscriber');
      res.json({ ok: true, user: toClientUser(inserted[0]), activity });
    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({ ok: false, error: 'Erreur serveur lors de la création du compte.' });
    }
  });

  app.delete('/api/auth/account/:userId', async (req, res) => {
    try {
      const userId = req.params.userId;
      const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      const target = rows[0];
      if (!target) {
        res.status(404).json({ ok: false, error: 'Compte introuvable.' });
        return;
      }

      const hadActiveSub = target.subscriptionStatus === 'active';
      await db
        .delete(transactions)
        .where(or(eq(transactions.userId, target.id), eq(transactions.userEmail, target.email)));
      await db.delete(users).where(eq(users.id, target.id));

      const activity = await pushDbActivity(
        target.name,
        hadActiveSub ? 'a résilié son abonnement et supprimé son compte' : 'a supprimé son compte',
        target.email,
        'subscriber'
      );
      res.json({ ok: true, hadActiveSub, activity });
    } catch (error) {
      console.error('Delete account error:', error);
      res.status(500).json({ ok: false, error: 'Impossible de supprimer le compte.' });
    }
  });

  app.patch('/api/users/:id/preferences', async (req, res) => {
    try {
      const id = req.params.id;
      const patch: Partial<typeof users.$inferInsert> = {};
      if (Array.isArray(req.body?.bookmarks)) patch.bookmarks = req.body.bookmarks;
      if (Array.isArray(req.body?.history)) patch.history = req.body.history;
      if (Object.keys(patch).length > 0) {
        await db.update(users).set(patch).where(eq(users.id, id));
      }
      res.json({ ok: true });
    } catch (error) {
      console.error('Update preferences error:', error);
      res.status(500).json({ error: 'Erreur lors de la mise à jour.' });
    }
  });

  // ------------------------------------------------------------------
  // Guest Access (Accès Invité : Pseudo + Téléphone, sans compte)
  // ------------------------------------------------------------------
  app.post('/api/guest/activate', async (req, res) => {
    try {
      await ensureSeeded();
      const pseudo = String(req.body?.pseudo || '').trim();
      const phone = String(req.body?.phone || '').trim();
      const guestToken = String(req.body?.guestToken || '').trim() || `gst_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      if (!pseudo || !phone) {
        res.status(400).json({ ok: false, error: 'Veuillez renseigner votre pseudo et votre numéro de téléphone.' });
        return;
      }

      const now = new Date().toISOString();
      const existingByToken = await db
        .select()
        .from(guestAccesses)
        .where(eq(guestAccesses.guestToken, guestToken))
        .limit(1);
      const existingByPhone = await db
        .select()
        .from(guestAccesses)
        .where(eq(guestAccesses.phone, phone))
        .limit(1);

      const mergedPurchases = Array.from(
        new Set([
          ...(existingByToken[0]?.purchasedArticleIds ?? []),
          ...(existingByPhone[0]?.purchasedArticleIds ?? [])
        ])
      );

      if (existingByToken[0]) {
        const updated = await db
          .update(guestAccesses)
          .set({ pseudo, phone, purchasedArticleIds: mergedPurchases, updatedAt: now })
          .where(eq(guestAccesses.id, existingByToken[0].id))
          .returning();
        res.json({ ok: true, guestAccess: toClientGuest(updated[0]) });
        return;
      }

      const row = {
        id: 'guest_' + Date.now(),
        guestToken,
        pseudo,
        phone,
        purchasedArticleIds: mergedPurchases,
        createdAt: now,
        updatedAt: now
      };
      const inserted = await db.insert(guestAccesses).values(row).returning();
      res.json({ ok: true, guestAccess: toClientGuest(inserted[0]) });
    } catch (error) {
      console.error('Guest activate error:', error);
      res.status(500).json({ ok: false, error: 'Impossible d’activer la session invité.' });
    }
  });

  // ------------------------------------------------------------------
  // Virtual Payments (Frontend Presentation -> Real PostgreSQL Storage)
  // ------------------------------------------------------------------
  app.post('/api/payments/simulate', async (req, res) => {
    try {
      await ensureSeeded();
      const mode = req.body?.mode === 'single' ? 'single' : 'subscription';
      const provider = String(req.body?.provider || 'Wave');
      const payerName = String(req.body?.payerName || '').trim();
      const payerPhone = String(req.body?.payerPhone || '').trim();
      const payerEmail = req.body?.payerEmail ? String(req.body.payerEmail).trim().toLowerCase() : '';
      const simulateOutcome = req.body?.simulateOutcome === 'failure' ? 'failure' : 'success';
      const userId = req.body?.userId ? String(req.body.userId) : '';
      const guestToken = req.body?.guestToken ? String(req.body.guestToken) : '';
      const articleId = req.body?.articleId ? String(req.body.articleId) : '';
      const articleTitle = req.body?.articleTitle ? String(req.body.articleTitle) : 'Article Le Temps';
      const offerId = req.body?.offerId ? String(req.body.offerId) : 'mensuel';

      if (!payerName || !payerPhone) {
        res.status(400).json({
          ok: false,
          error: 'Veuillez renseigner votre pseudo/nom et votre numéro de téléphone.'
        });
        return;
      }

      const now = new Date();
      const nowIso = now.toISOString();
      const ref = 'LT-' + Math.floor(100000 + Math.random() * 900000);
      const useEuro = isEuroProvider(provider);

      // Compute price in FCFA and native transaction currency (EUR for PayPal/Apple Pay/Card, FCFA for Mobile Money)
      let baseFcfa = SINGLE_ARTICLE_PRICE;
      let resolvedOfferId = `article:${articleId}`;
      let resolvedOfferName = `Achat à l’unité — ${articleTitle}`;
      let durationDays = 0;

      if (mode === 'subscription') {
        const offerRows = await db.select().from(subscriptionOffers).where(eq(subscriptionOffers.id, offerId)).limit(1);
        const offer = offerRows[0] || SEED_OFFERS[1];
        baseFcfa = offer.priceAmount;
        resolvedOfferId = offer.id;
        resolvedOfferName = offer.name;
        durationDays = offer.durationDays;
      }

      const txAmount = useEuro ? fcfaToEur(baseFcfa) : baseFcfa;
      const txCurrency = useEuro ? 'EUR' : 'FCFA';

      // Case A: Single-article purchase WITHOUT account creation (Accès Invité)
      if (mode === 'single' && !userId) {
        const effectiveGuestToken = guestToken || `gst_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const existingGuests = await db
          .select()
          .from(guestAccesses)
          .where(eq(guestAccesses.guestToken, effectiveGuestToken))
          .limit(1);

        let guestRow = existingGuests[0];
        if (!guestRow) {
          const byPhone = await db
            .select()
            .from(guestAccesses)
            .where(eq(guestAccesses.phone, payerPhone))
            .limit(1);
          const inserted = await db
            .insert(guestAccesses)
            .values({
              id: 'guest_' + Date.now(),
              guestToken: effectiveGuestToken,
              pseudo: payerName,
              phone: payerPhone,
              purchasedArticleIds: byPhone[0]?.purchasedArticleIds ?? [],
              createdAt: nowIso,
              updatedAt: nowIso
            })
            .returning();
          guestRow = inserted[0];
        } else {
          const updatedGuest = await db
            .update(guestAccesses)
            .set({ pseudo: payerName, phone: payerPhone, updatedAt: nowIso })
            .where(eq(guestAccesses.id, guestRow.id))
            .returning();
          guestRow = updatedGuest[0];
        }

        const txRecord = {
          id: 'tx_' + Date.now(),
          reference: ref,
          userId: guestRow.id,
          userName: payerName,
          userEmail: payerEmail || 'Accès Invité (sans compte)',
          accessType: 'guest',
          offerId: resolvedOfferId,
          offerName: resolvedOfferName,
          articleId: articleId || null,
          amount: txAmount,
          amountFcfa: baseFcfa,
          currency: txCurrency,
          provider,
          phone: payerPhone,
          status: simulateOutcome === 'success' ? 'succeeded' : 'failed',
          failureReason: simulateOutcome === 'failure' ? 'Paiement refusé — Simulation' : null,
          date: nowIso
        };

        await db.insert(transactions).values(txRecord);

        if (simulateOutcome === 'failure') {
          const activity = await pushDbActivity(
            payerName,
            `échec d’achat invité via ${provider}`,
            articleTitle,
            'payment'
          );
          res.json({
            ok: false,
            error: txRecord.failureReason,
            transaction: { ...txRecord, articleId: txRecord.articleId ?? undefined, failureReason: txRecord.failureReason ?? undefined },
            guestAccess: toClientGuest(guestRow),
            activity
          });
          return;
        }

        const nextPurchased = guestRow.purchasedArticleIds.includes(articleId)
          ? guestRow.purchasedArticleIds
          : [...guestRow.purchasedArticleIds, articleId];

        const updatedGuestRows = await db
          .update(guestAccesses)
          .set({ purchasedArticleIds: nextPurchased, updatedAt: nowIso })
          .where(eq(guestAccesses.id, guestRow.id))
          .returning();

        const activity = await pushDbActivity(
          payerName,
          `a débloqué l’article en accès invité (${provider})`,
          articleTitle,
          'payment'
        );

        res.json({
          ok: true,
          transaction: { ...txRecord, articleId: txRecord.articleId ?? undefined, failureReason: undefined },
          guestAccess: toClientGuest(updatedGuestRows[0]),
          activity
        });
        return;
      }

      // Case B: Authenticated user (or direct subscription checkout on AbonnementView)
      let targetUser: typeof users.$inferSelect | undefined;
      if (userId) {
        const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
        targetUser = rows[0];
      }

      if (!targetUser) {
        const cleanEmail = payerEmail || `lecteur.${Date.now()}@letemps.ci`;
        const byEmail = await db.select().from(users).where(eq(users.email, cleanEmail)).limit(1);
        if (byEmail[0]) {
          targetUser = byEmail[0];
        } else {
          const parts = payerName.split(/\s+/);
          const inserted = await db
            .insert(users)
            .values({
              id: 'usr_' + Date.now(),
              uid: null,
              firstName: parts[0] || 'Lecteur',
              lastName: parts.slice(1).join(' ') || 'Le Temps',
              name: payerName,
              email: cleanEmail,
              password: crypto.randomUUID(),
              role: 'lecteur',
              subscriptionStatus: 'none',
              phone: payerPhone,
              purchasedArticleIds: [],
              bookmarks: [],
              history: [],
              createdAt: nowIso
            })
            .returning();
          targetUser = inserted[0];
        }
      }

      const txRecord = {
        id: 'tx_' + Date.now(),
        reference: ref,
        userId: targetUser.id,
        userName: payerName || targetUser.name,
        userEmail: targetUser.email,
        accessType: 'subscriber',
        offerId: resolvedOfferId,
        offerName: resolvedOfferName,
        articleId: mode === 'single' ? articleId || null : null,
        amount: txAmount,
        amountFcfa: baseFcfa,
        currency: txCurrency,
        provider,
        phone: payerPhone,
        status: simulateOutcome === 'success' ? 'succeeded' : 'failed',
        failureReason: simulateOutcome === 'failure' ? 'Solde insuffisant / refus — Simulation' : null,
        date: nowIso
      };

      await db.insert(transactions).values(txRecord);

      if (simulateOutcome === 'failure') {
        const activity = await pushDbActivity(
          payerName,
          `échec de paiement ${provider}`,
          resolvedOfferName,
          'payment'
        );
        res.json({
          ok: false,
          error: txRecord.failureReason,
          transaction: { ...txRecord, articleId: txRecord.articleId ?? undefined, failureReason: txRecord.failureReason ?? undefined },
          user: toClientUser(targetUser),
          activity
        });
        return;
      }

      let updatedUserRows;
      if (mode === 'single') {
        const existingIds = targetUser.purchasedArticleIds ?? [];
        const nextIds = existingIds.includes(articleId) ? existingIds : [...existingIds, articleId];
        updatedUserRows = await db
          .update(users)
          .set({
            phone: payerPhone || targetUser.phone,
            purchasedArticleIds: nextIds
          })
          .where(eq(users.id, targetUser.id))
          .returning();
      } else {
        const endIso = new Date(now.getTime() + durationDays * 86400000).toISOString();
        updatedUserRows = await db
          .update(users)
          .set({
            subscriptionStatus: 'active',
            planId: resolvedOfferId,
            planName: resolvedOfferName,
            startDate: nowIso,
            endDate: endIso,
            paymentMethod: provider,
            phone: payerPhone || targetUser.phone
          })
          .where(eq(users.id, targetUser.id))
          .returning();
      }

      const activity = await pushDbActivity(
        payerName,
        mode === 'single' ? `a acheté l’article via ${provider}` : `a souscrit à ${resolvedOfferName} via ${provider}`,
        mode === 'single' ? articleTitle : `${txAmount} ${txCurrency}`,
        'payment'
      );

      res.json({
        ok: true,
        transaction: { ...txRecord, articleId: txRecord.articleId ?? undefined, failureReason: undefined },
        user: toClientUser(updatedUserRows[0]),
        activity
      });
    } catch (error) {
      console.error('Simulated payment error:', error);
      res.status(500).json({ ok: false, error: 'Erreur lors de l’enregistrement du paiement.' });
    }
  });

  // ------------------------------------------------------------------
  // Articles CRUD & Views
  // ------------------------------------------------------------------
  app.post('/api/articles', async (req, res) => {
    try {
      const a = req.body;
      const row = {
        id: 'art_' + Date.now(),
        title: String(a.title),
        excerpt: String(a.excerpt),
        category: String(a.category),
        author: String(a.author),
        imageUrl: String(a.image_url || ''),
        youtubeUrl: a.youtube_url ? String(a.youtube_url) : null,
        isPremium: Boolean(a.is_premium),
        status: String(a.status || 'published'),
        isFeatured: Boolean(a.is_featured),
        publishedAt: new Date().toISOString(),
        views: a.status === 'published' ? 1 : 0,
        content: String(a.content || '')
      };
      const inserted = await db.insert(articles).values(row).returning();
      const activity = await pushDbActivity(
        String(req.body.actor || 'Rédaction'),
        row.status === 'published' ? 'a publié un nouvel article' : row.status === 'pending_review' ? 'a soumis un article en relecture' : 'a créé un brouillon',
        row.title,
        'article'
      );
      res.json({ article: toClientArticle(inserted[0]), activity });
    } catch (error) {
      console.error('Create article error:', error);
      res.status(500).json({ error: 'Impossible de créer l’article.' });
    }
  });

  app.patch('/api/articles/:id', async (req, res) => {
    try {
      const id = req.params.id;
      const patch: Partial<typeof articles.$inferInsert> = {};
      if (req.body.title !== undefined) patch.title = String(req.body.title);
      if (req.body.excerpt !== undefined) patch.excerpt = String(req.body.excerpt);
      if (req.body.category !== undefined) patch.category = String(req.body.category);
      if (req.body.author !== undefined) patch.author = String(req.body.author);
      if (req.body.image_url !== undefined) patch.imageUrl = String(req.body.image_url);
      if (req.body.youtube_url !== undefined) patch.youtubeUrl = req.body.youtube_url ? String(req.body.youtube_url) : null;
      if (req.body.is_premium !== undefined) patch.isPremium = Boolean(req.body.is_premium);
      if (req.body.status !== undefined) patch.status = String(req.body.status);
      if (req.body.is_featured !== undefined) patch.isFeatured = Boolean(req.body.is_featured);
      if (req.body.published_at !== undefined) patch.publishedAt = String(req.body.published_at);
      if (req.body.content !== undefined) patch.content = String(req.body.content);

      const updated = await db.update(articles).set(patch).where(eq(articles.id, id)).returning();
      res.json({ article: updated[0] ? toClientArticle(updated[0]) : null });
    } catch (error) {
      console.error('Update article error:', error);
      res.status(500).json({ error: 'Impossible de modifier l’article.' });
    }
  });

  app.delete('/api/articles/:id', async (req, res) => {
    try {
      await db.delete(articles).where(eq(articles.id, req.params.id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete article error:', error);
      res.status(500).json({ error: 'Impossible de supprimer l’article.' });
    }
  });

  app.post('/api/articles/:id/view', async (req, res) => {
    try {
      const id = req.params.id;
      const rows = await db.select().from(articles).where(eq(articles.id, id)).limit(1);
      if (rows[0]) {
        await db.update(articles).set({ views: rows[0].views + 1 }).where(eq(articles.id, id));
      }
      res.json({ ok: true });
    } catch (error) {
      console.error('Record view error:', error);
      res.status(500).json({ error: 'Erreur comptage vue.' });
    }
  });

  // ------------------------------------------------------------------
  // Journalists, Categories, Media, Comments, Subscribers, Offers
  // ------------------------------------------------------------------
  app.post('/api/journalists', async (req, res) => {
    try {
      const j = {
        id: 'j_' + Date.now(),
        name: String(req.body.name),
        role: String(req.body.role),
        email: String(req.body.email),
        bio: String(req.body.bio || ''),
        avatar: String(req.body.avatar || ''),
        active: req.body.active !== false,
        joinedAt: new Date().toISOString().split('T')[0]
      };
      const inserted = await db.insert(journalists).values(j).returning();
      res.json({ journalist: inserted[0] });
    } catch (error) {
      console.error('Create journalist error:', error);
      res.status(500).json({ error: 'Erreur création journaliste.' });
    }
  });

  app.patch('/api/journalists/:id', async (req, res) => {
    try {
      const updated = await db
        .update(journalists)
        .set(req.body)
        .where(eq(journalists.id, req.params.id))
        .returning();
      res.json({ journalist: updated[0] || null });
    } catch (error) {
      console.error('Update journalist error:', error);
      res.status(500).json({ error: 'Erreur mise à jour journaliste.' });
    }
  });

  app.delete('/api/journalists/:id', async (req, res) => {
    try {
      await db.delete(journalists).where(eq(journalists.id, req.params.id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete journalist error:', error);
      res.status(500).json({ error: 'Erreur suppression journaliste.' });
    }
  });

  app.post('/api/categories', async (req, res) => {
    try {
      const cat = {
        id: req.body.id || 'cat_' + Date.now(),
        slug: String(req.body.slug),
        name: String(req.body.name),
        color: String(req.body.color || '#277898'),
        description: String(req.body.description || '')
      };
      const inserted = await db.insert(categories).values(cat).returning();
      res.json({ category: inserted[0] });
    } catch (error) {
      console.error('Create category error:', error);
      res.status(500).json({ error: 'Erreur création catégorie.' });
    }
  });

  app.patch('/api/categories/:id', async (req, res) => {
    try {
      const updated = await db
        .update(categories)
        .set(req.body)
        .where(eq(categories.id, req.params.id))
        .returning();
      res.json({ category: updated[0] || null });
    } catch (error) {
      console.error('Update category error:', error);
      res.status(500).json({ error: 'Erreur mise à jour catégorie.' });
    }
  });

  app.delete('/api/categories/:id', async (req, res) => {
    try {
      await db.delete(categories).where(eq(categories.id, req.params.id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete category error:', error);
      res.status(500).json({ error: 'Erreur suppression catégorie.' });
    }
  });

  app.post('/api/media', async (req, res) => {
    try {
      const item = {
        id: req.body.id || 'med_' + Date.now(),
        title: String(req.body.title),
        url: String(req.body.url),
        type: String(req.body.type || 'image'),
        addedAt: new Date().toISOString(),
        addedBy: String(req.body.addedBy || 'Admin')
      };
      const inserted = await db.insert(mediaItems).values(item).returning();
      res.json({ media: inserted[0] });
    } catch (error) {
      console.error('Create media error:', error);
      res.status(500).json({ error: 'Erreur ajout média.' });
    }
  });

  app.delete('/api/media/:id', async (req, res) => {
    try {
      await db.delete(mediaItems).where(eq(mediaItems.id, req.params.id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete media error:', error);
      res.status(500).json({ error: 'Erreur suppression média.' });
    }
  });

  app.post('/api/comments', async (req, res) => {
    try {
      const item = {
        id: req.body.id || 'com_' + Date.now(),
        articleId: String(req.body.articleId),
        articleTitle: String(req.body.articleTitle),
        author: String(req.body.author),
        email: req.body.email ? String(req.body.email) : null,
        date: 'À l’instant',
        text: String(req.body.text),
        likes: 0,
        status: 'pending'
      };
      const inserted = await db.insert(comments).values(item).returning();
      res.json({ comment: { ...inserted[0], email: inserted[0].email ?? undefined } });
    } catch (error) {
      console.error('Create comment error:', error);
      res.status(500).json({ error: 'Erreur envoi commentaire.' });
    }
  });

  app.patch('/api/comments/:id', async (req, res) => {
    try {
      const patch: Partial<typeof comments.$inferInsert> = {};
      if (req.body.status !== undefined) patch.status = String(req.body.status);
      if (req.body.likes !== undefined) patch.likes = Number(req.body.likes);
      const updated = await db
        .update(comments)
        .set(patch)
        .where(eq(comments.id, req.params.id))
        .returning();
      res.json({ comment: updated[0] || null });
    } catch (error) {
      console.error('Update comment error:', error);
      res.status(500).json({ error: 'Erreur mise à jour commentaire.' });
    }
  });

  app.delete('/api/comments/:id', async (req, res) => {
    try {
      await db.delete(comments).where(eq(comments.id, req.params.id));
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete comment error:', error);
      res.status(500).json({ error: 'Erreur suppression commentaire.' });
    }
  });

  app.patch('/api/subscribers/:id/status', async (req, res) => {
    try {
      const patch: Partial<typeof users.$inferInsert> = {
        subscriptionStatus: String(req.body.subscriptionStatus),
        planId: req.body.planId ?? null,
        planName: req.body.planName ?? null,
        startDate: req.body.startDate ?? null,
        endDate: req.body.endDate ?? null,
        paymentMethod: req.body.paymentMethod ?? null
      };
      const updated = await db
        .update(users)
        .set(patch)
        .where(eq(users.id, req.params.id))
        .returning();
      res.json({ user: updated[0] ? toClientUser(updated[0]) : null });
    } catch (error) {
      console.error('Update subscriber status error:', error);
      res.status(500).json({ error: 'Erreur mise à jour abonné.' });
    }
  });

  app.patch('/api/offers/:id', async (req, res) => {
    try {
      const updated = await db
        .update(subscriptionOffers)
        .set(req.body)
        .where(eq(subscriptionOffers.id, req.params.id))
        .returning();
      res.json({ offer: updated[0] || null });
    } catch (error) {
      console.error('Update offer error:', error);
      res.status(500).json({ error: 'Erreur mise à jour offre.' });
    }
  });

  // ------------------------------------------------------------------
  // Vite Middleware (Dev) & Static Serving (Production)
  // ------------------------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Le Temps server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch(err => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
