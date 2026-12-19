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
import {
  SINGLE_ARTICLE_PRICE,
  fcfaToEur,
  isEuroProvider
} from './src/data/currency.ts';
import { SEED_OFFERS } from './src/data/demoSeed.ts';
import type {
  ArticleStatus,
  CommentStatus,
  ContactMessage,
  ContactMessageStatus,
  PaymentGatewayKey,
  PaymentProviderName,
  SubscriptionStatus,
  TeamActivity,
  Transaction
} from './src/data/types.ts';
import {
  createPaymentCheckout,
  getPaymentConfig,
  verifyPaymentCheckout,
  verifyWebhookSignature
} from './src/server/paymentEngine.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import { validatePublicHttpsUrl } from './src/data/facebookParser.ts';
import {
  createDefaultFacebookSyncConfig,
  importSingleFacebookPost,
  isMetaGraphConfigured,
  previewFacebookPostUrl,
  runFacebookSync
} from './src/server/facebookSyncService.ts';
import {
  EMISSION_SHOW_LABELS,
  extractYouTubeVideoId,
  isSafeEditionPdfUrl,
  type EmissionRubricKey,
  type EmissionVideoItem
} from './src/data/youtubeResiste.ts';
import { fetchResisteYouTubeFeed } from './src/server/youtubeResisteService.ts';
import {
  getOrCreateSessionSecret,
  hashPassword,
  repository,
  toPublicUser,
  verifyPassword,
  type PersistedDatabase
} from './src/server/repository.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OWNER_ADMIN_EMAIL = (
  process.env.ADMIN_EMAIL || 'armelemmanuelabbeassamoi@gmail.com'
)
  .trim()
  .toLowerCase();

function addActivity(
  db: PersistedDatabase,
  actor: string,
  action: string,
  target: string,
  type: TeamActivity['type']
): TeamActivity {
  const entry: TeamActivity = {
    id: 'actv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    actor,
    action,
    target,
    timestamp: 'À l’instant',
    type
  };
  db.activities = [entry, ...db.activities].slice(0, 30);
  return entry;
}

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function issueSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, exp: Date.now() + SESSION_TTL_MS })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getOrCreateSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): { sub: string; exp: number } | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = crypto
    .createHmac('sha256', getOrCreateSessionSecret())
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    if (!parsed.sub || !parsed.exp || parsed.exp < Date.now()) return null;
    return { sub: parsed.sub, exp: parsed.exp };
  } catch {
    return null;
  }
}

interface AdminAuthRequest extends AuthRequest {
  adminActorName?: string;
}

async function requireAdminAccess(
  req: AdminAuthRequest,
  res: express.Response,
  next: express.NextFunction
): Promise<void> {
  const db = repository.getState();

  // 1. Check signed server session token
  const rawSession = req.headers['x-session-token'];
  if (typeof rawSession === 'string' && rawSession.trim()) {
    const verified = verifySessionToken(rawSession.trim());
    if (verified) {
      const user = db.users.find(u => u.id === verified.sub);
      if (user && user.role === 'administrateur') {
        req.adminActorName = user.name;
        next();
        return;
      }
    }
  }

  // 2. Check verified Firebase ID token
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const idToken = authHeader.slice('Bearer '.length).trim();
    if (idToken) {
      try {
        const decoded = await adminAuth.verifyIdToken(idToken);
        const email = (decoded.email || '').trim().toLowerCase();
        const stored = db.users.find(
          u => u.uid === decoded.uid || (email && u.email.toLowerCase() === email)
        );
        if (email === OWNER_ADMIN_EMAIL || stored?.role === 'administrateur') {
          req.user = decoded;
          req.adminActorName = stored?.name || decoded.name || 'Administrateur';
          next();
          return;
        }
      } catch {
        // Fall through to 403
      }
    }
  }

  res.status(403).json({
    ok: false,
    error: 'Accès réservé aux administrateurs authentifiés de la rédaction.'
  });
}

