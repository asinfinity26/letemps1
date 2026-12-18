/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Lock,
  LogIn,
  UserPlus,
  Check,
  User,
  Phone,
  FileText,
  AlertCircle
} from 'lucide-react';
import { Article, RUBRICS } from '../data/mockData';
import {
  SINGLE_ARTICLE_PRICE,
  fcfaToEur,
  formatAmountWithCurrency,
  formatDateFr,
  useNewsStore
} from '../data/store';

interface AuthGateViewProps {
  article?: Article;
  onGoLogin: () => void;
  onGoRegister: () => void;
  onGuestActivated: (articleId?: string) => void;
  onGuestBuySingle: (articleId: string) => void;
  onBack: () => void;
}

export function AuthGateView({
  article,
  onGoLogin,
  onGoRegister,
  onGuestActivated,
  onGuestBuySingle,
  onBack
}: AuthGateViewProps) {
  const { activateGuestAccess } = useNewsStore();
  const [pseudo, setPseudo] = useState('');
  const [phone, setPhone] = useState('');
  const [isActivating, setIsActivating] = useState(false);
  const [guestError, setGuestError] = useState<string | null>(null);

  const rubric = article
    ? RUBRICS.find(r => r.name.toLowerCase() === article.category.toLowerCase())
    : undefined;
  const rubricColor = rubric ? rubric.color : '#277898';
  const singleEur = fcfaToEur(SINGLE_ARTICLE_PRICE);

  const handleActivateGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuestError(null);
    if (!pseudo.trim() || !phone.trim()) {
      setGuestError('Veuillez saisir votre pseudo et votre numéro de téléphone.');
      return;
    }
    setIsActivating(true);
    const res = await activateGuestAccess({ pseudo: pseudo.trim(), phone: phone.trim() });
    setIsActivating(false);
    if (!res.ok) {
      setGuestError(res.error || 'Impossible d’activer l’accès invité.');
      return;
    }
    onGuestActivated(article?.id);
  };

  return (
    <div className="w-full sm:max-w-5xl sm:mx-auto px-4 sm:px-6 py-6 sm:py-12 space-y-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-[#e3e0d6] dark:border-[#232a38] pb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#575c63] dark:text-slate-300 hover:text-[#277898] dark:hover:text-[#53b4d8] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour à la Une</span>
        </button>

        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#9e7b3b] dark:text-[#d4af6a] inline-flex items-center gap-1.5">
          <Lock className="w-3 h-3" />
          Accès Invité ou Abonné
        </span>
      </div>

      {/* Article sélectionné : uniquement le grand titre (aucun résumé ni contenu détaillé) */}
      {article && (
        <div className="bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-4 border-t-[#277898] p-5 sm:p-7 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
            <span className="editorial-kicker text-[#277898] dark:text-[#53b4d8]">
              <span
                className="w-2 h-2 rounded-xs inline-block"
                style={{ backgroundColor: rubricColor }}
              />
              {article.category}
            </span>
            <span className="text-[#c8c3b8] dark:text-slate-600">·</span>
            <span className="text-[#6e747c] dark:text-slate-400">
              {formatDateFr(article.published_at)}
            </span>
          </div>

          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#111315] dark:text-[#f4f2ed] leading-snug">
            {article.title}
          </h1>
        </div>
      )}

      {/* Choix d'accès : Invité sans compte vs Abonné */}
      <div className="space-y-6">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#277898] dark:text-[#53b4d8]">
            Espace Lecteur · Le Temps
          </span>
          <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#111315] dark:text-[#f4f2ed] tracking-tight">
            Choisissez votre mode d’accès pour poursuivre votre lecture
          </h2>
          <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 leading-relaxed">
            Entrez en <strong>Accès Invité</strong> sans créer de compte (pseudo et téléphone uniquement) ou utilisez votre <strong>Accès Abonné</strong> pour profiter de tous nos dossiers.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Option 1 : Accès Invité (Sans compte) */}
          <div className="lg:col-span-6 p-6 sm:p-8 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-4 border-t-[#9e7b3b] flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#9e7b3b] dark:text-[#d4af6a]">
                <User className="w-3.5 h-3.5" />
                Accès Invité · Sans création de compte
              </span>

              <div>
                <h3 className="font-serif text-2xl font-bold text-[#111315] dark:text-white">
                  Lire ou acheter à l’unité en Invité
                </h3>
                <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 mt-1.5 leading-relaxed">
                  Consultez les aperçus, lisez les articles gratuits et achetez un article à l’unité ({SINGLE_ARTICLE_PRICE} FCFA / {formatAmountWithCurrency(singleEur, 'EUR')}) avec simplement un pseudo et votre numéro.
                </p>
              </div>

              {guestError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{guestError}</span>
                </div>
              )}

              <form onSubmit={handleActivateGuest} className="space-y-3 pt-1">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#4b5159] dark:text-slate-300 block mb-1">
                    Pseudo *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#6e747c] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={pseudo}
                      onChange={e => setPseudo(e.target.value)}
                      placeholder="Ex : LecteurAbidjan"
                      className="w-full pl-9 pr-3 py-2.5 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] bg-[#faf9f6] dark:bg-[#0b0e14] text-xs sm:text-sm text-[#111315] dark:text-white focus:outline-none focus:border-[#277898]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#4b5159] dark:text-slate-300 block mb-1">
                    Numéro de téléphone *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#6e747c] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      placeholder="+225 07 00 00 00 00"
                      className="w-full pl-9 pr-3 py-2.5 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] bg-[#faf9f6] dark:bg-[#0b0e14] text-xs sm:text-sm text-[#111315] dark:text-white focus:outline-none focus:border-[#277898]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isActivating}
                  className="w-full py-3 rounded-sm bg-[#9e7b3b] hover:bg-[#111315] text-white text-xs font-bold uppercase tracking-[0.14em] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <span>{isActivating ? 'Activation...' : 'Activer l’accès invité'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>

            {article && (
              <div className="pt-4 border-t border-[#e3e0d6] dark:border-[#232a38]">
                <button
                  type="button"
                  onClick={() => onGuestBuySingle(article.id)}
                  className="w-full py-2.5 rounded-sm border border-[#277898] text-[#277898] dark:text-[#53b4d8] hover:bg-[#277898] hover:text-white text-xs font-bold uppercase tracking-[0.12em] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Acheter cet article à l’unité ({SINGLE_ARTICLE_PRICE} FCFA) sans compte</span>
                </button>
              </div>
            )}
          </div>

          {/* Option 2 : Accès Abonné (Connexion ou Inscription) */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            <div className="flex-1 p-6 sm:p-7 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] hover:border-[#277898] transition-colors flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#277898] dark:text-[#53b4d8]">
                  <LogIn className="w-3.5 h-3.5" />
                  Accès Abonné · Déjà membre
                </span>

                <div>
                  <h3 className="font-serif text-xl font-bold text-[#111315] dark:text-white">
                    Se connecter à mon compte
                  </h3>
                  <p className="text-xs text-[#4b5159] dark:text-slate-300 mt-1 leading-relaxed">
                    Accédez à votre compte lecteur ou abonné pour lire immédiatement selon vos droits en cours.
                  </p>
                </div>

                <ul className="space-y-1.5 text-xs text-[#4b5159] dark:text-slate-300 pt-2 border-t border-[#e3e0d6] dark:border-[#232a38]">
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Accès illimité si votre abonnement est actif</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Connexion par e-mail ou compte Google</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={onGoLogin}
                className="w-full py-3 rounded-sm bg-[#277898] hover:bg-[#111315] dark:hover:bg-[#358cae] text-white text-xs font-bold uppercase tracking-[0.14em] transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Se connecter</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 p-6 sm:p-7 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] hover:border-[#277898] transition-colors flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#277898] dark:text-[#53b4d8]">
                  <UserPlus className="w-3.5 h-3.5" />
                  Accès Abonné · Nouveau lecteur
                </span>

                <div>
                  <h3 className="font-serif text-xl font-bold text-[#111315] dark:text-white">
                    Créer un compte abonné
                  </h3>
                  <p className="text-xs text-[#4b5159] dark:text-slate-300 mt-1 leading-relaxed">
                    Inscrivez-vous et choisissez une formule : Hebdo (1 200 FCFA), Mensuel (4 000 FCFA) ou Trimestriel (10 000 FCFA).
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onGoRegister}
                className="w-full py-3 rounded-sm bg-[#111315] hover:bg-[#277898] dark:bg-[#1a2130] dark:hover:bg-[#277898] text-white text-xs font-bold uppercase tracking-[0.14em] transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Créer un compte</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
