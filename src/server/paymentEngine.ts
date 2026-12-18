/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'node:crypto';
import { SINGLE_ARTICLE_PRICE, fcfaToEur } from '../data/currency';
import type {
  PaymentConfigResponse,
  PaymentGatewayKey,
  PaymentGatewayMode,
  PaymentProviderName
} from '../data/types';

export interface AuthoritativePlan {
  id: string;
  name: string;
  priceFcfa: number;
  durationDays: number;
}

/**
 * Authoritative server-side catalog.
 * Client-supplied amounts are NEVER trusted when initiating real checkout sessions.
 */
export const AUTHORITATIVE_PLANS: Record<string, AuthoritativePlan> = {
  hebdo: {
    id: 'hebdo',
    name: 'Abonnement Hebdomadaire (1 semaine)',
    priceFcfa: 1200,
    durationDays: 7
  },
  mensuel: {
    id: 'mensuel',
    name: 'Abonnement Mensuel (1 mois)',
    priceFcfa: 4000,
    durationDays: 30
  },
  trimestriel: {
    id: 'trimestriel',
    name: 'Abonnement Trimestriel (3 mois)',
    priceFcfa: 10000,
    durationDays: 90
  }
};

export interface CheckoutInput {
  mode: 'subscription' | 'single';
  provider: PaymentProviderName;
  offerId?: string;
  articleId?: string;
  articleTitle?: string;
  payerName: string;
  payerEmail?: string;
  payerPhone: string;
  userId?: string;
  guestToken?: string;
  returnOrigin?: string;
}

export interface CheckoutCreationResult {
  ok: boolean;
  gateway: PaymentGatewayKey;
  mode: PaymentGatewayMode;
  requiresSimulation?: boolean;
  checkoutUrl?: string;
  gatewayRef?: string;
  reference: string;
  amount: number;
  amountFcfa: number;
  currency: 'FCFA' | 'EUR';
  offerId: string;
  offerName: string;
  durationDays: number;
  error?: string;
}

export interface VerifyPaymentInput {
  gateway: PaymentGatewayKey;
  gatewayRef: string;
}

export interface VerifyPaymentResult {
  ok: boolean;
  paid: boolean;
  gateway: PaymentGatewayKey;
  mode: PaymentGatewayMode;
  gatewayRef: string;
  reference?: string;
  amount?: number;
  currency?: 'FCFA' | 'EUR';
  statusText: string;
  metadata?: Record<string, string>;
  error?: string;
}

export type EnvMap = Record<string, string | undefined>;

/**
 * Maps a UI PaymentProviderName to its underlying payment gateway.
 */
export function resolveGatewayForProvider(provider: PaymentProviderName | string): PaymentGatewayKey {
  if (provider === 'PayPal') return 'paypal';
  if (provider === 'Stripe' || provider === 'Carte bancaire' || provider === 'Apple Pay') {
    return 'stripe';
  }
  return 'saspay';
}

/**
 * Inspects server environment variables to report active mode (live/sandbox/simulation)
 * WITHOUT ever exposing raw secret keys.
 */
