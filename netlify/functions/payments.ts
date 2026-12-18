/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  createPaymentCheckout,
  getPaymentConfig,
  verifyPaymentCheckout,
  verifyWebhookSignature
} from '../../src/server/paymentEngine';
import type { PaymentGatewayKey, PaymentProviderName } from '../../src/data/types';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function extractSubpath(urlString: string): string {
  try {
    const pathname = new URL(urlString).pathname;
    if (pathname.startsWith('/api/payments')) {
      return pathname.slice('/api/payments'.length) || '/';
    }
    if (pathname.startsWith('/.netlify/functions/payments')) {
      return pathname.slice('/.netlify/functions/payments'.length) || '/';
    }
    return pathname;
  } catch {
    return '/';
  }
}

export default async function handler(req: Request): Promise<Response> {
  const subpath = extractSubpath(req.url).replace(/\/+$/, '') || '/';
  const method = req.method.toUpperCase();

  try {
    // 1. GET /api/payments/config
    if (method === 'GET' && (subpath === '/config' || subpath === '/')) {
      return jsonResponse(getPaymentConfig(process.env), 200);
    }

    // 2. POST /api/payments/create-checkout
    if (method === 'POST' && subpath === '/create-checkout') {
      const payload = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      const reqOrigin = req.headers.get('origin') || undefined;
      const result = await createPaymentCheckout(
        {
          mode: payload.mode === 'single' ? 'single' : 'subscription',
          provider: String(payload.provider || 'Wave') as PaymentProviderName,
          offerId: payload.offerId ? String(payload.offerId) : undefined,
          articleId: payload.articleId ? String(payload.articleId) : undefined,
          articleTitle: payload.articleTitle ? String(payload.articleTitle) : undefined,
          payerName: String(payload.payerName || ''),
          payerEmail: payload.payerEmail ? String(payload.payerEmail) : undefined,
          payerPhone: String(payload.payerPhone || ''),
          userId: payload.userId ? String(payload.userId) : undefined,
          guestToken: payload.guestToken ? String(payload.guestToken) : undefined,
          returnOrigin: payload.returnOrigin ? String(payload.returnOrigin) : reqOrigin
        },
        process.env
      );
      return jsonResponse(result, result.ok ? 200 : 400);
    }

    // 3. POST /api/payments/verify
    if (method === 'POST' && subpath === '/verify') {
      const payload = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      const rawGateway = String(payload.gateway || payload.provider || '').toLowerCase();
      if (!['saspay', 'stripe', 'paypal'].includes(rawGateway)) {
        return jsonResponse({ ok: false, paid: false, error: 'Prestataire invalide.' }, 400);
      }
      const gatewayRef = String(
        payload.gatewayRef || payload.sessionId || payload.paymentId || payload.token || ''
      ).trim();
      const result = await verifyPaymentCheckout(
        { gateway: rawGateway as PaymentGatewayKey, gatewayRef },
        process.env
      );
      return jsonResponse(result, result.ok ? 200 : 400);
    }

    // 4. POST /api/payments/webhook/:provider
    if (method === 'POST' && subpath.startsWith('/webhook/')) {
      const providerKey = subpath.slice('/webhook/'.length).toLowerCase();
      if (!['saspay', 'stripe', 'paypal'].includes(providerKey)) {
        return jsonResponse({ ok: false, error: 'Prestataire webhook inconnu.' }, 404);
      }
      const rawBody = await req.text();
      const headerMap: Record<string, string> = {};
      req.headers.forEach((value, key) => {
        headerMap[key.toLowerCase()] = value;
      });
      const check = verifyWebhookSignature(
        providerKey as PaymentGatewayKey,
        rawBody,
        headerMap,
        process.env
      );
      if (!check.valid) {
        return jsonResponse(
          { ok: false, error: check.reason || 'Signature webhook invalide.' },
          401
        );
      }
      return jsonResponse({ ok: true, received: true, provider: providerKey }, 200);
    }

    return jsonResponse({ ok: false, error: 'Route paiement introuvable.' }, 404);
  } catch (error) {
    console.error('Netlify payment function error:', error);
    return jsonResponse(
      { ok: false, error: 'Erreur interne du service de paiement.' },
      500
    );
  }
}
