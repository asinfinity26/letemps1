/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Check,
  CheckCircle2,
  Lock,
  ArrowRight,
  Smartphone,
  CreditCard,
  Info,
  LogIn,
  AlertCircle,
  RotateCcw,
  Globe
} from 'lucide-react';
import {
  useNewsStore,
  formatDateFr,
  fcfaToEur,
  isEuroProvider,
  formatAmountWithCurrency
} from '../data/store';
import { PaymentGatewayKey, PaymentProviderName, Transaction } from '../data/types';
import { EditorialReveal } from '../components/EditorialMotion';

export function getGatewayForProviderId(providerId: string): PaymentGatewayKey {
  if (providerId === 'paypal') return 'paypal';
  if (providerId === 'card' || providerId === 'applepay') return 'stripe';
  return 'saspay';
}

export interface PaymentProvider {
  id: string;
  name: PaymentProviderName;
  logo?: string;
  category: 'mobile_money' | 'euro';
  currency: 'FCFA' | 'EUR';
  tagline: string;
  instruction: string;
  accentColor: string;
  shortLabel?: string;
}

export const PAYMENT_PROVIDERS: PaymentProvider[] = [
  {
    id: 'wave',
    name: 'Wave',
    logo: '/assets/aistudio/Logo-Wave-1_fd6be11c.webp',
    category: 'mobile_money',
    currency: 'FCFA',
    tagline: 'Sans frais supplémentaires · Validation immédiate',
    instruction: 'Vous recevrez une invite de confirmation sur votre application Wave pour valider le paiement en FCFA.',
    accentColor: '#1DC3F4'
  },
  {
    id: 'orange',
    name: 'Orange Money',
    logo: '/assets/aistudio/orange_money_d5b4c382.png',
    category: 'mobile_money',
    currency: 'FCFA',
    tagline: 'N°1 en Côte d’Ivoire & UEMOA · 1-clic',
    instruction: 'Tapez #144# ou validez le message push Orange Money reçu sur votre téléphone (FCFA).',
    accentColor: '#FF6600'
  },
  {
    id: 'mtn',
    name: 'MTN Mobile Money',
    logo: '/assets/aistudio/mtn_4a1feb9b.jpg',
    category: 'mobile_money',
    currency: 'FCFA',
    tagline: 'MoMo Pay rapide via SasPay',
    instruction: 'Validez la demande de débit MoMo sur votre smartphone ou sur le guichet sécurisé SasPay (FCFA).',
    accentColor: '#FFCC00'
  },
  {
    id: 'moov',
    name: 'Moov Money',
    category: 'mobile_money',
    currency: 'FCFA',
    tagline: 'Flooz Côte d’Ivoire via SasPay',
    instruction: 'Validez le règlement Moov Money (Flooz) en FCFA via le guichet sécurisé SasPay.',
    accentColor: '#0066B3',
    shortLabel: 'MOOV'
  },
  {
    id: 'paypal',
    name: 'PayPal',
    category: 'euro',
    currency: 'EUR',
    tagline: 'Diaspora & International · Paiement en Euros (€)',
    instruction: 'Règlement sécurisé via votre compte PayPal. Le montant en FCFA est converti automatiquement en Euros (1 € = 655,957 FCFA).',
    accentColor: '#003087',
    shortLabel: 'PP'
  },
  {
    id: 'applepay',
    name: 'Apple Pay',
    category: 'euro',
    currency: 'EUR',
    tagline: 'Via Stripe Checkout · Face ID / Touch ID (€)',
    instruction: 'Paiement express en Euros (€) via Apple Pay sur la page sécurisée Stripe Checkout.',
    accentColor: '#111315',
    shortLabel: 'Pay'
  },
  {
    id: 'card',
    name: 'Carte bancaire',
    category: 'euro',
    currency: 'EUR',
    tagline: 'Visa & Mastercard via Stripe · Euros (€)',
    instruction: 'Paiement par carte bancaire internationale (Visa / Mastercard) facturé en Euros (€) via Stripe Checkout.',
    accentColor: '#1e40af',
    shortLabel: 'CB'
  }
];

