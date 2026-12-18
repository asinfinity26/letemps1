/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Lock,
  Unlock,
  Check,
  CheckCircle2,
  FileText,
  Smartphone,
  AlertCircle,
  RotateCcw,
  LogIn,
  Clock,
  Calendar,
  User,
  Globe
} from 'lucide-react';
import { Article, RUBRICS } from '../data/mockData';
import {
  SINGLE_ARTICLE_PRICE,
  calculateReadingTime,
  formatDateFr,
  fcfaToEur,
  isEuroProvider,
  formatAmountWithCurrency,
  useNewsStore
} from '../data/store';
import { PaymentProviderName, Transaction } from '../data/types';
import {
  PAYMENT_PROVIDERS,
  ProviderBadge,
  getGatewayForProviderId
} from './AbonnementView';

interface PaywallViewProps {
  article: Article;
  onBack: () => void;
  onUnlockSuccess: (articleId: string) => void;
  onNavigate: (route: string) => void;
  onRequestLogin: (articleId: string) => void;
  initialMode?: 'single' | 'monthly';
  startDirectlyAtCheckout?: boolean;
}

type PaywallPurchaseMode = 'single' | 'monthly';

export function PaywallView({
  article,
  onBack,
  onUnlockSuccess,
  onNavigate,
  onRequestLogin,
  initialMode = 'single',
  startDirectlyAtCheckout = false
}: PaywallViewProps) {
  const {
    offers,
    currentUser,
    guestAccess,
    currentRole,
    hasArticleAccess,
    paymentConfig,
    initiateGatewayPayment,
    processSimulatedPayment,
    processSingleArticlePayment
  } = useNewsStore();

  const monthlyOffer =
    offers.find(o => o.id === 'mensuel') ||
    offers.find(o => o.popular) ||
    offers[0];

  const isUnlocked = hasArticleAccess(article.id);
  const rubric = RUBRICS.find(r => r.name.toLowerCase() === article.category.toLowerCase());
  const rubricColor = rubric ? rubric.color : '#277898';

  const [purchaseMode, setPurchaseMode] = useState<PaywallPurchaseMode>(initialMode);
  const [step, setStep] = useState<'choose' | 'checkout' | 'success' | 'failure'>(
    startDirectlyAtCheckout ? 'checkout' : 'choose'
  );
  const [selectedProvider, setSelectedProvider] = useState<string>('wave');
  const [payerName, setPayerName] = useState(currentUser?.name || guestAccess?.pseudo || '');
  const [payerPhone, setPayerPhone] = useState(currentUser?.phone || guestAccess?.phone || '');
  const [payerEmail, setPayerEmail] = useState(currentUser?.email || '');
  const [simulateOutcome, setSimulateOutcome] = useState<'success' | 'failure'>('success');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastTransaction, setLastTransaction] = useState<Transaction | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      if (!payerName) setPayerName(currentUser.name);
      if (!payerPhone && currentUser.phone) setPayerPhone(currentUser.phone);
      if (!payerEmail) setPayerEmail(currentUser.email);
    } else if (guestAccess) {
      if (!payerName) setPayerName(guestAccess.pseudo);
      if (!payerPhone) setPayerPhone(guestAccess.phone);
    }
  }, [currentUser, guestAccess]);

  const currentProvider =
    PAYMENT_PROVIDERS.find(p => p.id === selectedProvider) || PAYMENT_PROVIDERS[0];

  const selectedGatewayKey = getGatewayForProviderId(currentProvider.id);
  const selectedGatewayStatus = paymentConfig.gateways[selectedGatewayKey];
  const isRealGateway = selectedGatewayStatus.mode !== 'simulation';

  const mobileProviders = PAYMENT_PROVIDERS.filter(p => p.category === 'mobile_money');
  const euroProviders = PAYMENT_PROVIDERS.filter(p => p.category === 'euro');

  const baseFcfaAmount =
    purchaseMode === 'single'
      ? SINGLE_ARTICLE_PRICE
      : monthlyOffer?.priceAmount || 4000;

  const isEuroSelected = isEuroProvider(currentProvider.name);
  const eurAmount = fcfaToEur(baseFcfaAmount);
  const singleEur = fcfaToEur(SINGLE_ARTICLE_PRICE);
  const monthlyEur = fcfaToEur(monthlyOffer?.priceAmount || 4000);

  const chosenLabel =
    purchaseMode === 'single'
      ? 'Achat à l’unité (Accès Invité sans compte)'
      : monthlyOffer?.name || 'Abonnement Mensuel';

  const chosenPriceText = isEuroSelected
    ? `${formatAmountWithCurrency(eurAmount, 'EUR')} (soit ${baseFcfaAmount.toLocaleString('fr-FR')} FCFA)`
    : `${baseFcfaAmount.toLocaleString('fr-FR')} FCFA`;

  const handleSelectOption = (mode: PaywallPurchaseMode) => {
    setPurchaseMode(mode);
    setErrorMsg(null);
    setStep('checkout');
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payerName.trim() || !payerPhone.trim()) {
      setErrorMsg(
        !currentUser && purchaseMode === 'single'
          ? 'Veuillez renseigner votre pseudo et votre numéro de téléphone.'
          : 'Veuillez renseigner votre nom complet et votre numéro de téléphone.'
      );
      return;
    }

    setErrorMsg(null);
    setIsProcessing(true);

    if (isRealGateway) {
      const launch = await initiateGatewayPayment({
        mode: purchaseMode === 'single' ? 'single' : 'subscription',
        offerId: purchaseMode === 'single' ? undefined : monthlyOffer.id,
        articleId: purchaseMode === 'single' ? article.id : undefined,
        articleTitle: purchaseMode === 'single' ? article.title : undefined,
        provider: currentProvider.name as PaymentProviderName,
        payerName: payerName.trim(),
        payerPhone: payerPhone.trim(),
        payerEmail: currentUser ? payerEmail.trim() || undefined : payerEmail.trim() || undefined
      });

      if (launch.ok && launch.checkoutUrl) {
        window.location.assign(launch.checkoutUrl);
        return;
      }

      if (!launch.requiresSimulation) {
        setIsProcessing(false);
        setErrorMsg(launch.error || 'Impossible de lancer le paiement sécurisé.');
        return;
      }
    }

    const result =
      purchaseMode === 'single'
        ? await processSingleArticlePayment({
            articleId: article.id,
            articleTitle: article.title,
            provider: currentProvider.name as PaymentProviderName,
            payerName: payerName.trim(),
            payerPhone: payerPhone.trim(),
            payerEmail: currentUser ? payerEmail.trim() || undefined : undefined,
            simulateOutcome
          })
        : await processSimulatedPayment({
            offerId: monthlyOffer.id,
            provider: currentProvider.name as PaymentProviderName,
            payerName: payerName.trim(),
            payerPhone: payerPhone.trim(),
            payerEmail: payerEmail.trim() || undefined,
            simulateOutcome
          });

    setLastTransaction(result.transaction);
    setIsProcessing(false);

    if (result.ok) {
      setStep('success');
    } else {
      setErrorMsg(result.error || 'Paiement refusé — Simulation');
      setStep('failure');
    }
  };

  const isGuestSingleCheckout = !currentUser && purchaseMode === 'single';

  return (
    <div className="w-full sm:max-w-5xl sm:mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e3e0d6] dark:border-[#232a38] pb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#575c63] dark:text-slate-300 hover:text-[#277898] dark:hover:text-[#53b4d8] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour au Temps 18h</span>
        </button>

        {currentRole === 'visiteur' && (
          <button
            type="button"
            onClick={() => onRequestLogin(article.id)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#111315] hover:bg-[#277898] dark:bg-[#171d29] dark:hover:bg-[#277898] text-white text-[11px] font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Déjà abonné ? Se connecter</span>
          </button>
        )}
      </div>

      {/* Article Aperçu */}
      <div className="bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-12">
          {article.image_url && (
            <div className="md:col-span-5 aspect-[16/10] md:aspect-auto bg-[#ece8df] dark:bg-[#171d29] relative overflow-hidden">
              <img
                src={article.image_url}
                alt={article.title}
                className="w-full h-full object-contain object-center"
              />
            </div>
          )}

          <div
            className={`${
              article.image_url ? 'md:col-span-7' : 'md:col-span-12'
            } p-5 sm:p-7 flex flex-col justify-between space-y-4`}
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
                <span className="editorial-kicker text-[#277898] dark:text-[#53b4d8]">
                  <span
                    className="w-2 h-2 rounded-xs"
                    style={{ backgroundColor: rubricColor }}
                  />
                  {article.category}
                </span>
                <span className="text-[#c8c3b8] dark:text-slate-600">·</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#9e7b3b] dark:text-[#d4af6a]">
                  <Lock className="w-3 h-3" />
                  Aperçu réservé
                </span>
              </div>

              <h1 className="font-serif text-xl sm:text-3xl font-bold text-[#111315] dark:text-[#f4f2ed] leading-snug">
                {article.title}
              </h1>

              <p className="font-serif italic text-sm sm:text-base text-[#4b5159] dark:text-slate-300 leading-relaxed border-y border-[#e3e0d6] dark:border-[#232a38] py-3">
                {article.excerpt}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-[#6e747c] dark:text-slate-400">
              {article.author?.trim() && (
                <>
                  <span className="font-semibold text-[#111315] dark:text-slate-200 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[#277898] dark:text-[#53b4d8]" />
                    {article.author}
                  </span>
                  <span>·</span>
                </>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {formatDateFr(article.published_at)}
              </span>
              <span>·</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {calculateReadingTime(article.content)} min de lecture
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Accès déjà actif */}
      {isUnlocked && step !== 'success' && (
        <div className="p-6 sm:p-8 border border-emerald-600/40 bg-emerald-50/60 dark:bg-emerald-950/30 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-400 mx-auto flex items-center justify-center">
            <Unlock className="w-5 h-5" />
          </div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#111315] dark:text-white">
            Vous avez déjà accès à l’intégralité de cet article
          </h2>
          <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 max-w-lg mx-auto">
            {currentRole === 'administrateur' || currentRole === 'redacteur'
              ? 'Votre session rédactionnelle vous donne un accès complet à tous les contenus.'
              : currentUser?.subscriptionStatus === 'active'
              ? `Votre abonnement (${currentUser.planName || 'Actif'}) est actif.`
              : guestAccess
              ? `Cet article est débloqué pour votre session invité (${guestAccess.pseudo}).`
              : 'Vous avez déjà débloqué cet article sur votre compte.'}
          </p>
          <button
            type="button"
            onClick={() => onUnlockSuccess(article.id)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-sm bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
          >
            <span>Lire l’article complet</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ÉTAPE 1 : CHOIX DE FORMULE */}
      {!isUnlocked && step === 'choose' && (
        <div className="space-y-6">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#277898] dark:text-[#53b4d8]">
              Accès éditorial · Invité ou Abonné
            </span>
            <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#111315] dark:text-[#f4f2ed] tracking-tight">
              Pour lire la suite de cet article, choisissez votre formule
            </h2>
            <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 leading-relaxed">
              {currentUser?.subscriptionStatus === 'expired'
                ? `Bonjour ${currentUser.name}, votre abonnement précédent a expiré. Débloquez uniquement cet article ou réactivez un abonnement mensuel.`
                : 'Achetez cet article à l’unité sans créer de compte (pseudo + téléphone uniquement) ou abonnez-vous pour un accès illimité.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Option 1 : Achat à l'unité (Accès Invité sans compte) */}
            <div className="p-6 sm:p-8 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] hover:border-[#277898] transition-colors flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#6e747c] dark:text-slate-400">
                  <FileText className="w-3.5 h-3.5 text-[#277898] dark:text-[#53b4d8]" />
                  Accès Invité · Sans création de compte
                </span>

                <div>
                  <h3 className="font-serif text-2xl font-bold text-[#111315] dark:text-white">
                    Achat à l’unité
                  </h3>
                  <p className="text-xs text-[#575c63] dark:text-slate-400 mt-1">
                    Payez uniquement cet article avec simplement votre pseudo et votre numéro de téléphone.
                  </p>
                </div>

                <div className="flex items-baseline gap-1.5 pt-2">
                  <span className="font-serif text-4xl font-bold text-[#277898] dark:text-[#53b4d8] tabular-nums">
                    {SINGLE_ARTICLE_PRICE.toLocaleString('fr-FR')}
                  </span>
                  <span className="text-xs font-bold text-[#111315] dark:text-slate-300">FCFA</span>
                  <span className="text-xs font-semibold text-[#6e747c] dark:text-slate-400 ml-1 tabular-nums">
                    / {formatAmountWithCurrency(singleEur, 'EUR')}
                  </span>
                </div>

                <ul className="space-y-2.5 text-xs text-[#4b5159] dark:text-slate-300 pt-4 border-t border-[#e3e0d6] dark:border-[#232a38]">
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Aucune création de compte requise (pseudo + téléphone)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Wave, Orange Money, MTN ou PayPal / Apple Pay / Carte (€)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Accès immédiat à cet article sans engagement</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleSelectOption('single')}
                className="w-full py-3 rounded-sm bg-[#111315] hover:bg-[#277898] dark:bg-[#1a2130] dark:hover:bg-[#277898] text-white text-xs font-bold uppercase tracking-[0.14em] transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Acheter à l’unité ({SINGLE_ARTICLE_PRICE} FCFA)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Option 2 : Abonnement mensuel */}
            <div className="p-6 sm:p-8 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-4 border-t-[#277898] flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#277898] dark:text-[#53b4d8]">
                    Accès Abonné · Formule complète
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9e7b3b] dark:text-[#d4af6a]">
                    Recommandé
                  </span>
                </div>

                <div>
                  <h3 className="font-serif text-2xl font-bold text-[#111315] dark:text-white">
                    {monthlyOffer?.name || 'Abonnement Mensuel'}
                  </h3>
                  <p className="text-xs text-[#575c63] dark:text-slate-400 mt-1">
                    {monthlyOffer?.description ||
                      'Accès illimité à tous les articles, enquêtes, éditions PDF et archives pendant 30 jours.'}
                  </p>
                </div>

                <div className="flex items-baseline gap-1.5 pt-2">
                  <span className="font-serif text-4xl font-bold text-[#277898] dark:text-[#53b4d8] tabular-nums">
                    {monthlyOffer?.priceFormatted || '4 000'}
                  </span>
                  <span className="text-xs font-bold text-[#111315] dark:text-slate-300">
                    {monthlyOffer?.currency || 'FCFA'}
                  </span>
                  <span className="text-xs font-semibold text-[#6e747c] dark:text-slate-400 ml-1 tabular-nums">
                    / {formatAmountWithCurrency(monthlyEur, 'EUR')}
                  </span>
                </div>

                <ul className="space-y-2.5 text-xs text-[#4b5159] dark:text-slate-300 pt-4 border-t border-[#e3e0d6] dark:border-[#232a38]">
                  {(monthlyOffer?.features || [
                    'Accès illimité à l’intégralité des articles et enquêtes',
                    'Téléchargement quotidien de l’édition PDF dès 6h',
                    'Accès complet aux archives du journal Le Temps'
                  ])
                    .slice(0, 4)
                    .map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                </ul>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => handleSelectOption('monthly')}
                  className="w-full py-3 rounded-sm bg-[#277898] hover:bg-[#111315] dark:hover:bg-[#358cae] text-white text-xs font-bold uppercase tracking-[0.14em] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Souscrire à l’abonnement mensuel</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('abonnement')}
                  className="w-full text-center text-[11px] font-semibold text-[#277898] dark:text-[#53b4d8] hover:underline cursor-pointer"
                >
                  Voir toutes les formules (Hebdo 1 200 / Mensuel 4 000 / Trimestriel 10 000) →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ÉTAPE 2 : PAIEMENT MOBILE MONEY / EUR */}
      {step === 'checkout' && (
        <div className="w-full sm:max-w-2xl sm:mx-auto bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-4 border-t-[#277898] p-5 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[#e3e0d6] dark:border-[#232a38] pb-4 gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#277898] dark:text-[#53b4d8]">
                Option sélectionnée
              </span>
              <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-white">
                {chosenLabel}
              </h2>
              <span className="text-sm font-bold text-[#277898] dark:text-[#53b4d8] tabular-nums">
                {chosenPriceText}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStep('choose')}
              className="text-xs font-semibold text-[#575c63] hover:text-[#111315] dark:text-slate-400 dark:hover:text-white underline cursor-pointer shrink-0"
            >
              Changer d’option
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#575c63] dark:text-slate-300 block">
                Mobile Money Côte d’Ivoire (FCFA via SasPay)
              </label>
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
                    <span className="text-xs font-bold text-[#111315] dark:text-white truncate">
                      {prov.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#575c63] dark:text-slate-300 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#277898]" />
                <span>Paiement International en Euros (€) — Stripe & PayPal</span>
              </label>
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
                      <span className="text-[10px] font-semibold text-[#277898] dark:text-[#53b4d8] block">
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
            {isGuestSingleCheckout && (
              <div className="p-3 bg-[#277898]/10 border border-[#277898]/30 text-xs text-[#111315] dark:text-slate-200">
                <strong>Accès Invité :</strong> aucune création de compte nécessaire. Renseignez uniquement votre pseudo et votre numéro de téléphone pour débloquer cet article.
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-[#111315] dark:text-slate-300 block mb-1">
                {isGuestSingleCheckout ? 'Votre pseudo *' : 'Nom complet *'}
              </label>
              <input
                type="text"
                required
                value={payerName}
                onChange={e => setPayerName(e.target.value)}
                placeholder={isGuestSingleCheckout ? 'Ex : LecteurAbidjan' : 'Ex : Kouamé Jean-Baptiste'}
                className="w-full bg-[#faf9f6] dark:bg-[#0b0e14] border border-[#e3e0d6] dark:border-[#232a38] rounded-sm px-3 py-2 text-xs sm:text-sm text-[#111315] dark:text-white focus:outline-none focus:border-[#277898]"
              />
            </div>

            {!currentUser && purchaseMode === 'monthly' && (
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
                {isEuroSelected ? 'Numéro de téléphone *' : `Numéro ${currentProvider.name} *`}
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

            {!isRealGateway && (
              <div className="p-3.5 bg-[#f3f1ec] dark:bg-[#171d29] border border-[#e3e0d6] dark:border-[#232a38] space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9e7b3b] dark:text-[#d4af6a] block">
                  Paramètre de simulation ({selectedGatewayStatus.label} non configuré)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <label
                    className={`flex items-center gap-2 p-2 border cursor-pointer ${
                      simulateOutcome === 'success'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold'
                        : 'bg-white dark:bg-[#121722] border-[#e3e0d6] dark:border-[#232a38] text-[#4b5159] dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paywallOutcome"
                      checked={simulateOutcome === 'success'}
                      onChange={() => setSimulateOutcome('success')}
                      className="accent-emerald-600"
                    />
                    <span>Simuler un succès</span>
                  </label>
                  <label
                    className={`flex items-center gap-2 p-2 border cursor-pointer ${
                      simulateOutcome === 'failure'
                        ? 'bg-red-50 dark:bg-red-950/60 border-red-500 text-red-900 dark:text-red-200 font-semibold'
                        : 'bg-white dark:bg-[#121722] border-[#e3e0d6] dark:border-[#232a38] text-[#4b5159] dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paywallOutcome"
                      checked={simulateOutcome === 'failure'}
                      onChange={() => setSimulateOutcome('failure')}
                      className="accent-red-600"
                    />
                    <span>Simuler un échec</span>
                  </label>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isProcessing}
              className="w-full py-3 rounded-sm bg-[#277898] hover:bg-[#111315] dark:hover:bg-[#358cae] text-white font-bold text-xs uppercase tracking-[0.14em] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Validation {currentProvider.name} en cours...</span>
                </>
              ) : (
                <>
                  <span>
                    Payer {isEuroSelected ? formatAmountWithCurrency(eurAmount, 'EUR') : `${baseFcfaAmount.toLocaleString('fr-FR')} FCFA`} via {currentProvider.name}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* ÉTAPE 3 : SUCCÈS */}
      {step === 'success' && lastTransaction && (
        <div className="w-full sm:max-w-lg sm:mx-auto bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-4 border-t-emerald-600 p-6 sm:p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" />
          </div>

          <h2 className="font-serif text-2xl font-bold text-[#111315] dark:text-white">
            Accès débloqué
          </h2>
          <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 leading-relaxed">
            {purchaseMode === 'single'
              ? `Merci ${lastTransaction.userName}. L’article « ${article.title} » est désormais accessible en intégralité${!currentUser ? ' en accès invité' : ' sur votre compte'}.`
              : `Merci ${lastTransaction.userName}. Votre ${lastTransaction.offerName} est actif et vous donne accès à l’ensemble des articles du journal.`}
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
            <div className="flex items-center justify-between border-t border-[#e3e0d6] dark:border-[#232a38] pt-2">
              <span className="text-[#6e747c] dark:text-slate-400">Montant réglé :</span>
              <span className="font-bold text-[#277898] dark:text-[#53b4d8] tabular-nums">
                {formatAmountWithCurrency(lastTransaction.amount, lastTransaction.currency)}
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => onUnlockSuccess(article.id)}
              className="w-full py-3 rounded-sm bg-[#277898] hover:bg-[#111315] dark:hover:bg-[#358cae] text-white font-bold text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <span>Lire l’article complet maintenant</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('mon-compte')}
              className="w-full py-2.5 rounded-sm bg-[#f3f1ec] dark:bg-[#1a2130] text-[#111315] dark:text-slate-200 font-semibold text-xs uppercase tracking-[0.12em] hover:bg-[#e3e0d6] dark:hover:bg-[#232a38] transition-colors cursor-pointer"
            >
              Voir mon espace & mes transactions
            </button>
          </div>
        </div>
      )}

      {/* ÉTAPE 4 : ÉCHEC */}
      {step === 'failure' && lastTransaction && (
        <div className="w-full sm:max-w-lg sm:mx-auto bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-4 border-t-red-600 p-6 sm:p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center">
            <AlertCircle className="w-7 h-7" />
          </div>

          <h2 className="font-serif text-2xl font-bold text-red-700 dark:text-red-400">
            Paiement non abouti
          </h2>
          <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300">
            La simulation via <strong>{lastTransaction.provider}</strong> a échoué ({lastTransaction.failureReason || 'Paiement refusé'}). L’article reste verrouillé.
          </p>

          <div className="pt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                setSimulateOutcome('success');
                setErrorMsg(null);
                setStep('checkout');
              }}
              className="w-full py-2.5 rounded-sm bg-[#277898] hover:bg-[#111315] text-white font-bold text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réessayer le paiement</span>
            </button>
            <button
              type="button"
              onClick={() => setStep('choose')}
              className="w-full py-2.5 rounded-sm bg-[#f3f1ec] dark:bg-[#1a2130] text-[#111315] dark:text-slate-200 font-semibold text-xs uppercase tracking-[0.12em] hover:bg-[#e3e0d6] dark:hover:bg-[#232a38] transition-colors cursor-pointer"
            >
              Revenir aux choix
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