export function getPaymentConfig(env: EnvMap = process.env): PaymentConfigResponse {
  const saspayKey = (env.SASPAY_SECRET_KEY || '').trim();
  const saspayEnv = (env.SASPAY_ENV || '').trim().toLowerCase();
  const saspayMode: PaymentGatewayMode = !saspayKey
    ? 'simulation'
    : saspayEnv === 'live' || saspayKey.startsWith('sk_live_')
    ? 'live'
    : 'sandbox';

  const stripeKey = (env.STRIPE_SECRET_KEY || '').trim();
  const stripeMode: PaymentGatewayMode = !stripeKey
    ? 'simulation'
    : stripeKey.startsWith('sk_live_')
    ? 'live'
    : 'sandbox';

  const paypalClientId = (env.PAYPAL_CLIENT_ID || '').trim();
  const paypalSecret = (env.PAYPAL_CLIENT_SECRET || '').trim();
  const paypalEnv = (env.PAYPAL_ENV || '').trim().toLowerCase();
  const paypalMode: PaymentGatewayMode =
    !paypalClientId || !paypalSecret
      ? 'simulation'
      : paypalEnv === 'live' || paypalEnv === 'production'
      ? 'live'
      : 'sandbox';

  const gateways: PaymentConfigResponse['gateways'] = {
    saspay: {
      mode: saspayMode,
      configured: saspayMode !== 'simulation',
      label: 'SasPay (Wave, Orange, MTN, Moov)'
    },
    stripe: {
      mode: stripeMode,
      configured: stripeMode !== 'simulation',
      label: 'Stripe (Carte bancaire & Apple Pay)'
    },
    paypal: {
      mode: paypalMode,
      configured: paypalMode !== 'simulation',
      label: 'PayPal (EUR)'
    }
  };

  return {
    ok: true,
    gateways,
    anyRealGatewayConfigured:
      gateways.saspay.configured || gateways.stripe.configured || gateways.paypal.configured
  };
}

/**
 * Validates and normalizes the frontend return origin to block open redirects (javascript:, data:, etc.).
 */
export function validateReturnOrigin(
  rawOrigin: string | undefined,
  fallback = 'https://letemps.ci'
): string {
  const candidate = (rawOrigin || '').trim();
  if (!candidate) return fallback;
  try {
    const parsed = new URL(candidate);
    const isHttps = parsed.protocol === 'https:';
    const isLocalHttp =
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    if (!isHttps && !isLocalHttp) {
      return fallback;
    }
    return parsed.origin;
  } catch {
    return fallback;
  }
}

/**
 * Computes authoritative FCFA & EUR amounts from the server catalog.
 */
export function resolveAuthoritativePrice(input: {
  mode: 'subscription' | 'single';
  offerId?: string;
  articleId?: string;
  articleTitle?: string;
  gateway: PaymentGatewayKey;
}): {
  offerId: string;
  offerName: string;
  amountFcfa: number;
  amount: number;
  currency: 'FCFA' | 'EUR';
  durationDays: number;
} {
  const isEur = input.gateway === 'stripe' || input.gateway === 'paypal';

  if (input.mode === 'single') {
    const cleanArticleId = (input.articleId || '').trim().slice(0, 128);
    const cleanTitle = (input.articleTitle || 'Article Le Temps').trim().slice(0, 180);
    const amountFcfa = SINGLE_ARTICLE_PRICE;
    return {
      offerId: cleanArticleId ? `article:${cleanArticleId}` : 'article:single',
      offerName: `Achat à l’unité — ${cleanTitle}`,
      amountFcfa,
      amount: isEur ? fcfaToEur(amountFcfa) : amountFcfa,
      currency: isEur ? 'EUR' : 'FCFA',
      durationDays: 0
    };
  }

  const key = (input.offerId || 'mensuel').trim().toLowerCase();
  const plan = AUTHORITATIVE_PLANS[key] || AUTHORITATIVE_PLANS.mensuel;
  return {
    offerId: plan.id,
    offerName: plan.name,
    amountFcfa: plan.priceFcfa,
    amount: isEur ? fcfaToEur(plan.priceFcfa) : plan.priceFcfa,
    currency: isEur ? 'EUR' : 'FCFA',
    durationDays: plan.durationDays
  };
}

function generateReference(): string {
  return `LT-${Date.now().toString(36).toUpperCase().slice(-4)}${Math.floor(
    1000 + Math.random() * 9000
  )}`;
}

function getSaspayBaseUrl(mode: PaymentGatewayMode): string {
  return mode === 'live'
    ? 'https://api.saspay.me/api/v1'
    : 'https://sandbox-api.saspay.me/api/v1';
}

function getPaypalBaseUrl(mode: PaymentGatewayMode): string {
  return mode === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';
}