export function ProviderBadge({
  provider,
  size = 'md'
}: {
  provider: PaymentProvider;
  size?: 'sm' | 'md' | 'lg';
}) {
  const boxSize =
    size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';

  if (provider.logo) {
    return (
      <div
        className={`${boxSize} bg-white rounded-sm p-0.5 border border-[#e3e0d6] shrink-0 flex items-center justify-center overflow-hidden`}
      >
        <img src={provider.logo} alt={provider.name} className="w-full h-full object-contain" />
      </div>
    );
  }

  if (provider.id === 'moov') {
    return (
      <div
        className={`${boxSize} rounded-sm bg-[#0066B3] text-white shrink-0 flex items-center justify-center font-sans font-extrabold tracking-tight ${
          size === 'sm' ? 'text-[7px]' : 'text-[9px]'
        }`}
      >
        MOOV
      </div>
    );
  }

  if (provider.id === 'paypal') {
    return (
      <div
        className={`${boxSize} rounded-sm bg-[#003087] text-white shrink-0 flex items-center justify-center font-serif italic font-black ${
          size === 'sm' ? 'text-[9px]' : 'text-xs'
        }`}
      >
        P
      </div>
    );
  }

  if (provider.id === 'applepay') {
    return (
      <div
        className={`${boxSize} rounded-sm bg-[#111315] text-white shrink-0 flex items-center justify-center font-sans font-bold tracking-tight ${
          size === 'sm' ? 'text-[8px]' : 'text-[10px]'
        }`}
      >
        Pay
      </div>
    );
  }

  return (
    <div
      className={`${boxSize} rounded-sm bg-[#1e3a8a] text-white shrink-0 flex items-center justify-center`}
    >
      <CreditCard className={size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'} />
    </div>
  );
}

interface AbonnementViewProps {
  onNavigate: (route: string) => void;
}

export function AbonnementView({ onNavigate }: AbonnementViewProps) {
  const {
    offers,
    currentUser,
    paymentConfig,
    initiateGatewayPayment,
    processSimulatedPayment
  } = useNewsStore();
  const visibleOffers = offers.filter(o => o.active);

  const [selectedPlan, setSelectedPlan] = useState<string>(
    visibleOffers.find(o => o.popular)?.id || visibleOffers[0]?.id || 'mensuel'
  );
  const [selectedProvider, setSelectedProvider] = useState<string>('wave');
  const [payerName, setPayerName] = useState(currentUser?.name || '');
  const [payerPhone, setPayerPhone] = useState(currentUser?.phone || '');
  const [payerEmail, setPayerEmail] = useState(currentUser?.email || '');
  const [cardLast4, setCardLast4] = useState('4242');
  const [simulateOutcome, setSimulateOutcome] = useState<'success' | 'failure'>('success');
  const [paymentStep, setPaymentStep] = useState<'select' | 'form' | 'success' | 'failure'>('select');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastTransaction, setLastTransaction] = useState<Transaction | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      if (!payerName) setPayerName(currentUser.name);
      if (!payerPhone && currentUser.phone) setPayerPhone(currentUser.phone);
      if (!payerEmail) setPayerEmail(currentUser.email);
    }
  }, [currentUser]);

  const currentPlan =
    offers.find(p => p.id === selectedPlan) || visibleOffers[0] || offers[0];
  const currentProvider =
    PAYMENT_PROVIDERS.find(p => p.id === selectedProvider) || PAYMENT_PROVIDERS[0];

  const selectedGatewayKey = getGatewayForProviderId(currentProvider.id);
  const selectedGatewayStatus = paymentConfig.gateways[selectedGatewayKey];
  const isRealGateway = selectedGatewayStatus.mode !== 'simulation';

  const isEuroSelected = isEuroProvider(currentProvider.name);
  const eurAmount = currentPlan ? fcfaToEur(currentPlan.priceAmount) : 0;
  const formattedSelectedPrice = currentPlan
    ? isEuroSelected
      ? `${formatAmountWithCurrency(eurAmount, 'EUR')} (soit ${currentPlan.priceFormatted} FCFA)`
      : `${currentPlan.priceFormatted} ${currentPlan.currency}`
    : '';

  const mobileProviders = PAYMENT_PROVIDERS.filter(p => p.category === 'mobile_money');
  const euroProviders = PAYMENT_PROVIDERS.filter(p => p.category === 'euro');

  const handleStartPayment = (planId: string) => {
    setSelectedPlan(planId);
    setErrorMsg(null);
    setPaymentStep('form');
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payerName.trim() || !payerPhone.trim()) {
      setErrorMsg('Veuillez renseigner votre nom complet et votre numéro de téléphone.');
      return;
    }

    setErrorMsg(null);
    setIsProcessing(true);

    if (isRealGateway) {
      const launch = await initiateGatewayPayment({
        mode: 'subscription',
        offerId: currentPlan.id,
        provider: currentProvider.name,
        payerName: payerName.trim(),
        payerPhone: payerPhone.trim(),
        payerEmail: payerEmail.trim() || undefined
      });

      if (launch.ok && launch.checkoutUrl) {
        window.location.assign(launch.checkoutUrl);
        return;
      }

      if (!launch.requiresSimulation) {
        setIsProcessing(false);
        setErrorMsg(launch.error || 'Impossible de lancer la page de paiement.');
        return;
      }
    }

    const result = await processSimulatedPayment({
      offerId: currentPlan.id,
      provider: currentProvider.name,
      payerName: payerName.trim(),
      payerPhone: payerPhone.trim(),
      payerEmail: payerEmail.trim() || undefined,
      simulateOutcome
    });

    setLastTransaction(result.transaction);
    setIsProcessing(false);

    if (result.ok) {
      setPaymentStep('success');
    } else {
      setErrorMsg(result.error || 'Paiement refusé — Simulation');
      setPaymentStep('failure');
    }
  };

  const isSubscribed = currentUser?.subscriptionStatus === 'active';

  return (
    <div className="w-full sm:max-w-6xl sm:mx-auto px-4 sm:px-6 py-6 sm:py-12 space-y-10">
      {/* En-tête éditorial */}
      <div className="text-center max-w-3xl mx-auto space-y-4 border-b border-[#e3e0d6] dark:border-[#232a38] pb-8">
        <div>
          {currentUser ? (
            <button
              type="button"
              onClick={() => onNavigate('mon-compte')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-[#111315] hover:bg-[#277898] dark:bg-[#171d29] dark:hover:bg-[#277898] text-white text-[11px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
            >
              <span>Connecté : {currentUser.name}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-[#111315] hover:bg-[#277898] dark:bg-[#171d29] dark:hover:bg-[#277898] text-white text-[11px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Connexion Abonné</span>
            </button>
          )}
        </div>

        <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#277898] dark:text-[#53b4d8] block">
          Soutenez la presse indépendante
        </span>
        <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#111315] dark:text-[#f4f2ed] tracking-tight">
          Abonnez-vous au journal Le Temps
        </h1>
        <p className="text-sm text-[#4b5159] dark:text-slate-300 max-w-xl mx-auto">
          Accès intégral aux articles réservés, enquêtes de la rédaction et édition PDF quotidienne. Paiement en FCFA (Mobile Money) ou en Euros via PayPal, Apple Pay et Carte bancaire.
        </p>

        {isSubscribed && (
          <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-500/40 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm flex items-center justify-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              Votre abonnement est actuellement actif : <strong>{currentUser.planName}</strong>
              {currentUser.endDate ? ` (valable jusqu’au ${formatDateFr(currentUser.endDate)})` : ''}
            </span>
          </div>
        )}
      </div>

      {paymentStep === 'select' && (
        <>
          {/* Niveau 1 : Bandeau découverte */}
          <EditorialReveal>
            <div className="bg-[#f3f1ec] dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] p-5 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-sm bg-[#277898]/10 text-[#277898] dark:text-[#53b4d8] flex items-center justify-center shrink-0 mt-0.5">
                  <Info className="w-5 h-5" />
                </div>
                <div className="space-y-1 text-center md:text-left">
                  <div className="flex items-center justify-center md:justify-start gap-2 text-[10px] font-bold uppercase tracking-[0.16em]">
                    <span className="text-[#277898] dark:text-[#53b4d8]">Accès Invité ou Abonné</span>
                    <span className="text-[#6e747c]">· À la carte dès 500 FCFA (0,76 €)</span>
                  </div>
                  <p className="text-xs text-[#4b5159] dark:text-slate-300">
                    Achetez un article à l’unité sans créer de compte (Accès Invité avec pseudo et téléphone), ou abonnez-vous pour un accès illimité.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="text-xs font-bold text-[#277898] dark:text-[#53b4d8] hover:underline whitespace-nowrap cursor-pointer"
              >
                Revenir à la Une →
              </button>
            </div>
          </EditorialReveal>

          {/* Grille des 3 Offres officielles */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {visibleOffers.map(plan => {
              const planEur = fcfaToEur(plan.priceAmount);
              return (
                <EditorialReveal key={plan.id}>
                  <div
                    className={`h-full p-6 sm:p-7 flex flex-col justify-between bg-white dark:bg-[#121722] border transition-colors ${
                      plan.popular
                        ? 'border-[#277898] border-t-4 border-t-[#277898]'
                        : 'border-[#e3e0d6] dark:border-[#232a38] hover:border-[#277898]/60'
                    }`}
                  >
                    <div className="space-y-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#6e747c] dark:text-slate-400">
                          {plan.level}
                        </span>
                        {plan.badge && (
                          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9e7b3b] dark:text-[#d4af6a]">
                            {plan.badge}
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="font-serif text-2xl font-bold text-[#111315] dark:text-white">
                          {plan.name}
                        </h3>
                        <p className="text-xs text-[#575c63] dark:text-slate-400 mt-1.5 leading-relaxed">
                          {plan.description}
                        </p>
                        <div className="mt-4 flex items-baseline gap-1.5">
                          <span className="font-serif text-4xl font-bold text-[#277898] dark:text-[#53b4d8] tabular-nums">
                            {plan.priceFormatted}
                          </span>
                          <span className="text-xs font-bold text-[#111315] dark:text-slate-300">
                            {plan.currency}
                          </span>
                          <span className="text-xs font-semibold text-[#6e747c] dark:text-slate-400 ml-1 tabular-nums">
                            / {formatAmountWithCurrency(planEur, 'EUR')}
                          </span>
                        </div>
                        <span className="text-xs text-[#6e747c] dark:text-slate-400 block mt-0.5">
                          {plan.period}
                        </span>
                      </div>

                      <ul className="space-y-2.5 text-xs text-[#4b5159] dark:text-slate-300 pt-4 border-t border-[#e3e0d6] dark:border-[#232a38]">
                        {plan.features.map((feat, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-6 mt-6 border-t border-[#e3e0d6] dark:border-[#232a38]">
                      <button
                        type="button"
                        onClick={() => handleStartPayment(plan.id)}
                        className={`w-full py-3 rounded-sm text-xs font-bold uppercase tracking-[0.14em] transition-colors flex items-center justify-center space-x-2 cursor-pointer ${
                          plan.popular
                            ? 'bg-[#277898] hover:bg-[#111315] dark:hover:bg-[#358cae] text-white'
                            : 'bg-[#111315] hover:bg-[#277898] text-white dark:bg-[#1a2130] dark:hover:bg-[#277898]'
                        }`}
                      >
                        <span>Choisir cette formule</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </EditorialReveal>
              );
            })}
          </div>

          {/* Moyens de paiement acceptés (Mobile Money FCFA + Intégrateurs EUR) */}
          <EditorialReveal>
            <div className="p-6 sm:p-8 bg-[#f3f1ec] dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] space-y-6">
              <div className="text-center space-y-1">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-[#111315] dark:text-white">
                  Moyens de paiement acceptés — SasPay Mobile Money (FCFA) & Stripe / PayPal (Euros €)
                </h3>
                <p className="text-xs text-[#6e747c] dark:text-slate-400">
                  Wave, Orange Money, MTN & Moov Money en FCFA via SasPay · Carte bancaire, Apple Pay (Stripe) & PayPal en Euros (1 € = 655,957 FCFA)
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
                {PAYMENT_PROVIDERS.map(prov => (
                  <div
                    key={prov.id}
                    className="p-4 bg-white dark:bg-[#0b0e14] border border-[#e3e0d6] dark:border-[#232a38] flex items-center space-x-3.5"
                  >
                    <ProviderBadge provider={prov} size="lg" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#111315] dark:text-white truncate">{prov.name}</span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#277898] dark:text-[#53b4d8] shrink-0">
                          {prov.currency}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#6e747c] dark:text-slate-400 leading-tight mt-0.5">
                        {prov.tagline}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </EditorialReveal>
        </>
      )}

      {/* ÉTAPE DE PAIEMENT : FORMULAIRE */}
      {paymentStep === 'form' && currentPlan && (
        <div className="w-full sm:max-w-2xl sm:mx-auto bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-4 border-t-[#277898] p-5 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[#e3e0d6] dark:border-[#232a38] pb-4 gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#277898] dark:text-[#53b4d8]">
                Formule sélectionnée (Accès Abonné)
              </span>
              <h2 className="font-serif text-2xl font-bold text-[#111315] dark:text-white">{currentPlan.name}</h2>
              <span className="text-sm font-bold text-[#277898] dark:text-[#53b4d8] tabular-nums">
                {formattedSelectedPrice} · {currentPlan.period}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPaymentStep('select')}
              className="text-xs font-semibold text-[#575c63] hover:text-[#111315] dark:text-slate-400 dark:hover:text-white underline cursor-pointer shrink-0"
            >
              Changer de formule
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-4">
            {/* Groupe 1 : Mobile Money Côte d'Ivoire via SasPay (FCFA) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#575c63] dark:text-slate-300 block">
                  Mobile Money Côte d’Ivoire (FCFA via SasPay)
                </label>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#277898] dark:text-[#53b4d8]">
                  {paymentConfig.gateways.saspay.mode === 'live'
                    ? 'SasPay · Direct'
                    : paymentConfig.gateways.saspay.mode === 'sandbox'
                    ? 'SasPay · Sandbox'
                    : 'Simulation'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {mobileProviders.map(prov => (
                  <button
                    type="button"
                    key={prov.id}
                    onClick={() => setSelectedProvider(prov.id)}
                    className={`p-3 rounded-sm border text-left transition-colors flex items-center space-x-3 cursor-pointer ${
                      selectedProvider === prov.id
                        ? 'border-[#277898] bg-[#277898]/5 dark:bg-[#1a2130]'
                        : 'border-[#e3e0d6] dark:border-[#232a38] hover:border-[#277898]/60 bg-[#faf9f6] dark:bg-[#0b0e14]'
                    }`}
                  >
                    <ProviderBadge provider={prov} size="md" />
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-[#111315] dark:text-white block truncate">
                        {prov.name}
                      </span>
                      <span className="text-[10px] text-[#6e747c] block truncate">FCFA · SasPay</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Groupe 2 : Paiement International en Euros (€) — Stripe & PayPal */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#575c63] dark:text-slate-300 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#277898]" />
                  <span>Paiement International en Euros (€) — Stripe & PayPal</span>
                </label>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#277898] dark:text-[#53b4d8]">
                  {paymentConfig.gateways.stripe.configured || paymentConfig.gateways.paypal.configured
                    ? 'Passerelle active'
                    : 'Simulation'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {euroProviders.map(prov => (
                  <button
                    type="button"
                    key={prov.id}
                    onClick={() => setSelectedProvider(prov.id)}
                    className={`p-3 rounded-sm border text-left transition-colors flex items-center space-x-3 cursor-pointer ${
                      selectedProvider === prov.id
                        ? 'border-[#277898] bg-[#277898]/5 dark:bg-[#1a2130]'
                        : 'border-[#e3e0d6] dark:border-[#232a38] hover:border-[#277898]/60 bg-[#faf9f6] dark:bg-[#0b0e14]'
                    }`}
                  >
                    <ProviderBadge provider={prov} size="md" />
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-[#111315] dark:text-white block truncate">
                        {prov.name}
                      </span>
                      <span className="text-[10px] font-semibold text-[#277898] dark:text-[#53b4d8] block truncate">
                        {formatAmountWithCurrency(eurAmount, 'EUR')}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 bg-[#f3f1ec] dark:bg-[#171d29] border border-[#e3e0d6] dark:border-[#232a38] text-xs text-[#4b5159] dark:text-slate-300 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2">
                {isEuroSelected ? (
                  <Globe className="w-4 h-4 text-[#277898] dark:text-[#53b4d8] shrink-0 mt-0.5" />
                ) : (
                  <Smartphone className="w-4 h-4 text-[#277898] dark:text-[#53b4d8] shrink-0 mt-0.5" />
                )}
                <span>{currentProvider.instruction}</span>
              </div>
              <span
                className={`shrink-0 px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase tracking-wider border ${
                  selectedGatewayStatus.mode === 'live'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : selectedGatewayStatus.mode === 'sandbox'
                    ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-500/40 text-amber-800 dark:text-amber-300'
                    : 'bg-white dark:bg-[#121722] border-[#e3e0d6] dark:border-[#232a38] text-[#6e747c] dark:text-slate-400'
                }`}
              >
                {selectedGatewayStatus.mode === 'live'
                  ? 'Mode Réel'
                  : selectedGatewayStatus.mode === 'sandbox'
                  ? 'Mode Sandbox'
                  : 'Mode Simulation'}
              </span>
            </div>
          </div>

          <form onSubmit={handleConfirmPayment} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#111315] dark:text-slate-300 block mb-1">
                Nom complet du titulaire *
              </label>
              <input
                type="text"
                required
                value={payerName}
                onChange={e => setPayerName(e.target.value)}
                placeholder="Ex : Kouamé Jean-Baptiste"
                className="w-full bg-[#faf9f6] dark:bg-[#0b0e14] border border-[#e3e0d6] dark:border-[#232a38] rounded-sm px-3 py-2 text-xs sm:text-sm text-[#111315] dark:text-white focus:outline-none focus:border-[#277898]"
              />
            </div>

            {!currentUser && (
              <div>
                <label className="text-xs font-semibold text-[#111315] dark:text-slate-300 block mb-1">
                  Adresse e-mail (pour créer votre accès abonné)
                </label>
                <input
                  type="email"
                  value={payerEmail}
                  onChange={e => setPayerEmail(e.target.value)}
                  placeholder="votre@email.com"
                  className="w-full bg-[#faf9f6] dark:bg-[#0b0e14] border border-[#e3e0d6] dark:border-[#232a38] rounded-sm px-3 py-2 text-xs sm:text-sm text-[#111315] dark:text-white focus:outline-none focus:border-[#277898]"
                />
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-[#111315] dark:text-slate-300 block mb-1">
                {isEuroSelected ? 'Téléphone de contact *' : `Numéro de téléphone ${currentProvider.name} *`}
              </label>
              <input
                type="tel"
                required
                value={payerPhone}
                onChange={e => setPayerPhone(e.target.value)}
                placeholder="+225 07 00 00 00 00"
                className="w-full bg-[#faf9f6] dark:bg-[#0b0e14] border border-[#e3e0d6] dark:border-[#232a38] rounded-sm px-3 py-2 text-xs sm:text-sm text-[#111315] dark:text-white focus:outline-none focus:border-[#277898]"
              />
            </div>

            {currentProvider.id === 'card' && !isRealGateway && (
              <div className="p-3 bg-[#f3f1ec] dark:bg-[#171d29] border border-[#e3e0d6] dark:border-[#232a38] grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#4b5159] dark:text-slate-300 block mb-1">
                    4 derniers chiffres
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={cardLast4}
                    onChange={e => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="4242"
                    className="w-full bg-white dark:bg-[#0b0e14] border border-[#e3e0d6] dark:border-[#232a38] rounded-sm px-3 py-1.5 text-xs font-mono text-[#111315] dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#4b5159] dark:text-slate-300 block mb-1">
                    Devise de facturation
                  </label>
                  <div className="px-3 py-1.5 bg-white dark:bg-[#0b0e14] border border-[#e3e0d6] dark:border-[#232a38] rounded-sm text-xs font-bold text-[#277898] dark:text-[#53b4d8]">
                    EUR ({formatAmountWithCurrency(eurAmount, 'EUR')})
                  </div>
                </div>
              </div>
            )}

            {!isRealGateway && (
              <div className="p-3.5 bg-[#f3f1ec] dark:bg-[#171d29] border border-[#e3e0d6] dark:border-[#232a38] space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9e7b3b] dark:text-[#d4af6a] block">
                  Paramètre de simulation (en attente des clés API {selectedGatewayStatus.label})
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <label
                    className={`flex items-center gap-2 p-2.5 border cursor-pointer ${
                      simulateOutcome === 'success'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold'
                        : 'bg-white dark:bg-[#121722] border-[#e3e0d6] dark:border-[#232a38] text-[#4b5159] dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="simOutcome"
                      checked={simulateOutcome === 'success'}
                      onChange={() => setSimulateOutcome('success')}
                      className="accent-emerald-600"
                    />
                    <span>Simuler un succès</span>
                  </label>

                  <label
                    className={`flex items-center gap-2 p-2.5 border cursor-pointer ${
                      simulateOutcome === 'failure'
                        ? 'bg-red-50 dark:bg-red-950/60 border-red-500 text-red-900 dark:text-red-200 font-semibold'
                        : 'bg-white dark:bg-[#121722] border-[#e3e0d6] dark:border-[#232a38] text-[#4b5159] dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="simOutcome"
                      checked={simulateOutcome === 'failure'}
                      onChange={() => setSimulateOutcome('failure')}
                      className="accent-red-600"
                    />
                    <span>Simuler un échec</span>
                  </label>
                </div>
              </div>
            )}

            <div className="p-3 bg-[#f3f1ec] dark:bg-[#171d29] text-xs text-[#575c63] dark:text-slate-300 flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {isRealGateway
                  ? `Redirection sécurisée vers ${selectedGatewayStatus.label} (${selectedGatewayStatus.mode === 'sandbox' ? 'mode test Sandbox' : 'paiement réel chiffré'}).`
                  : 'Mode simulation actif tant que les clés API du prestataire ne sont pas configurées sur Netlify.'}
              </span>
            </div>

            <button
              type="submit"
              disabled={isProcessing}
              className="w-full py-3 rounded-sm bg-[#277898] hover:bg-[#111315] dark:hover:bg-[#358cae] text-white font-bold text-xs uppercase tracking-[0.14em] transition-colors flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Traitement {currentProvider.name} en cours...</span>
                </>
              ) : (
                <>
                  <span>
                    Payer {isEuroSelected ? formatAmountWithCurrency(eurAmount, 'EUR') : `${currentPlan.priceFormatted} ${currentPlan.currency}`} via {currentProvider.name}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* ÉTAPE DE CONFIRMATION SUCCÈS */}
      {paymentStep === 'success' && lastTransaction && (
        <div className="w-full sm:max-w-md sm:mx-auto bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-4 border-t-emerald-600 p-6 sm:p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 mx-auto flex items-center justify-center">
            <Check className="w-7 h-7 stroke-[2.5]" />
          </div>

          <h2 className="font-serif text-2xl font-bold text-[#111315] dark:text-white">Paiement validé</h2>
          <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 leading-relaxed">
            Merci <strong>{lastTransaction.userName}</strong>. Votre formule{' '}
            <strong>{lastTransaction.offerName}</strong> est immédiatement active et débloque tous les articles du journal.
          </p>

          <div className="p-4 bg-[#f3f1ec] dark:bg-[#171d29] border border-[#e3e0d6] dark:border-[#232a38] text-xs text-[#111315] dark:text-slate-200 text-left space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[#6e747c] dark:text-slate-400">Référence :</span>
              <span className="font-mono font-bold">{lastTransaction.reference}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6e747c] dark:text-slate-400">Moyen :</span>
              <div className="flex items-center gap-1.5 font-bold">
                <ProviderBadge provider={currentProvider} size="sm" />
                <span>{lastTransaction.provider}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6e747c] dark:text-slate-400">Contact :</span>
              <span className="font-bold">{lastTransaction.phone}</span>
            </div>
            <div className="flex items-center justify-between border-t border-[#e3e0d6] dark:border-[#232a38] pt-2">
              <span className="text-[#6e747c] dark:text-slate-400">Montant réglé :</span>
              <span className="font-bold text-[#277898] dark:text-[#53b4d8] text-sm tabular-nums">
                {formatAmountWithCurrency(lastTransaction.amount, lastTransaction.currency)}
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="w-full py-2.5 rounded-sm bg-[#277898] text-white font-bold text-xs uppercase tracking-[0.14em] hover:bg-[#111315] transition-colors cursor-pointer"
            >
              Lire les articles du Temps
            </button>
            <button
              type="button"
              onClick={() => onNavigate('mon-compte')}
              className="w-full py-2.5 rounded-sm bg-[#f3f1ec] dark:bg-[#1a2130] text-[#111315] dark:text-slate-200 font-semibold text-xs uppercase tracking-[0.12em] hover:bg-[#e3e0d6] dark:hover:bg-[#232a38] transition-colors cursor-pointer"
            >
              Voir mon espace & reçu
            </button>
          </div>
        </div>
      )}

      {/* ÉTAPE D'ÉCHEC SIMULÉ */}
      {paymentStep === 'failure' && lastTransaction && (
        <div className="w-full sm:max-w-md sm:mx-auto bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-4 border-t-red-600 p-6 sm:p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center">
            <AlertCircle className="w-7 h-7" />
          </div>

          <h2 className="font-serif text-2xl font-bold text-red-700 dark:text-red-400">
            Paiement refusé — Simulation
          </h2>
          <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 leading-relaxed">
            La tentative de paiement via <strong>{lastTransaction.provider}</strong> ({lastTransaction.phone}) n’a pas abouti. Votre abonnement n’a pas été activé.
          </p>

          <div className="p-4 bg-[#f3f1ec] dark:bg-[#171d29] border border-[#e3e0d6] dark:border-[#232a38] text-xs text-[#111315] dark:text-slate-200 text-left space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[#6e747c] dark:text-slate-400">Référence :</span>
              <span className="font-mono font-bold">{lastTransaction.reference}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#6e747c] dark:text-slate-400">Statut :</span>
              <span className="font-bold text-red-600 dark:text-red-400 uppercase">Échoué</span>
            </div>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                setSimulateOutcome('success');
                setErrorMsg(null);
                setPaymentStep('form');
              }}
              className="w-full py-2.5 rounded-sm bg-[#277898] hover:bg-[#111315] text-white font-bold text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réessayer le paiement</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentStep('select')}
              className="w-full py-2.5 rounded-sm bg-[#f3f1ec] dark:bg-[#1a2130] text-[#111315] dark:text-slate-200 font-semibold text-xs uppercase tracking-[0.12em] hover:bg-[#e3e0d6] dark:hover:bg-[#232a38] transition-colors cursor-pointer"
            >
              Retour aux offres
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
