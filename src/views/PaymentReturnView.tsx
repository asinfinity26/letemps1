/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Receipt,
  RotateCcw,
  ShieldCheck
} from 'lucide-react';
import { formatAmountWithCurrency, useNewsStore } from '../data/store';
import type { PaymentGatewayKey, Transaction } from '../data/types';

interface PaymentReturnViewProps {
  queryString: string;
  onNavigate: (route: string) => void;
  onOpenArticle: (articleId: string) => void;
}

export function PaymentReturnView({
  queryString,
  onNavigate,
  onOpenArticle
}: PaymentReturnViewProps) {
  const { verifyGatewayReturn } = useNewsStore();
  const [status, setStatus] = useState<'verifying' | 'success' | 'cancelled' | 'error'>('verifying');
  const [message, setMessage] = useState<string>('Vérification sécurisée de votre paiement auprès du prestataire...');
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [unlockedArticleId, setUnlockedArticleId] = useState<string | undefined>(undefined);
  const hasRunRef = useRef<string>('');

  useEffect(() => {
    const key = queryString || window.location.search || window.location.hash;
    if (hasRunRef.current === key) return;
    hasRunRef.current = key;

    const hashQuery = window.location.hash.includes('?')
      ? window.location.hash.slice(window.location.hash.indexOf('?') + 1)
      : '';
    const mergedParams = new URLSearchParams(
      queryString || hashQuery || window.location.search.replace(/^\?/, '')
    );

    const rawStatus = (mergedParams.get('status') || '').toLowerCase();
    const rawProvider = (mergedParams.get('provider') || '').toLowerCase();
    const gateway: PaymentGatewayKey | undefined =
      rawProvider === 'saspay' || rawProvider === 'stripe' || rawProvider === 'paypal'
        ? rawProvider
        : undefined;

    if (rawStatus === 'cancelled' || rawStatus === 'cancel') {
      setStatus('cancelled');
      setMessage('Le paiement a été annulé avant sa validation finale. Aucun débit n’a été effectué.');
      return;
    }

    const gatewayRef = (
      mergedParams.get('session_id') ||
      mergedParams.get('payment_id') ||
      mergedParams.get('token') ||
      mergedParams.get('id') ||
      ''
    ).trim();
    const ref = (mergedParams.get('ref') || '').trim();

    let active = true;
    setStatus('verifying');

    void verifyGatewayReturn({ gateway, gatewayRef, ref }).then(res => {
      if (!active) return;
      if (res.ok && res.transaction) {
        setTransaction(res.transaction);
        setUnlockedArticleId(res.articleId || res.transaction.articleId);
        setStatus('success');
        setMessage(
          res.transaction.articleId
            ? 'Votre paiement a été confirmé. Cet article est désormais débloqué.'
            : 'Votre paiement a été confirmé. Votre abonnement Le Temps est immédiatement actif.'
        );
      } else {
        setStatus('error');
        setMessage(
          res.error ||
            'Nous n’avons pas encore reçu la confirmation définitive du prestataire de paiement.'
        );
      }
    });

    return () => {
      active = false;
    };
  }, [queryString, verifyGatewayReturn]);

  return (
    <div className="w-full sm:max-w-lg sm:mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div
        className={`bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-4 p-6 sm:p-8 text-center space-y-5 ${
          status === 'success'
            ? 'border-t-emerald-600'
            : status === 'cancelled'
            ? 'border-t-amber-500'
            : status === 'error'
            ? 'border-t-red-600'
            : 'border-t-[#277898]'
        }`}
      >
        {status === 'verifying' && (
          <>
            <div className="w-14 h-14 rounded-full bg-[#277898]/10 text-[#277898] dark:text-[#53b4d8] mx-auto flex items-center justify-center">
              <Loader2 className="w-7 h-7 animate-spin" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-[#111315] dark:text-white">
              Vérification du paiement…
            </h1>
            <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 leading-relaxed">
              {message}
            </p>
            <div className="inline-flex items-center gap-1.5 text-[11px] text-[#6e747c] dark:text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Contrôle serveur-à-serveur sécurisé</span>
            </div>
          </>
        )}

        {status === 'success' && transaction && (
          <>
            <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-[#111315] dark:text-white">
              Paiement confirmé
            </h1>
            <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 leading-relaxed">
              {message}
            </p>

            <div className="p-4 bg-[#f3f1ec] dark:bg-[#171d29] border border-[#e3e0d6] dark:border-[#232a38] text-xs text-[#111315] dark:text-slate-200 text-left space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6e747c] dark:text-slate-400">Référence Le Temps :</span>
                <span className="font-mono font-bold">{transaction.reference}</span>
              </div>
              {transaction.gatewayRef && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6e747c] dark:text-slate-400">ID prestataire :</span>
                  <span className="font-mono text-[11px] truncate max-w-[180px]">
                    {transaction.gatewayRef}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6e747c] dark:text-slate-400">Formule :</span>
                <span className="font-semibold text-right">{transaction.offerName}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6e747c] dark:text-slate-400">Moyen :</span>
                <span className="font-bold">{transaction.provider}</span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-[#e3e0d6] dark:border-[#232a38] pt-2">
                <span className="text-[#6e747c] dark:text-slate-400">Montant réglé :</span>
                <span className="font-bold text-[#277898] dark:text-[#53b4d8] text-sm tabular-nums">
                  {formatAmountWithCurrency(transaction.amount, transaction.currency)}
                </span>
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              {unlockedArticleId ? (
                <button
                  type="button"
                  onClick={() => onOpenArticle(unlockedArticleId)}
                  className="w-full py-3 rounded-sm bg-[#277898] hover:bg-[#111315] text-white font-bold text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <span>Lire l’article débloqué</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="w-full py-3 rounded-sm bg-[#277898] hover:bg-[#111315] text-white font-bold text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <span>Accéder au journal Le Temps</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('mon-compte')}
                className="w-full py-2.5 rounded-sm bg-[#f3f1ec] dark:bg-[#1a2130] text-[#111315] dark:text-slate-200 font-semibold text-xs uppercase tracking-[0.12em] hover:bg-[#e3e0d6] dark:hover:bg-[#232a38] transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Voir mon espace & reçu</span>
              </button>
            </div>
          </>
        )}

        {(status === 'cancelled' || status === 'error') && (
          <>
            <div
              className={`w-14 h-14 rounded-full mx-auto flex items-center justify-center ${
                status === 'cancelled'
                  ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
                  : 'bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400'
              }`}
            >
              <AlertCircle className="w-7 h-7" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-[#111315] dark:text-white">
              {status === 'cancelled' ? 'Paiement annulé' : 'Paiement non confirmé'}
            </h1>
            <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 leading-relaxed">
              {message}
            </p>
            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onNavigate('abonnement')}
                className="w-full py-2.5 rounded-sm bg-[#277898] hover:bg-[#111315] text-white font-bold text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retour aux offres d’abonnement</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="w-full py-2.5 rounded-sm bg-[#f3f1ec] dark:bg-[#1a2130] text-[#111315] dark:text-slate-200 font-semibold text-xs uppercase tracking-[0.12em] hover:bg-[#e3e0d6] dark:hover:bg-[#232a38] transition-colors cursor-pointer"
              >
                Retour à la Une
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