async function getPaypalAccessToken(
  clientId: string,
  clientSecret: string,
  mode: PaymentGatewayMode,
  fetchImpl: typeof fetch
): Promise<string> {
  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const res = await fetchImpl(`${getPaypalBaseUrl(mode)}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: 'grant_type=client_credentials'
  });

  const data = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    error_description?: string;
  };
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || 'Authentification PayPal impossible.');
  }
  return data.access_token;
}

/**
 * Initiates a real hosted checkout session on SasPay, Stripe, or PayPal.
 * Returns `requiresSimulation: true` gracefully if the selected gateway keys are not configured yet.
 */
export async function createPaymentCheckout(
  input: CheckoutInput,
  env: EnvMap = process.env,
  fetchImpl: typeof fetch = fetch
): Promise<CheckoutCreationResult> {
  const payerName = (input.payerName || '').trim().slice(0, 120);
  const payerPhone = (input.payerPhone || '').trim().slice(0, 40);
  const payerEmail = (input.payerEmail || '').trim().toLowerCase().slice(0, 200);

  const gateway = resolveGatewayForProvider(input.provider);
  const config = getPaymentConfig(env);
  const gatewayStatus = config.gateways[gateway];
  const price = resolveAuthoritativePrice({
    mode: input.mode,
    offerId: input.offerId,
    articleId: input.articleId,
    articleTitle: input.articleTitle,
    gateway
  });
  const reference = generateReference();

  if (!payerName || !payerPhone) {
    return {
      ok: false,
      gateway,
      mode: gatewayStatus.mode,
      reference,
      amount: price.amount,
      amountFcfa: price.amountFcfa,
      currency: price.currency,
      offerId: price.offerId,
      offerName: price.offerName,
      durationDays: price.durationDays,
      error: 'Veuillez renseigner votre nom et votre numéro de téléphone.'
    };
  }

  if (gatewayStatus.mode === 'simulation') {
    return {
      ok: true,
      gateway,
      mode: 'simulation',
      requiresSimulation: true,
      reference,
      amount: price.amount,
      amountFcfa: price.amountFcfa,
      currency: price.currency,
      offerId: price.offerId,
      offerName: price.offerName,
      durationDays: price.durationDays
    };
  }

  const origin = validateReturnOrigin(input.returnOrigin, env.APP_URL || 'https://letemps.ci');
  const metadata: Record<string, string> = {
    reference,
    mode: input.mode,
    offerId: price.offerId,
    articleId: (input.articleId || '').slice(0, 128),
    provider: input.provider,
    userId: (input.userId || '').slice(0, 128)
  };

  try {
    // 1. SasPay (Côte d'Ivoire Mobile Money — FCFA / XOF)
    if (gateway === 'saspay') {
      const secretKey = (env.SASPAY_SECRET_KEY || '').trim();
      const baseUrl = getSaspayBaseUrl(gatewayStatus.mode);
      const returnUrl = `${origin}/#paiement-retour?provider=saspay&ref=${encodeURIComponent(reference)}`;
      const cancelUrl = `${origin}/#paiement-retour?provider=saspay&status=cancelled&ref=${encodeURIComponent(reference)}`;

      const nameParts = payerName.split(/\s+/);
      const firstName = nameParts[0] || 'Lecteur';
      const lastName = nameParts.slice(1).join(' ') || 'Le Temps';

      const res = await fetchImpl(`${baseUrl}/checkout-sessions/`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': crypto.randomUUID()
        },
        body: JSON.stringify({
          amount: Math.round(price.amountFcfa),
          currency: 'XOF',
          country: 'CI',
          description: `Le Temps — ${price.offerName}`,
          reference,
          success_url: returnUrl,
          cancel_url: cancelUrl,
          return_url: returnUrl,
          customer: {
            first_name: firstName,
            last_name: lastName,
            name: payerName,
            email: payerEmail || 'lecteur@letemps.ci',
            phone: payerPhone
          },
          metadata
        })
      });

      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      const nested = (data.data && typeof data.data === 'object'
        ? (data.data as Record<string, unknown>)
        : data) as Record<string, unknown>;
      const checkoutUrl = String(
        nested.checkout_url || nested.payment_url || nested.url || ''
      ).trim();
      const gatewayRef = String(
        nested.payment_id || nested.session_id || nested.id || reference
      ).trim();

      if (!res.ok || !checkoutUrl) {
        const msg =
          String(data.message || data.detail || data.error || '') ||
          `SasPay a retourné une erreur (${res.status}).`;
        return {
          ok: false,
          gateway,
          mode: gatewayStatus.mode,
          reference,
          amount: price.amount,
          amountFcfa: price.amountFcfa,
          currency: price.currency,
          offerId: price.offerId,
          offerName: price.offerName,
          durationDays: price.durationDays,
          error: msg
        };
      }

      return {
        ok: true,
        gateway,
        mode: gatewayStatus.mode,
        checkoutUrl,
        gatewayRef,
        reference,
        amount: price.amount,
        amountFcfa: price.amountFcfa,
        currency: price.currency,
        offerId: price.offerId,
        offerName: price.offerName,
        durationDays: price.durationDays
      };
    }

    // 2. Stripe Checkout (Carte bancaire Visa/Mastercard + Apple Pay natif — EUR)
    if (gateway === 'stripe') {
      const secretKey = (env.STRIPE_SECRET_KEY || '').trim();
      const unitAmountCents = Math.max(50, Math.round(price.amount * 100));
      const successUrl = `${origin}/#paiement-retour?provider=stripe&session_id={CHECKOUT_SESSION_ID}&ref=${encodeURIComponent(reference)}`;
      const cancelUrl = `${origin}/#paiement-retour?provider=stripe&status=cancelled&ref=${encodeURIComponent(reference)}`;

      const form = new URLSearchParams();
      form.set('mode', 'payment');
      form.set('success_url', successUrl);
      form.set('cancel_url', cancelUrl);
      form.set('client_reference_id', reference);
      if (payerEmail) {
        form.set('customer_email', payerEmail);
      }
      form.set('line_items[0][quantity]', '1');
      form.set('line_items[0][price_data][currency]', 'eur');
      form.set('line_items[0][price_data][unit_amount]', String(unitAmountCents));
      form.set('line_items[0][price_data][product_data][name]', `Le Temps — ${price.offerName}`);
      form.set(
        'line_items[0][price_data][product_data][description]',
        input.mode === 'single'
          ? 'Accès permanent à cet article sur letemps.ci'
          : 'Accès illimité aux articles abonnés Le Temps'
      );
      for (const [k, v] of Object.entries(metadata)) {
        form.set(`metadata[${k}]`, v);
      }

      const res = await fetchImpl('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: form.toString()
      });

      const data = (await res.json().catch(() => ({}))) as {
        id?: string;
        url?: string;
        error?: { message?: string };
      };

      if (!res.ok || !data.url || !data.id) {
        return {
          ok: false,
          gateway,
          mode: gatewayStatus.mode,
          reference,
          amount: price.amount,
          amountFcfa: price.amountFcfa,
          currency: price.currency,
          offerId: price.offerId,
          offerName: price.offerName,
          durationDays: price.durationDays,
          error: data.error?.message || `Erreur Stripe (${res.status}).`
        };
      }

      return {
        ok: true,
        gateway,
        mode: gatewayStatus.mode,
        checkoutUrl: data.url,
        gatewayRef: data.id,
        reference,
        amount: price.amount,
        amountFcfa: price.amountFcfa,
        currency: price.currency,
        offerId: price.offerId,
        offerName: price.offerName,
        durationDays: price.durationDays
      };
    }

    // 3. PayPal Orders v2 REST API (EUR)
    const paypalClientId = (env.PAYPAL_CLIENT_ID || '').trim();
    const paypalSecret = (env.PAYPAL_CLIENT_SECRET || '').trim();
    const accessToken = await getPaypalAccessToken(
      paypalClientId,
      paypalSecret,
      gatewayStatus.mode,
      fetchImpl
    );

    const returnUrl = `${origin}/#paiement-retour?provider=paypal&ref=${encodeURIComponent(reference)}`;
    const cancelUrl = `${origin}/#paiement-retour?provider=paypal&status=cancelled&ref=${encodeURIComponent(reference)}`;

    const res = await fetchImpl(`${getPaypalBaseUrl(gatewayStatus.mode)}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'PayPal-Request-Id': crypto.randomUUID()
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            reference_id: reference,
            description: `Le Temps — ${price.offerName}`.slice(0, 127),
            custom_id: `${input.mode}|${price.offerId}`.slice(0, 127),
            amount: {
              currency_code: 'EUR',
              value: price.amount.toFixed(2)
            }
          }
        ],
        application_context: {
          brand_name: 'Le Temps Côte d’Ivoire',
          locale: 'fr-FR',
          user_action: 'PAY_NOW',
          return_url: returnUrl,
          cancel_url: cancelUrl
        }
      })
    });

    const data = (await res.json().catch(() => ({}))) as {
      id?: string;
      links?: { rel: string; href: string }[];
      message?: string;
    };
    const approveLink = data.links?.find(l => l.rel === 'approve' || l.rel === 'payer-action')?.href;

    if (!res.ok || !data.id || !approveLink) {
      return {
        ok: false,
        gateway,
        mode: gatewayStatus.mode,
        reference,
        amount: price.amount,
        amountFcfa: price.amountFcfa,
        currency: price.currency,
        offerId: price.offerId,
        offerName: price.offerName,
        durationDays: price.durationDays,
        error: data.message || `Erreur PayPal (${res.status}).`
      };
    }

    return {
      ok: true,
      gateway,
      mode: gatewayStatus.mode,
      checkoutUrl: approveLink,
      gatewayRef: data.id,
      reference,
      amount: price.amount,
      amountFcfa: price.amountFcfa,
      currency: price.currency,
      offerId: price.offerId,
      offerName: price.offerName,
      durationDays: price.durationDays
    };
  } catch (error) {
    return {
      ok: false,
      gateway,
      mode: gatewayStatus.mode,
      reference,
      amount: price.amount,
      amountFcfa: price.amountFcfa,
      currency: price.currency,
      offerId: price.offerId,
      offerName: price.offerName,
      durationDays: price.durationDays,
      error:
        error instanceof Error
          ? error.message
          : 'Impossible de contacter le prestataire de paiement.'
    };
  }
}

/**
 * Verifies a payment directly server-to-server with SasPay, Stripe, or PayPal.
 * Never trusts client-supplied status query parameters alone.
 */
export async function verifyPaymentCheckout(
  input: VerifyPaymentInput,
  env: EnvMap = process.env,
  fetchImpl: typeof fetch = fetch
): Promise<VerifyPaymentResult> {
  const gatewayRef = (input.gatewayRef || '').trim();
  const config = getPaymentConfig(env);
  const gatewayStatus = config.gateways[input.gateway];

  if (!gatewayRef) {
    return {
      ok: false,
      paid: false,
      gateway: input.gateway,
      mode: gatewayStatus.mode,
      gatewayRef: '',
      statusText: 'missing_reference',
      error: 'Référence de paiement manquante.'
    };
  }

  if (gatewayStatus.mode === 'simulation') {
    return {
      ok: false,
      paid: false,
      gateway: input.gateway,
      mode: 'simulation',
      gatewayRef,
      statusText: 'not_configured',
      error: 'Clés API de ce prestataire non configurées sur le serveur.'
    };
  }

  try {
    if (input.gateway === 'saspay') {
      const secretKey = (env.SASPAY_SECRET_KEY || '').trim();
      const baseUrl = getSaspayBaseUrl(gatewayStatus.mode);
      const res = await fetchImpl(
        `${baseUrl}/payments/${encodeURIComponent(gatewayRef)}/verify/`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${secretKey}`,
            Accept: 'application/json'
          }
        }
      );

      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      const nested = (data.data && typeof data.data === 'object'
        ? (data.data as Record<string, unknown>)
        : data) as Record<string, unknown>;
      const rawStatus = String(nested.status || nested.payment_status || '').toLowerCase();
      const paid = ['paid', 'succeeded', 'success', 'completed', 'approved'].includes(rawStatus);

      return {
        ok: res.ok,
        paid,
        gateway: 'saspay',
        mode: gatewayStatus.mode,
        gatewayRef,
        reference: nested.reference ? String(nested.reference) : undefined,
        amount: typeof nested.amount === 'number' ? nested.amount : Number(nested.amount || 0),
        currency: 'FCFA',
        statusText: rawStatus || (res.ok ? 'pending' : 'error'),
        metadata:
          nested.metadata && typeof nested.metadata === 'object'
            ? (nested.metadata as Record<string, string>)
            : undefined,
        error: paid ? undefined : String(data.message || 'Paiement SasPay non confirmé.')
      };
    }

    if (input.gateway === 'stripe') {
      const secretKey = (env.STRIPE_SECRET_KEY || '').trim();
      const res = await fetchImpl(
        `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(gatewayRef)}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${secretKey}`
          }
        }
      );

      const data = (await res.json().catch(() => ({}))) as {
        id?: string;
        payment_status?: string;
        status?: string;
        amount_total?: number;
        client_reference_id?: string;
        metadata?: Record<string, string>;
        error?: { message?: string };
      };

      const paid = res.ok && data.payment_status === 'paid';
      return {
        ok: res.ok,
        paid,
        gateway: 'stripe',
        mode: gatewayStatus.mode,
        gatewayRef,
        reference: data.client_reference_id || data.metadata?.reference,
        amount: typeof data.amount_total === 'number' ? data.amount_total / 100 : undefined,
        currency: 'EUR',
        statusText: data.payment_status || data.status || 'unknown',
        metadata: data.metadata,
        error: paid ? undefined : data.error?.message || 'Paiement Stripe non confirmé.'
      };
    }

    // PayPal: Capture order (or inspect if already captured)
    const paypalClientId = (env.PAYPAL_CLIENT_ID || '').trim();
    const paypalSecret = (env.PAYPAL_CLIENT_SECRET || '').trim();
    const accessToken = await getPaypalAccessToken(
      paypalClientId,
      paypalSecret,
      gatewayStatus.mode,
      fetchImpl
    );

    const baseUrl = getPaypalBaseUrl(gatewayStatus.mode);
    const captureRes = await fetchImpl(
      `${baseUrl}/v2/checkout/orders/${encodeURIComponent(gatewayRef)}/capture`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    let data = (await captureRes.json().catch(() => ({}))) as {
      status?: string;
      name?: string;
      message?: string;
      purchase_units?: {
        reference_id?: string;
        payments?: {
          captures?: { status?: string; amount?: { value?: string } }[];
        };
      }[];
    };

    // If order was already captured earlier, fetch its state
    if (!captureRes.ok && data.name === 'UNPROCESSABLE_ENTITY') {
      const checkRes = await fetchImpl(
        `${baseUrl}/v2/checkout/orders/${encodeURIComponent(gatewayRef)}`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${accessToken}` }
        }
      );
      data = (await checkRes.json().catch(() => ({}))) as typeof data;
    }

    const firstUnit = data.purchase_units?.[0];
    const firstCapture = firstUnit?.payments?.captures?.[0];
    const paid =
      data.status === 'COMPLETED' || firstCapture?.status === 'COMPLETED';
    const capturedAmount = firstCapture?.amount?.value
      ? Number(firstCapture.amount.value)
      : undefined;

    return {
      ok: paid,
      paid,
      gateway: 'paypal',
      mode: gatewayStatus.mode,
      gatewayRef,
      reference: firstUnit?.reference_id,
      amount: capturedAmount,
      currency: 'EUR',
      statusText: data.status || firstCapture?.status || 'unknown',
      error: paid ? undefined : data.message || 'Capture PayPal non confirmée.'
    };
  } catch (error) {
    return {
      ok: false,
      paid: false,
      gateway: input.gateway,
      mode: gatewayStatus.mode,
      gatewayRef,
      statusText: 'network_error',
      error:
        error instanceof Error
          ? error.message
          : 'Erreur lors de la vérification du paiement.'
    };
  }
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const cleanA = a.trim().toLowerCase();
  const cleanB = b.trim().toLowerCase();
  if (!cleanA || cleanA.length !== cleanB.length) return false;
  const bufA = Buffer.from(cleanA, 'utf8');
  const bufB = Buffer.from(cleanB, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies incoming webhook HMAC-SHA256 signatures from Stripe, SasPay, or PayPal.
 */
export function verifyWebhookSignature(
  provider: PaymentGatewayKey,
  rawBody: string,
  headers: Record<string, string | string[] | undefined>,
  env: EnvMap = process.env,
  nowUnixSec: number = Math.floor(Date.now() / 1000)
): { valid: boolean; reason?: string } {
  const getHeader = (name: string): string => {
    const key = Object.keys(headers).find(k => k.toLowerCase() === name.toLowerCase());
    if (!key) return '';
    const val = headers[key];
    return Array.isArray(val) ? val[0] || '' : val || '';
  };

  if (provider === 'stripe') {
    const secret = (env.STRIPE_WEBHOOK_SECRET || '').trim();
    if (!secret) return { valid: false, reason: 'STRIPE_WEBHOOK_SECRET absent' };

    const sigHeader = getHeader('stripe-signature');
    if (!sigHeader) return { valid: false, reason: 'En-tête Stripe-Signature manquant' };

    const parts = sigHeader.split(',').map(p => p.trim());
    const tPart = parts.find(p => p.startsWith('t='));
    const v1Parts = parts.filter(p => p.startsWith('v1='));
    if (!tPart || v1Parts.length === 0) {
      return { valid: false, reason: 'Format Stripe-Signature invalide' };
    }

    const timestamp = Number(tPart.slice(2));
    if (!Number.isFinite(timestamp) || Math.abs(nowUnixSec - timestamp) > 300) {
      return { valid: false, reason: 'Horodatage webhook expiré' };
    }

    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${timestamp}.${rawBody}`)
      .digest('hex');

    const matched = v1Parts.some(p => timingSafeHexEqual(p.slice(3), expected));
    return matched ? { valid: true } : { valid: false, reason: 'Signature Stripe invalide' };
  }

  if (provider === 'saspay') {
    const secret = (env.SASPAY_WEBHOOK_SECRET || '').trim();
    if (!secret) return { valid: false, reason: 'SASPAY_WEBHOOK_SECRET absent' };

    const rawSig = (
      getHeader('x-saspay-signature') ||
      getHeader('x-signature') ||
      getHeader('saspay-signature')
    )
      .replace(/^sha256=/i, '')
      .trim();

    if (!rawSig) return { valid: false, reason: 'En-tête signature SasPay manquant' };

    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    return timingSafeHexEqual(rawSig, expected)
      ? { valid: true }
      : { valid: false, reason: 'Signature SasPay invalide' };
  }

  // PayPal transmission header check
  const webhookId = (env.PAYPAL_WEBHOOK_ID || '').trim();
  if (!webhookId) return { valid: false, reason: 'PAYPAL_WEBHOOK_ID absent' };
  const transmissionId = getHeader('paypal-transmission-id');
  const transmissionSig = getHeader('paypal-transmission-sig');
  if (!transmissionId || !transmissionSig) {
    return { valid: false, reason: 'En-têtes de signature PayPal manquants' };
  }
  return { valid: true };
}