async function startServer() {
  const app = express();
  // Raw body parser specifically for payment webhooks (HMAC-SHA256 verification)
  app.use('/api/payments/webhook', express.raw({ type: 'application/json', limit: '2mb' }));
  app.use(express.json({ limit: '6mb' }));

  // ------------------------------------------------------------------
  // Bootstrap
  // ------------------------------------------------------------------
  app.get('/api/bootstrap', (req, res) => {
    try {
      const db = repository.getState();
      const guestToken =
        typeof req.query.guestToken === 'string' ? req.query.guestToken.trim() : '';

      const offerOrder = ['hebdo', 'mensuel', 'trimestriel'];
      const sortedOffers = [...db.offers].sort((a, b) => {
        const ia = offerOrder.indexOf(a.id);
        const ib = offerOrder.indexOf(b.id);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      });

      const guest = guestToken
        ? db.guestAccesses.find(g => g.guestToken === guestToken) || null
        : null;

      res.json({
        articles: [...db.articles].sort((a, b) =>
          b.published_at.localeCompare(a.published_at)
        ),
        editions: [...(db.editions || [])].sort(
          (a, b) => b.date.localeCompare(a.date) || Number(b.number) - Number(a.number)
        ),
        emissionVideos: [...(db.emissionVideos || [])].sort((a, b) =>
          (b.publishedAt || '').localeCompare(a.publishedAt || '')
        ),
        users: db.users.map(toPublicUser),
        journalists: db.journalists,
        categories: db.categories,
        media: db.media,
        comments: db.comments,
        offers: sortedOffers,
        transactions: [...db.transactions].sort((a, b) =>
          b.date.localeCompare(a.date)
        ),
        activities: db.activities.slice(0, 30),
        guestAccess: guest
      });
    } catch (error) {
      console.error('Bootstrap failed:', error);
      res.status(500).json({ error: 'Erreur lors du chargement des données.' });
    }
  });

  // ------------------------------------------------------------------
  // Authentication & Accounts
  // ------------------------------------------------------------------
  app.post('/api/auth/login', (req, res) => {
    try {
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');

      const db = repository.getState();
      const found = db.users.find(u => u.email.toLowerCase() === email);
      if (!found || !verifyPassword(password, found.passwordHash)) {
        res.status(401).json({
          ok: false,
          error: 'Identifiants incorrects. Vérifiez votre e-mail et votre mot de passe.'
        });
        return;
      }
      res.json({
        ok: true,
        user: toPublicUser(found),
        sessionToken: issueSessionToken(found.id)
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ ok: false, error: 'Erreur serveur lors de la connexion.' });
    }
  });

  app.post('/api/auth/google', requireAuth, (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = (req.user!.email || '').trim().toLowerCase();
      if (!email) {
        res.status(400).json({ ok: false, error: 'Compte Google sans adresse e-mail.' });
        return;
      }

      const displayName = String(
        req.user!.name || email.split('@')[0] || 'Lecteur Le Temps'
      ).trim();
      const parts = displayName.split(/\s+/);
      const firstName = parts[0] || 'Lecteur';
      const lastName = parts.slice(1).join(' ') || 'Le Temps';
      const isOwnerAdmin = email === OWNER_ADMIN_EMAIL;

      const result = repository.mutate(db => {
        const existingIdx = db.users.findIndex(
          u => u.uid === uid || u.email.toLowerCase() === email
        );

        if (existingIdx !== -1) {
          const prev = db.users[existingIdx];
          const updated = {
            ...prev,
            uid,
            email,
            ...(isOwnerAdmin
              ? {
                  role: 'administrateur' as const,
                  subscriptionStatus: 'active' as const,
                  planId: prev.planId ?? 'trimestriel',
                  planName: prev.planName ?? 'Accès Rédaction & Admin'
                }
              : {})
          };
          db.users[existingIdx] = updated;
          return { user: toPublicUser(updated), activity: undefined };
        }

        const now = new Date().toISOString();
        const created = {
          id: 'usr_' + Date.now(),
          uid,
          firstName,
          lastName,
          name: displayName,
          email,
          passwordHash: hashPassword(crypto.randomUUID()),
          role: isOwnerAdmin ? ('administrateur' as const) : ('lecteur' as const),
          subscriptionStatus: isOwnerAdmin ? ('active' as const) : ('none' as const),
          planId: isOwnerAdmin ? 'trimestriel' : undefined,
          planName: isOwnerAdmin ? 'Accès Rédaction & Admin' : undefined,
          purchasedArticleIds: [] as string[],
          bookmarks: [] as string[],
          history: [] as string[],
          createdAt: now
        };
        db.users.unshift(created);
        const activity = addActivity(
          db,
          displayName,
          's’est connecté avec Google',
          email,
          'subscriber'
        );
        return { user: toPublicUser(created), activity };
      });

      res.json({
        ok: true,
        ...result,
        sessionToken: issueSessionToken(result.user.id)
      });
    } catch (error) {
      console.error('Google auth sync error:', error);
      res.status(500).json({
        ok: false,
        error: 'Erreur lors de la synchronisation du compte Google.'
      });
    }
  });

  app.post('/api/auth/register', (req, res) => {
    try {
      const firstName = String(req.body?.firstName || '').trim();
      const lastName = String(req.body?.lastName || '').trim();
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');

      if (!firstName || !lastName || !email || !password) {
        res.status(400).json({
          ok: false,
          error: 'Veuillez renseigner tous les champs obligatoires.'
        });
        return;
      }

      if (password.length < 6) {
        res.status(400).json({
          ok: false,
          error: 'Le mot de passe doit contenir au moins 6 caractères.'
        });
        return;
      }

      const dbState = repository.getState();
      if (dbState.users.some(u => u.email.toLowerCase() === email)) {
        res.status(409).json({
          ok: false,
          error: 'Cette adresse e-mail est déjà associée à un compte.'
        });
        return;
      }

      const isOwnerAdmin = email === OWNER_ADMIN_EMAIL;
      const result = repository.mutate(db => {
        const created = {
          id: 'usr_' + Date.now(),
          uid: undefined,
          firstName,
          lastName,
          name: `${firstName} ${lastName}`,
          email,
          passwordHash: hashPassword(password),
          role: isOwnerAdmin ? ('administrateur' as const) : ('lecteur' as const),
          subscriptionStatus: isOwnerAdmin ? ('active' as const) : ('none' as const),
          planId: isOwnerAdmin ? 'trimestriel' : undefined,
          planName: isOwnerAdmin ? 'Accès Rédaction & Admin' : undefined,
          purchasedArticleIds: [] as string[],
          bookmarks: [] as string[],
          history: [] as string[],
          createdAt: new Date().toISOString()
        };
        db.users.unshift(created);
        const activity = addActivity(
          db,
          created.name,
          's’est inscrit comme nouveau lecteur',
          email,
          'subscriber'
        );
        return { user: toPublicUser(created), activity };
      });

      res.json({
        ok: true,
        ...result,
        sessionToken: issueSessionToken(result.user.id)
      });
    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({
        ok: false,
        error: 'Erreur serveur lors de la création du compte.'
      });
    }
  });

  app.delete('/api/auth/account/:userId', (req, res) => {
    try {
      const userId = req.params.userId;
      const dbState = repository.getState();
      const target = dbState.users.find(u => u.id === userId);
      if (!target) {
        res.status(404).json({ ok: false, error: 'Compte introuvable.' });
        return;
      }

      const result = repository.mutate(db => {
        const hadActiveSub = target.subscriptionStatus === 'active';
        db.transactions = db.transactions.filter(
          t => t.userId !== target.id && t.userEmail.toLowerCase() !== target.email.toLowerCase()
        );
        db.users = db.users.filter(u => u.id !== target.id);
        const activity = addActivity(
          db,
          target.name,
          hadActiveSub
            ? 'a résilié son abonnement et supprimé son compte'
            : 'a supprimé son compte',
          target.email,
          'subscriber'
        );
        return { hadActiveSub, activity };
      });

      res.json({ ok: true, ...result });
    } catch (error) {
      console.error('Delete account error:', error);
      res.status(500).json({ ok: false, error: 'Impossible de supprimer le compte.' });
    }
  });

  app.patch('/api/users/:id/preferences', (req, res) => {
    try {
      const id = req.params.id;
      repository.mutate(db => {
        const user = db.users.find(u => u.id === id);
        if (!user) return;
        if (Array.isArray(req.body?.bookmarks)) user.bookmarks = req.body.bookmarks;
        if (Array.isArray(req.body?.history)) user.history = req.body.history;
      });
      res.json({ ok: true });
    } catch (error) {
      console.error('Update preferences error:', error);
      res.status(500).json({ error: 'Erreur lors de la mise à jour.' });
    }
  });

  // ------------------------------------------------------------------
  // Guest Access (Accès Invité : Pseudo + Téléphone, sans compte)
  // ------------------------------------------------------------------
  app.post('/api/guest/activate', (req, res) => {
    try {
      const pseudo = String(req.body?.pseudo || '').trim();
      const phone = String(req.body?.phone || '').trim();
      const guestToken =
        String(req.body?.guestToken || '').trim() ||
        `gst_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      if (!pseudo || !phone) {
        res.status(400).json({
          ok: false,
          error: 'Veuillez renseigner votre pseudo et votre numéro de téléphone.'
        });
        return;
      }

      const now = new Date().toISOString();
      const guestAccess = repository.mutate(db => {
        const byToken = db.guestAccesses.find(g => g.guestToken === guestToken);
        const byPhone = db.guestAccesses.find(g => g.phone === phone);

        const mergedPurchases = Array.from(
          new Set([
            ...(byToken?.purchasedArticleIds ?? []),
            ...(byPhone?.purchasedArticleIds ?? [])
          ])
        );

        if (byToken) {
          byToken.pseudo = pseudo;
          byToken.phone = phone;
          byToken.purchasedArticleIds = mergedPurchases;
          byToken.updatedAt = now;
          return { ...byToken };
        }

        const created = {
          id: 'guest_' + Date.now(),
          guestToken,
          pseudo,
          phone,
          purchasedArticleIds: mergedPurchases,
          createdAt: now,
          updatedAt: now
        };
        db.guestAccesses.unshift(created);
        return { ...created };
      });

      res.json({ ok: true, guestAccess });
    } catch (error) {
      console.error('Guest activate error:', error);
      res.status(500).json({ ok: false, error: 'Impossible d’activer la session invité.' });
    }
  });

  // ------------------------------------------------------------------
  // Real Payment Gateways (SasPay FCFA, Stripe Card/Apple Pay EUR, PayPal EUR)
  // ------------------------------------------------------------------
  app.get('/api/payments/config', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getPaymentConfig(process.env));
  });

  app.post('/api/payments/create-checkout', async (req, res) => {
    try {
      const originHeader =
        typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
      const result = await createPaymentCheckout(
        {
          mode: req.body?.mode === 'single' ? 'single' : 'subscription',
          provider: String(req.body?.provider || 'Wave') as PaymentProviderName,
          offerId: req.body?.offerId ? String(req.body.offerId) : undefined,
          articleId: req.body?.articleId ? String(req.body.articleId) : undefined,
          articleTitle: req.body?.articleTitle ? String(req.body.articleTitle) : undefined,
          payerName: String(req.body?.payerName || ''),
          payerEmail: req.body?.payerEmail ? String(req.body.payerEmail) : undefined,
          payerPhone: String(req.body?.payerPhone || ''),
          userId: req.body?.userId ? String(req.body.userId) : undefined,
          guestToken: req.body?.guestToken ? String(req.body.guestToken) : undefined,
          returnOrigin: req.body?.returnOrigin ? String(req.body.returnOrigin) : originHeader
        },
        process.env
      );
      res.status(result.ok ? 200 : 400).json(result);
    } catch (error) {
      console.error('Create checkout error:', error);
      res.status(500).json({
        ok: false,
        error: 'Impossible d’initialiser la session de paiement.'
      });
    }
  });

  app.post('/api/payments/verify', async (req, res) => {
    try {
      const rawGateway = String(req.body?.gateway || req.body?.provider || '').toLowerCase();
      if (!['saspay', 'stripe', 'paypal'].includes(rawGateway)) {
        res.status(400).json({ ok: false, paid: false, error: 'Prestataire invalide.' });
        return;
      }
      const gatewayRef = String(
        req.body?.gatewayRef ||
          req.body?.sessionId ||
          req.body?.paymentId ||
          req.body?.token ||
          ''
      ).trim();
      const result = await verifyPaymentCheckout(
        { gateway: rawGateway as PaymentGatewayKey, gatewayRef },
        process.env
      );
      res.status(result.ok ? 200 : 400).json(result);
    } catch (error) {
      console.error('Verify payment error:', error);
      res.status(500).json({
        ok: false,
        paid: false,
        error: 'Erreur lors de la vérification du paiement.'
      });
    }
  });

  app.post('/api/payments/webhook/:provider', (req, res) => {
    const providerKey = String(req.params.provider || '').toLowerCase();
    if (!['saspay', 'stripe', 'paypal'].includes(providerKey)) {
      res.status(404).json({ ok: false, error: 'Prestataire webhook inconnu.' });
      return;
    }
    const rawBody = Buffer.isBuffer(req.body)
      ? req.body.toString('utf8')
      : typeof req.body === 'string'
      ? req.body
      : JSON.stringify(req.body || {});
    const check = verifyWebhookSignature(
      providerKey as PaymentGatewayKey,
      rawBody,
      req.headers,
      process.env
    );
    if (!check.valid) {
      res.status(401).json({ ok: false, error: check.reason || 'Signature invalide.' });
      return;
    }
    res.json({ ok: true, received: true, provider: providerKey });
  });

  // ------------------------------------------------------------------
  // Virtual Payments (Mobile Money FCFA & PayPal / Apple Pay / Carte EUR)
  // ------------------------------------------------------------------
  app.post('/api/payments/simulate', (req, res) => {
    try {
      const mode = req.body?.mode === 'single' ? 'single' : 'subscription';
      const provider = String(req.body?.provider || 'Wave') as PaymentProviderName;
      const payerName = String(req.body?.payerName || '').trim();
      const payerPhone = String(req.body?.payerPhone || '').trim();
      const payerEmail = req.body?.payerEmail
        ? String(req.body.payerEmail).trim().toLowerCase()
        : '';
      const simulateOutcome = req.body?.simulateOutcome === 'failure' ? 'failure' : 'success';
      const userId = req.body?.userId ? String(req.body.userId) : '';
      const guestToken = req.body?.guestToken ? String(req.body.guestToken) : '';
      const articleId = req.body?.articleId ? String(req.body.articleId) : '';
      const articleTitle = req.body?.articleTitle
        ? String(req.body.articleTitle)
        : 'Article Le Temps';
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

      const responsePayload = repository.mutate(db => {
        let baseFcfa = SINGLE_ARTICLE_PRICE;
        let resolvedOfferId = `article:${articleId}`;
        let resolvedOfferName = `Achat à l’unité — ${articleTitle}`;
        let durationDays = 0;

        if (mode === 'subscription') {
          const offer =
            db.offers.find(o => o.id === offerId) ||
            SEED_OFFERS.find(o => o.id === offerId) ||
            SEED_OFFERS[1];
          baseFcfa = offer.priceAmount;
          resolvedOfferId = offer.id;
          resolvedOfferName = offer.name;
          durationDays = offer.durationDays;
        }

        const txAmount = useEuro ? fcfaToEur(baseFcfa) : baseFcfa;
        const txCurrency = useEuro ? 'EUR' : 'FCFA';

        // Case A: Single-article purchase WITHOUT account creation (Accès Invité)
        if (mode === 'single' && !userId) {
          const effectiveGuestToken =
            guestToken || `gst_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

          let guestRow = db.guestAccesses.find(g => g.guestToken === effectiveGuestToken);
          if (!guestRow) {
            const byPhone = db.guestAccesses.find(g => g.phone === payerPhone);
            guestRow = {
              id: 'guest_' + Date.now(),
              guestToken: effectiveGuestToken,
              pseudo: payerName,
              phone: payerPhone,
              purchasedArticleIds: [...(byPhone?.purchasedArticleIds ?? [])],
              createdAt: nowIso,
              updatedAt: nowIso
            };
            db.guestAccesses.unshift(guestRow);
          } else {
            guestRow.pseudo = payerName;
            guestRow.phone = payerPhone;
            guestRow.updatedAt = nowIso;
          }

          const txRecord: Transaction = {
            id: 'tx_' + Date.now(),
            reference: ref,
            userId: guestRow.id,
            userName: payerName,
            userEmail: payerEmail || 'Accès Invité (sans compte)',
            accessType: 'guest',
            offerId: resolvedOfferId,
            offerName: resolvedOfferName,
            articleId: articleId || undefined,
            amount: txAmount,
            amountFcfa: baseFcfa,
            currency: txCurrency,
            provider,
            phone: payerPhone,
            status: simulateOutcome === 'success' ? 'succeeded' : 'failed',
            failureReason:
              simulateOutcome === 'failure' ? 'Paiement refusé — Simulation' : undefined,
            date: nowIso
          };

          db.transactions.unshift(txRecord);

          if (simulateOutcome === 'failure') {
            const activity = addActivity(
              db,
              payerName,
              `échec d’achat invité via ${provider}`,
              articleTitle,
              'payment'
            );
            return {
              ok: false,
              error: txRecord.failureReason,
              transaction: txRecord,
              guestAccess: { ...guestRow },
              activity
            };
          }

          if (articleId && !guestRow.purchasedArticleIds.includes(articleId)) {
            guestRow.purchasedArticleIds = [...guestRow.purchasedArticleIds, articleId];
          }
          guestRow.updatedAt = nowIso;

          const activity = addActivity(
            db,
            payerName,
            `a débloqué l’article en accès invité (${provider})`,
            articleTitle,
            'payment'
          );

          return {
            ok: true,
            transaction: txRecord,
            guestAccess: { ...guestRow },
            activity
          };
        }

        // Case B: Authenticated user or direct subscription checkout
        let targetUser = userId ? db.users.find(u => u.id === userId) : undefined;

        if (!targetUser) {
          const cleanEmail = payerEmail || `lecteur.${Date.now()}@letemps.ci`;
          targetUser = db.users.find(u => u.email.toLowerCase() === cleanEmail);
          if (!targetUser) {
            const parts = payerName.split(/\s+/);
            targetUser = {
              id: 'usr_' + Date.now(),
              uid: undefined,
              firstName: parts[0] || 'Lecteur',
              lastName: parts.slice(1).join(' ') || 'Le Temps',
              name: payerName,
              email: cleanEmail,
              passwordHash: hashPassword(crypto.randomUUID()),
              role: 'lecteur',
              subscriptionStatus: 'none',
              phone: payerPhone,
              purchasedArticleIds: [],
              bookmarks: [],
              history: [],
              createdAt: nowIso
            };
            db.users.unshift(targetUser);
          }
        }

        const txRecord: Transaction = {
          id: 'tx_' + Date.now(),
          reference: ref,
          userId: targetUser.id,
          userName: payerName || targetUser.name,
          userEmail: targetUser.email,
          accessType: 'subscriber',
          offerId: resolvedOfferId,
          offerName: resolvedOfferName,
          articleId: mode === 'single' ? articleId || undefined : undefined,
          amount: txAmount,
          amountFcfa: baseFcfa,
          currency: txCurrency,
          provider,
          phone: payerPhone,
          status: simulateOutcome === 'success' ? 'succeeded' : 'failed',
          failureReason:
            simulateOutcome === 'failure'
              ? 'Solde insuffisant / refus — Simulation'
              : undefined,
          date: nowIso
        };

        db.transactions.unshift(txRecord);

        if (simulateOutcome === 'failure') {
          const activity = addActivity(
            db,
            payerName,
            `échec de paiement ${provider}`,
            resolvedOfferName,
            'payment'
          );
          return {
            ok: false,
            error: txRecord.failureReason,
            transaction: txRecord,
            user: toPublicUser(targetUser),
            activity
          };
        }

        if (mode === 'single') {
          const existingIds = targetUser.purchasedArticleIds ?? [];
          if (articleId && !existingIds.includes(articleId)) {
            targetUser.purchasedArticleIds = [...existingIds, articleId];
          }
          targetUser.phone = payerPhone || targetUser.phone;
        } else {
          const endIso = new Date(now.getTime() + durationDays * 86400000).toISOString();
          targetUser.subscriptionStatus = 'active';
          targetUser.planId = resolvedOfferId;
          targetUser.planName = resolvedOfferName;
          targetUser.startDate = nowIso;
          targetUser.endDate = endIso;
          targetUser.paymentMethod = provider;
          targetUser.phone = payerPhone || targetUser.phone;
        }

        const activity = addActivity(
          db,
          payerName,
          mode === 'single'
            ? `a acheté l’article via ${provider}`
            : `a souscrit à ${resolvedOfferName} via ${provider}`,
          mode === 'single' ? articleTitle : `${txAmount} ${txCurrency}`,
          'payment'
        );

        return {
          ok: true,
          transaction: txRecord,
          user: toPublicUser(targetUser),
          activity
        };
      });

      res.json(responsePayload);
    } catch (error) {
      console.error('Simulated payment error:', error);
      res.status(500).json({
        ok: false,
        error: 'Erreur lors de l’enregistrement du paiement.'
      });
    }
  });

  // ------------------------------------------------------------------
  // Articles CRUD & Views
  // ------------------------------------------------------------------
  app.post('/api/articles', (req, res) => {
    try {
      const a = req.body;
      const result = repository.mutate(db => {
        const created = {
          id: 'art_' + Date.now(),
          title: String(a.title),
          excerpt: String(a.excerpt),
          category: String(a.category),
          author: String(a.author),
          image_url: String(a.image_url || ''),
          youtube_url: a.youtube_url ? String(a.youtube_url) : undefined,
          is_premium: Boolean(a.is_premium),
          status: String(a.status || 'published') as ArticleStatus,
          is_featured: Boolean(a.is_featured),
          published_at: new Date().toISOString(),
          views: a.status === 'published' ? 1 : 0,
          content: String(a.content || '')
        };
        db.articles.unshift(created);
        const activity = addActivity(
          db,
          String(req.body.actor || 'Rédaction'),
          created.status === 'published'
            ? 'a publié un nouvel article'
            : created.status === 'pending_review'
            ? 'a soumis un article en relecture'
            : 'a créé un brouillon',
          created.title,
          'article'
        );
        return { article: created, activity };
      });
      res.json(result);
    } catch (error) {
      console.error('Create article error:', error);
      res.status(500).json({ error: 'Impossible de créer l’article.' });
    }
  });

  app.patch('/api/articles/:id', (req, res) => {
    try {
      const id = req.params.id;
      const updated = repository.mutate(db => {
        const idx = db.articles.findIndex(a => a.id === id);
        if (idx === -1) return null;
        const curr = db.articles[idx];
        const next = {
          ...curr,
          ...(req.body.title !== undefined ? { title: String(req.body.title) } : {}),
          ...(req.body.excerpt !== undefined ? { excerpt: String(req.body.excerpt) } : {}),
          ...(req.body.category !== undefined ? { category: String(req.body.category) } : {}),
          ...(req.body.author !== undefined ? { author: String(req.body.author) } : {}),
          ...(req.body.image_url !== undefined ? { image_url: String(req.body.image_url) } : {}),
          ...(req.body.youtube_url !== undefined
            ? { youtube_url: req.body.youtube_url ? String(req.body.youtube_url) : undefined }
            : {}),
          ...(req.body.is_premium !== undefined ? { is_premium: Boolean(req.body.is_premium) } : {}),
          ...(req.body.status !== undefined ? { status: String(req.body.status) as ArticleStatus } : {}),
          ...(req.body.is_featured !== undefined ? { is_featured: Boolean(req.body.is_featured) } : {}),
          ...(req.body.published_at !== undefined ? { published_at: String(req.body.published_at) } : {}),
          ...(req.body.content !== undefined ? { content: String(req.body.content) } : {})
        };
        db.articles[idx] = next;
        return next;
      });
      res.json({ article: updated });
    } catch (error) {
      console.error('Update article error:', error);
      res.status(500).json({ error: 'Impossible de modifier l’article.' });
    }
  });

  app.delete('/api/articles/:id', (req, res) => {
    try {
      repository.mutate(db => {
        db.articles = db.articles.filter(a => a.id !== req.params.id);
      });
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete article error:', error);
      res.status(500).json({ error: 'Impossible de supprimer l’article.' });
    }
  });

  app.post('/api/articles/:id/view', (req, res) => {
    try {
      repository.mutate(db => {
        const art = db.articles.find(a => a.id === req.params.id);
        if (art) art.views += 1;
      });
      res.json({ ok: true });
    } catch (error) {
      console.error('Record view error:', error);
      res.status(500).json({ error: 'Erreur comptage vue.' });
    }
  });

  // ------------------------------------------------------------------
  // Journalists, Categories, Media, Comments, Subscribers, Offers
  // ------------------------------------------------------------------
  app.post('/api/journalists', (req, res) => {
    try {
      const journalist = repository.mutate(db => {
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
        db.journalists.unshift(j);
        return j;
      });
      res.json({ journalist });
    } catch (error) {
      console.error('Create journalist error:', error);
      res.status(500).json({ error: 'Erreur création journaliste.' });
    }
  });

  app.patch('/api/journalists/:id', (req, res) => {
    try {
      const journalist = repository.mutate(db => {
        const idx = db.journalists.findIndex(j => j.id === req.params.id);
        if (idx === -1) return null;
        db.journalists[idx] = { ...db.journalists[idx], ...req.body };
        return db.journalists[idx];
      });
      res.json({ journalist });
    } catch (error) {
      console.error('Update journalist error:', error);
      res.status(500).json({ error: 'Erreur mise à jour journaliste.' });
    }
  });

  app.delete('/api/journalists/:id', (req, res) => {
    try {
      repository.mutate(db => {
        db.journalists = db.journalists.filter(j => j.id !== req.params.id);
      });
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete journalist error:', error);
      res.status(500).json({ error: 'Erreur suppression journaliste.' });
    }
  });

  app.post('/api/categories', (req, res) => {
    try {
      const category = repository.mutate(db => {
        const cat = {
          id: req.body.id || 'cat_' + Date.now(),
          slug: String(req.body.slug),
          name: String(req.body.name),
          color: String(req.body.color || '#277898'),
          description: String(req.body.description || '')
        };
        db.categories.push(cat);
        return cat;
      });
      res.json({ category });
    } catch (error) {
      console.error('Create category error:', error);
      res.status(500).json({ error: 'Erreur création catégorie.' });
    }
  });

  app.patch('/api/categories/:id', (req, res) => {
    try {
      const category = repository.mutate(db => {
        const idx = db.categories.findIndex(c => c.id === req.params.id);
        if (idx === -1) return null;
        db.categories[idx] = { ...db.categories[idx], ...req.body };
        return db.categories[idx];
      });
      res.json({ category });
    } catch (error) {
      console.error('Update category error:', error);
      res.status(500).json({ error: 'Erreur mise à jour catégorie.' });
    }
  });

  app.delete('/api/categories/:id', (req, res) => {
    try {
      repository.mutate(db => {
        db.categories = db.categories.filter(c => c.id !== req.params.id);
      });
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete category error:', error);
      res.status(500).json({ error: 'Erreur suppression catégorie.' });
    }
  });

  app.post('/api/media', (req, res) => {
    try {
      const media = repository.mutate(db => {
        const item = {
          id: req.body.id || 'med_' + Date.now(),
          title: String(req.body.title),
          url: String(req.body.url),
          type: (req.body.type === 'video' ? 'video' : 'image') as 'image' | 'video',
          addedAt: new Date().toISOString(),
          addedBy: String(req.body.addedBy || 'Admin')
        };
        db.media.unshift(item);
        return item;
      });
      res.json({ media });
    } catch (error) {
      console.error('Create media error:', error);
      res.status(500).json({ error: 'Erreur ajout média.' });
    }
  });

  app.delete('/api/media/:id', (req, res) => {
    try {
      repository.mutate(db => {
        db.media = db.media.filter(m => m.id !== req.params.id);
      });
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete media error:', error);
      res.status(500).json({ error: 'Erreur suppression média.' });
    }
  });

  // ------------------------------------------------------------------
  // Kiosque Editions CRUD (Éditorial)
  // ------------------------------------------------------------------
  app.post('/api/editions', (req, res) => {
    try {
      const title = String(req.body?.title || '').trim().slice(0, 200);
      const number = Number(req.body?.number);
      const date = String(req.body?.date || new Date().toISOString().split('T')[0]).trim().slice(0, 40);
      const cover_image_url = String(req.body?.cover_image_url || req.body?.cover_url || '').trim();
      const summary = String(req.body?.summary || '').trim().slice(0, 1200);
      const page_count = Math.min(Math.max(Number(req.body?.page_count) || 12, 1), 400);
      const pdf_url = req.body?.pdf_url ? String(req.body.pdf_url).trim().slice(0, 2000) : '';

      if (!title || !Number.isFinite(number) || number <= 0 || !cover_image_url) {
        res.status(400).json({
          ok: false,
          error: 'Veuillez renseigner le titre, le numéro et la couverture de l’édition.'
        });
        return;
      }
      if (pdf_url && !isSafeEditionPdfUrl(pdf_url)) {
        res.status(400).json({
          ok: false,
          error: 'Le lien PDF doit être une URL HTTPS valide (ex. Google Drive, lien public).'
        });
        return;
      }

      const result = repository.mutate(db => {
        const edition = {
          id: String(req.body?.id || `ed_${Date.now()}`).slice(0, 128),
          title,
          number: Math.round(number),
          date,
          cover_image_url,
          summary,
          page_count,
          ...(pdf_url ? { pdf_url } : {})
        };
        db.editions = [edition, ...(db.editions || []).filter(e => e.id !== edition.id)];
        const activity = addActivity(
          db,
          String(req.body?.actor || 'Rédaction'),
          'a ajouté une édition au Kiosque',
          `${edition.title} N°${edition.number}`,
          'edition'
        );
        return { edition, activity };
      });
      res.json({ ok: true, ...result });
    } catch (error) {
      console.error('Create edition error:', error);
      res.status(500).json({ ok: false, error: 'Erreur ajout édition Kiosque.' });
    }
  });

  app.patch('/api/editions/:id', (req, res) => {
    try {
      const pdf_url_raw = req.body?.pdf_url !== undefined ? String(req.body.pdf_url || '').trim() : undefined;
      if (pdf_url_raw && !isSafeEditionPdfUrl(pdf_url_raw)) {
        res.status(400).json({
          ok: false,
          error: 'Le lien PDF doit être une URL HTTPS valide.'
        });
        return;
      }
      const coverRaw =
        req.body?.cover_image_url !== undefined
          ? String(req.body.cover_image_url).trim()
          : req.body?.cover_url !== undefined
          ? String(req.body.cover_url).trim()
          : undefined;
      const edition = repository.mutate(db => {
        const list = db.editions || [];
        const idx = list.findIndex(e => e.id === req.params.id);
        if (idx === -1) return null;
        const curr = list[idx];
        const next = {
          ...curr,
          ...(req.body?.title !== undefined ? { title: String(req.body.title).trim().slice(0, 200) } : {}),
          ...(req.body?.number !== undefined && Number.isFinite(Number(req.body.number))
            ? { number: Math.round(Number(req.body.number)) }
            : {}),
          ...(req.body?.date !== undefined ? { date: String(req.body.date).trim().slice(0, 40) } : {}),
          ...(coverRaw !== undefined ? { cover_image_url: coverRaw } : {}),
          ...(req.body?.summary !== undefined ? { summary: String(req.body.summary).trim().slice(0, 1200) } : {}),
          ...(req.body?.page_count !== undefined
            ? { page_count: Math.min(Math.max(Number(req.body.page_count) || 12, 1), 400) }
            : {}),
          ...(pdf_url_raw !== undefined ? { pdf_url: pdf_url_raw || undefined } : {})
        };
        list[idx] = next;
        db.editions = list;
        return next;
      });
      if (!edition) {
        res.status(404).json({ ok: false, error: 'Édition introuvable.' });
        return;
      }
      res.json({ ok: true, edition });
    } catch (error) {
      console.error('Update edition error:', error);
      res.status(500).json({ ok: false, error: 'Erreur mise à jour édition.' });
    }
  });

  app.delete('/api/editions/:id', (req, res) => {
    try {
      repository.mutate(db => {
        db.editions = (db.editions || []).filter(e => e.id !== req.params.id);
      });
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete edition error:', error);
      res.status(500).json({ ok: false, error: 'Erreur suppression édition.' });
    }
  });

  // ------------------------------------------------------------------
  // YouTube RESISTE Live Feed & Emission Videos CRUD
  // ------------------------------------------------------------------
  app.get('/api/youtube/resiste', async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
      const payload = await fetchResisteYouTubeFeed(forceRefresh);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(payload);
    } catch (error) {
      console.error('YouTube RESISTE feed error:', error);
      res.status(500).json({
        ok: false,
        videos: [],
        error: 'Impossible de charger les vidéos YouTube RESISTE.'
      });
    }
  });

  app.post('/api/emission-videos', (req, res) => {
    try {
      const videoId = extractYouTubeVideoId(String(req.body?.videoId || req.body?.youtubeUrl || ''));
      const title = String(req.body?.title || '').trim().slice(0, 240);
      const validRubrics: EmissionRubricKey[] = [
        'grand-format',
        'cmon-crush',
        'tranche-de-vie',
        'temps-emploi'
      ];
      const rubricKeyRaw = String(req.body?.rubricKey || 'grand-format') as EmissionRubricKey;
      const rubricKey = validRubrics.includes(rubricKeyRaw) ? rubricKeyRaw : 'grand-format';

      if (!videoId || !title) {
        res.status(400).json({
          ok: false,
          error: 'Veuillez saisir un lien ou identifiant YouTube valide ainsi qu’un titre.'
        });
        return;
      }

      const result = repository.mutate(db => {
        const video: EmissionVideoItem = {
          id: String(req.body?.id || `yt_${videoId}_${Date.now()}`).slice(0, 128),
          show: EMISSION_SHOW_LABELS[rubricKey],
          rubricKey,
          title,
          duration: String(req.body?.duration || 'YouTube RESISTE').trim().slice(0, 48),
          guest: String(req.body?.guest || '').trim().slice(0, 140),
          date: String(req.body?.date || new Date().toLocaleDateString('fr-FR')).trim().slice(0, 60),
          publishedAt: String(req.body?.publishedAt || new Date().toISOString()).slice(0, 40),
          views: Math.max(0, Math.round(Number(req.body?.views) || 0)),
          videoId,
          description: String(req.body?.description || '').trim().slice(0, 1500),
          thumbnail: req.body?.thumbnail
            ? String(req.body.thumbnail).trim().slice(0, 1000)
            : `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
          source: 'manual'
        };
        db.emissionVideos = [
          video,
          ...(db.emissionVideos || []).filter(v => v.id !== video.id && v.videoId !== video.videoId)
        ];
        const activity = addActivity(
          db,
          String(req.body?.actor || 'Rédaction'),
          'a ajouté une vidéo RESISTE',
          video.title,
          'video'
        );
        return { video, activity };
      });

      res.json({ ok: true, ...result });
    } catch (error) {
      console.error('Create emission video error:', error);
      res.status(500).json({ ok: false, error: 'Erreur ajout vidéo RESISTE.' });
    }
  });

  app.delete('/api/emission-videos/:id', (req, res) => {
    try {
      repository.mutate(db => {
        db.emissionVideos = (db.emissionVideos || []).filter(v => v.id !== req.params.id);
      });
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete emission video error:', error);
      res.status(500).json({ ok: false, error: 'Erreur suppression vidéo.' });
    }
  });

  app.post('/api/comments', (req, res) => {
    try {
      const comment = repository.mutate(db => {
        const item = {
          id: req.body.id || 'com_' + Date.now(),
          articleId: String(req.body.articleId),
          articleTitle: String(req.body.articleTitle),
          author: String(req.body.author),
          email: req.body.email ? String(req.body.email) : undefined,
          date: 'À l’instant',
          text: String(req.body.text),
          likes: 0,
          status: 'pending' as CommentStatus
        };
        db.comments.unshift(item);
        return item;
      });
      res.json({ comment });
    } catch (error) {
      console.error('Create comment error:', error);
      res.status(500).json({ error: 'Erreur envoi commentaire.' });
    }
  });

  app.patch('/api/comments/:id', (req, res) => {
    try {
      const comment = repository.mutate(db => {
        const idx = db.comments.findIndex(c => c.id === req.params.id);
        if (idx === -1) return null;
        if (req.body.status !== undefined) {
          db.comments[idx].status = String(req.body.status) as CommentStatus;
        }
        if (req.body.likes !== undefined) {
          db.comments[idx].likes = Number(req.body.likes);
        }
        return db.comments[idx];
      });
      res.json({ comment });
    } catch (error) {
      console.error('Update comment error:', error);
      res.status(500).json({ error: 'Erreur mise à jour commentaire.' });
    }
  });

  app.delete('/api/comments/:id', (req, res) => {
    try {
      repository.mutate(db => {
        db.comments = db.comments.filter(c => c.id !== req.params.id);
      });
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete comment error:', error);
      res.status(500).json({ error: 'Erreur suppression commentaire.' });
    }
  });

  app.patch('/api/subscribers/:id/status', (req, res) => {
    try {
      const user = repository.mutate(db => {
        const target = db.users.find(u => u.id === req.params.id);
        if (!target) return null;
        target.subscriptionStatus = String(req.body.subscriptionStatus) as SubscriptionStatus;
        target.planId = req.body.planId ?? undefined;
        target.planName = req.body.planName ?? undefined;
        target.startDate = req.body.startDate ?? undefined;
        target.endDate = req.body.endDate ?? undefined;
        target.paymentMethod = req.body.paymentMethod ?? undefined;
        return toPublicUser(target);
      });
      res.json({ user });
    } catch (error) {
      console.error('Update subscriber status error:', error);
      res.status(500).json({ error: 'Erreur mise à jour abonné.' });
    }
  });

  app.patch('/api/offers/:id', (req, res) => {
    try {
      const offer = repository.mutate(db => {
        const idx = db.offers.findIndex(o => o.id === req.params.id);
        if (idx === -1) return null;
        db.offers[idx] = { ...db.offers[idx], ...req.body };
        return db.offers[idx];
      });
      res.json({ offer });
    } catch (error) {
      console.error('Update offer error:', error);
      res.status(500).json({ error: 'Erreur mise à jour offre.' });
    }
  });

  // ------------------------------------------------------------------
  // Contact Messages (Public submit, Admin-only inbox & moderation)
  // ------------------------------------------------------------------
  app.post('/api/contact', (req, res) => {
    try {
      const name = String(req.body?.name || '').trim().slice(0, 160);
      const contactInfo = String(req.body?.contactInfo || '').trim().slice(0, 200);
      const subject = String(req.body?.subject || 'Rédaction / Information').trim().slice(0, 160);
      const message = String(req.body?.message || '').trim().slice(0, 4000);
      const ownerUid =
        typeof req.body?.ownerUid === 'string' && req.body.ownerUid.trim()
          ? req.body.ownerUid.trim().slice(0, 128)
          : undefined;

      if (!name || contactInfo.length < 3 || message.length < 5) {
        res.status(400).json({
          ok: false,
          error: 'Veuillez renseigner votre nom, vos coordonnées et un message d’au moins 5 caractères.'
        });
        return;
      }

      const result = repository.mutate(db => {
        const created: ContactMessage = {
          id: 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          ownerUid,
          name,
          contactInfo,
          subject: subject || 'Rédaction / Information',
          message,
          status: 'new',
          createdAt: new Date().toISOString()
        };
        db.contactMessages = [created, ...(db.contactMessages || [])].slice(0, 200);
        const activity = addActivity(
          db,
          name,
          'a envoyé un message via la page Contact',
          created.subject,
          'comment'
        );
        return { message: created, activity };
      });

      res.status(201).json({ ok: true, ...result });
    } catch (error) {
      console.error('Contact message submit error:', error);
      res.status(500).json({
        ok: false,
        error: 'Impossible d’enregistrer votre message pour le moment.'
      });
    }
  });

  app.get('/api/contact', requireAdminAccess, (_req, res) => {
    const db = repository.getState();
    res.json({
      ok: true,
      messages: [...(db.contactMessages || [])].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      )
    });
  });

  app.patch('/api/contact/:id', requireAdminAccess, (req: AdminAuthRequest, res) => {
    try {
      const rawStatus = String(req.body?.status || '').trim();
      if (!['new', 'read', 'archived'].includes(rawStatus)) {
        res.status(400).json({ ok: false, error: 'Statut de message invalide.' });
        return;
      }
      const nextStatus = rawStatus as ContactMessageStatus;
      const updated = repository.mutate(db => {
        const idx = (db.contactMessages || []).findIndex(m => m.id === req.params.id);
        if (idx === -1) return null;
        db.contactMessages[idx] = { ...db.contactMessages[idx], status: nextStatus };
        return db.contactMessages[idx];
      });
      if (!updated) {
        res.status(404).json({ ok: false, error: 'Message introuvable.' });
        return;
      }
      res.json({ ok: true, message: updated });
    } catch (error) {
      console.error('Update contact message error:', error);
      res.status(500).json({ ok: false, error: 'Erreur mise à jour du message.' });
    }
  });

  app.delete('/api/contact/:id', requireAdminAccess, (req, res) => {
    try {
      repository.mutate(db => {
        db.contactMessages = (db.contactMessages || []).filter(m => m.id !== req.params.id);
      });
      res.json({ ok: true });
    } catch (error) {
      console.error('Delete contact message error:', error);
      res.status(500).json({ ok: false, error: 'Erreur suppression du message.' });
    }
  });

  // ------------------------------------------------------------------
  // Facebook Page Synchronization & Quick Import (Admin Only)
  // ------------------------------------------------------------------
  let isFacebookSyncRunning = false;
  let fbSchedulerTimer: ReturnType<typeof setInterval> | null = null;

  const scheduleFacebookAutoSync = () => {
    if (fbSchedulerTimer) {
      clearInterval(fbSchedulerTimer);
      fbSchedulerTimer = null;
    }
    const cfg = repository.getState().facebookSync || createDefaultFacebookSyncConfig();
    if (!cfg.autoSyncEnabled) return;
    const minutes = Math.min(Math.max(Number(cfg.intervalMinutes) || 10, 5), 60);
    const intervalMs = minutes * 60 * 1000;

    fbSchedulerTimer = setInterval(async () => {
      const latest = repository.getState().facebookSync || createDefaultFacebookSyncConfig();
      if (!latest.autoSyncEnabled) return;
      if (!isMetaGraphConfigured() && !latest.feedUrl.trim()) return;
      if (isFacebookSyncRunning) return;
      isFacebookSyncRunning = true;
      try {
        await runFacebookSync(repository, 'Synchro auto (10 min)');
      } catch (err) {
        console.error('Scheduled Facebook sync failed:', err);
      } finally {
        isFacebookSyncRunning = false;
      }
    }, intervalMs);
    fbSchedulerTimer.unref();
  };

  app.get('/api/facebook/status', requireAdminAccess, (_req, res) => {
    const db = repository.getState();
    res.json({
      ok: true,
      facebookSync: db.facebookSync || createDefaultFacebookSyncConfig(),
      metaGraphConfigured: isMetaGraphConfigured(),
      schedulerActive: Boolean(fbSchedulerTimer)
    });
  });

  app.put('/api/facebook/config', requireAdminAccess, (req: AdminAuthRequest, res) => {
    try {
      const pageUrlRaw = String(req.body?.pageUrl ?? '').trim();
      const feedUrlRaw = String(req.body?.feedUrl ?? '').trim();

      if (pageUrlRaw) {
        const pageCheck = validatePublicHttpsUrl(pageUrlRaw);
        if (!pageCheck.valid) {
          res.status(400).json({
            ok: false,
            error: `Lien de page Facebook invalide : ${pageCheck.reason}`
          });
          return;
        }
      }

      if (feedUrlRaw) {
        const feedCheck = validatePublicHttpsUrl(feedUrlRaw);
        if (!feedCheck.valid) {
          res.status(400).json({
            ok: false,
            error: `Lien de flux RSS/JSON invalide : ${feedCheck.reason}`
          });
          return;
        }
      }

      const intervalMinutes = Math.min(
        Math.max(Number(req.body?.intervalMinutes) || 10, 5),
        60
      );

      const updatedConfig = repository.mutate(db => {
        const current = db.facebookSync || createDefaultFacebookSyncConfig();
        db.facebookSync = {
          ...current,
          pageUrl: pageUrlRaw || current.pageUrl,
          feedUrl: feedUrlRaw,
          autoSyncEnabled:
            req.body?.autoSyncEnabled !== undefined
              ? Boolean(req.body.autoSyncEnabled)
              : current.autoSyncEnabled,
          intervalMinutes,
          autoPublish:
            req.body?.autoPublish !== undefined
              ? Boolean(req.body.autoPublish)
              : current.autoPublish,
          markAsFeatured:
            req.body?.markAsFeatured !== undefined
              ? Boolean(req.body.markAsFeatured)
              : current.markAsFeatured
        };
        addActivity(
          db,
          req.adminActorName || 'Rédaction',
          'a mis à jour la configuration Sync Facebook',
          db.facebookSync.autoSyncEnabled
            ? `Auto (${db.facebookSync.intervalMinutes} min)`
            : 'Manuel',
          'article'
        );
        return db.facebookSync;
      });

      scheduleFacebookAutoSync();

      res.json({
        ok: true,
        facebookSync: updatedConfig,
        metaGraphConfigured: isMetaGraphConfigured(),
        schedulerActive: Boolean(fbSchedulerTimer)
      });
    } catch (error) {
      console.error('Update Facebook config error:', error);
      res.status(500).json({
        ok: false,
        error: 'Impossible d’enregistrer la configuration Facebook.'
      });
    }
  });

  app.post('/api/facebook/sync', requireAdminAccess, async (req: AdminAuthRequest, res) => {
    if (isFacebookSyncRunning) {
      res.status(429).json({
        ok: false,
        error: 'Une synchronisation Facebook est déjà en cours.'
      });
      return;
    }

    isFacebookSyncRunning = true;
    try {
      const result = await runFacebookSync(
        repository,
        req.adminActorName || 'Synchro Facebook'
      );
      const db = repository.getState();
      res.status(result.summary.ok ? 200 : 400).json({
        ok: result.summary.ok,
        summary: result.summary,
        importedArticles: result.importedArticles,
        articles: [...db.articles].sort((a, b) =>
          b.published_at.localeCompare(a.published_at)
        ),
        media: db.media,
        activities: db.activities.slice(0, 30),
        facebookSync: db.facebookSync,
        metaGraphConfigured: isMetaGraphConfigured()
      });
    } catch (error) {
      console.error('Manual Facebook sync error:', error);
      res.status(500).json({
        ok: false,
        error: 'Erreur serveur lors de la synchronisation Facebook.'
      });
    } finally {
      isFacebookSyncRunning = false;
    }
  });

  app.post('/api/facebook/preview-link', requireAdminAccess, async (req, res) => {
    try {
      const url = String(req.body?.url || '').trim();
      const preview = await previewFacebookPostUrl(url);
      res.status(preview.ok ? 200 : 400).json(preview);
    } catch (error) {
      console.error('Facebook preview link error:', error);
      res.status(500).json({
        ok: false,
        url: '',
        error: 'Impossible d’analyser ce lien pour le moment.'
      });
    }
  });

  app.post('/api/facebook/import-post', requireAdminAccess, (req: AdminAuthRequest, res) => {
    try {
      const result = importSingleFacebookPost(
        repository,
        {
          sourceUrl: typeof req.body?.sourceUrl === 'string' ? req.body.sourceUrl : undefined,
          rawText: String(req.body?.rawText || ''),
          categoryOverride:
            typeof req.body?.categoryOverride === 'string'
              ? req.body.categoryOverride
              : undefined,
          author: typeof req.body?.author === 'string' ? req.body.author : undefined,
          photoUrls: Array.isArray(req.body?.photoUrls) ? req.body.photoUrls : [],
          publishImmediately:
            req.body?.publishImmediately !== undefined
              ? Boolean(req.body.publishImmediately)
              : undefined,
          markAsFeatured:
            req.body?.markAsFeatured !== undefined
              ? Boolean(req.body.markAsFeatured)
              : undefined,
          isPremium: Boolean(req.body?.isPremium)
        },
        req.adminActorName || 'Rédaction'
      );

      const db = repository.getState();
      res.status(result.summary.ok ? 200 : 400).json({
        ok: result.summary.ok,
        summary: result.summary,
        importedArticle: result.importedArticle,
        importedMedia: result.importedMedia,
        articles: [...db.articles].sort((a, b) =>
          b.published_at.localeCompare(a.published_at)
        ),
        media: db.media,
        activities: db.activities.slice(0, 30),
        facebookSync: db.facebookSync
      });
    } catch (error) {
      console.error('Quick Facebook import error:', error);
      res.status(500).json({
        ok: false,
        error: 'Impossible d’importer cette publication Facebook.'
      });
    }
  });

  scheduleFacebookAutoSync();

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
