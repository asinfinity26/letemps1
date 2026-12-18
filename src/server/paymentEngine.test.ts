import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  createPaymentCheckout,
  getPaymentConfig,
  resolveAuthoritativePrice,
  resolveGatewayForProvider,
  validateReturnOrigin,
  verifyWebhookSignature
} from './paymentEngine.ts';

test('resolveGatewayForProvider routes CI Mobile Money to SasPay, Card/Apple Pay to Stripe, PayPal to PayPal', () => {
  assert.equal(resolveGatewayForProvider('Wave'), 'saspay');
  assert.equal(resolveGatewayForProvider('Orange Money'), 'saspay');
  assert.equal(resolveGatewayForProvider('MTN Mobile Money'), 'saspay');
  assert.equal(resolveGatewayForProvider('Moov Money'), 'saspay');
  assert.equal(resolveGatewayForProvider('SasPay'), 'saspay');
  assert.equal(resolveGatewayForProvider('Carte bancaire'), 'stripe');
  assert.equal(resolveGatewayForProvider('Apple Pay'), 'stripe');
  assert.equal(resolveGatewayForProvider('Stripe'), 'stripe');
  assert.equal(resolveGatewayForProvider('PayPal'), 'paypal');
});

test('getPaymentConfig detects simulation, sandbox, and live modes without exposing secrets', () => {
  const empty = getPaymentConfig({});
  assert.equal(empty.gateways.saspay.mode, 'simulation');
  assert.equal(empty.gateways.stripe.mode, 'simulation');
  assert.equal(empty.gateways.paypal.mode, 'simulation');
  assert.equal(empty.anyRealGatewayConfigured, false);

  const mixed = getPaymentConfig({
    SASPAY_SECRET_KEY: 'sk_live_secret_123',
    STRIPE_SECRET_KEY: 'sk_test_secret_456',
    PAYPAL_CLIENT_ID: 'client_id',
    PAYPAL_CLIENT_SECRET: 'client_secret',
    PAYPAL_ENV: 'live'
  });
  assert.equal(mixed.gateways.saspay.mode, 'live');
  assert.equal(mixed.gateways.stripe.mode, 'sandbox');
  assert.equal(mixed.gateways.paypal.mode, 'live');
  assert.equal(mixed.anyRealGatewayConfigured, true);
  assert.equal(JSON.stringify(mixed).includes('sk_live_secret_123'), false);
  assert.equal(JSON.stringify(mixed).includes('client_secret'), false);
});

test('resolveAuthoritativePrice enforces server-side pricing for subscriptions and single articles', () => {
  const hebdoXof = resolveAuthoritativePrice({
    mode: 'subscription',
    offerId: 'hebdo',
    gateway: 'saspay'
  });
  assert.equal(hebdoXof.amountFcfa, 1200);
  assert.equal(hebdoXof.amount, 1200);
  assert.equal(hebdoXof.currency, 'FCFA');
  assert.equal(hebdoXof.durationDays, 7);

  const mensuelEur = resolveAuthoritativePrice({
    mode: 'subscription',
    offerId: 'mensuel',
    gateway: 'stripe'
  });
  assert.equal(mensuelEur.amountFcfa, 4000);
  assert.equal(mensuelEur.currency, 'EUR');
  assert.equal(mensuelEur.amount, 6.1);

  const singlePaypal = resolveAuthoritativePrice({
    mode: 'single',
    articleId: 'art_1',
    articleTitle: 'Enquête Abidjan',
    gateway: 'paypal'
  });
  assert.equal(singlePaypal.amountFcfa, 500);
  assert.equal(singlePaypal.currency, 'EUR');
  assert.equal(singlePaypal.amount, 0.76);
});

test('validateReturnOrigin accepts https and localhost, rejects javascript: and untrusted schemes', () => {
  assert.equal(validateReturnOrigin('https://letemps.ci/abonnement'), 'https://letemps.ci');
  assert.equal(validateReturnOrigin('http://localhost:3000/test'), 'http://localhost:3000');
  assert.equal(validateReturnOrigin('javascript:alert(1)', 'https://letemps.ci'), 'https://letemps.ci');
  assert.equal(validateReturnOrigin('http://evil.example.com', 'https://letemps.ci'), 'https://letemps.ci');
});

test('createPaymentCheckout falls back cleanly to simulation mode when keys are absent', async () => {
  const res = await createPaymentCheckout(
    {
      mode: 'subscription',
      provider: 'Wave',
      offerId: 'trimestriel',
      payerName: 'Aya Kouamé',
      payerPhone: '0707001122',
      returnOrigin: 'https://letemps.ci'
    },
    {}
  );
  assert.equal(res.ok, true);
  assert.equal(res.mode, 'simulation');
  assert.equal(res.requiresSimulation, true);
  assert.equal(res.amountFcfa, 10000);
  assert.equal(res.currency, 'FCFA');
});

test('verifyWebhookSignature validates Stripe HMAC-SHA256 signatures and rejects tampered/expired payloads', () => {
  const secret = 'whsec_test_stripe_secret';
  const payload = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed' });
  const now = 1700000000;
  const sig = crypto.createHmac('sha256', secret).update(`${now}.${payload}`).digest('hex');

  const ok = verifyWebhookSignature(
    'stripe',
    payload,
    { 'stripe-signature': `t=${now},v1=${sig}` },
    { STRIPE_WEBHOOK_SECRET: secret },
    now + 20
  );
  assert.equal(ok.valid, true);

  const tampered = verifyWebhookSignature(
    'stripe',
    payload + 'x',
    { 'stripe-signature': `t=${now},v1=${sig}` },
    { STRIPE_WEBHOOK_SECRET: secret },
    now + 20
  );
  assert.equal(tampered.valid, false);

  const expired = verifyWebhookSignature(
    'stripe',
    payload,
    { 'stripe-signature': `t=${now},v1=${sig}` },
    { STRIPE_WEBHOOK_SECRET: secret },
    now + 600
  );
  assert.equal(expired.valid, false);
});

test('verifyWebhookSignature validates SasPay HMAC-SHA256 signatures', () => {
  const secret = 'saspay_whsec_test';
  const payload = JSON.stringify({ event: 'payment.succeeded', payment_id: 'pay_123' });
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');

  assert.equal(
    verifyWebhookSignature(
      'saspay',
      payload,
      { 'x-saspay-signature': `sha256=${sig}` },
      { SASPAY_WEBHOOK_SECRET: secret }
    ).valid,
    true
  );

  assert.equal(
    verifyWebhookSignature(
      'saspay',
      payload,
      { 'x-saspay-signature': 'sha256=deadbeef' },
      { SASPAY_WEBHOOK_SECRET: secret }
    ).valid,
    false
  );
});
