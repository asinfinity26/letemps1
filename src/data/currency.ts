/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PaymentProviderName } from './types';

export const SINGLE_ARTICLE_PRICE = 500;
export const EUR_TO_FCFA_RATE = 655.957;

export const EURO_PROVIDERS: PaymentProviderName[] = [
  'PayPal',
  'Apple Pay',
  'Carte bancaire',
  'Stripe'
];

export const MOBILE_MONEY_PROVIDERS: PaymentProviderName[] = [
  'Wave',
  'Orange Money',
  'MTN Mobile Money',
  'Moov Money',
  'SasPay'
];

export function isEuroProvider(provider: string): boolean {
  return EURO_PROVIDERS.includes(provider as PaymentProviderName);
}

export function fcfaToEur(amountFcfa: number): number {
  return Math.round((amountFcfa / EUR_TO_FCFA_RATE) * 100) / 100;
}

export function formatAmountWithCurrency(amount: number, currency: string): string {
  if (currency === 'EUR' || currency === '€') {
    return (
      amount.toLocaleString('fr-FR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }) + ' €'
    );
  }
  return `${Math.round(amount).toLocaleString('fr-FR')} ${currency || 'FCFA'}`;
}
