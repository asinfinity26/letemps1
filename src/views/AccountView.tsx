/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  User,
  UserPlus,
  Bookmark,
  Clock,
  Trash2,
  ArrowRight,
  Calendar,
  LogIn,
  LogOut,
  CreditCard,
  Shield,
  Receipt,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  LayoutDashboard,
  Phone,
  BookOpen,
  Mail,
  RefreshCw
} from 'lucide-react';
import { Article } from '../data/mockData';
import { formatDateFr, formatDateTimeFr, formatAmountWithCurrency, useNewsStore } from '../data/store';
import { SubscriptionStatus } from '../data/types';
import { ConfirmModal } from '../components/ConfirmModal';

interface AccountViewProps {
  onSelectArticle: (id: string) => void;
  onNavigate: (route: string) => void;
}

const STATUS_BADGES: Record<SubscriptionStatus, { label: string; classes: string }> = {
  active: {
    label: 'Actif',
    classes: 'text-emerald-700 dark:text-emerald-400 border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/50'
  },
  none: {
    label: 'Non abonné',
    classes: 'text-[#575c63] dark:text-slate-300 border-[#e3e0d6] dark:border-[#232a38] bg-[#f3f1ec] dark:bg-[#1a2130]'
  },
  expired: {
    label: 'Expiré',
    classes: 'text-red-700 dark:text-red-400 border-red-400/40 bg-red-50/70 dark:bg-red-950/50'
  },
  pending: {
    label: 'En attente',
    classes: 'text-amber-700 dark:text-amber-300 border-amber-400/40 bg-amber-50/70 dark:bg-amber-950/50'
  }
};

export function AccountView({ onSelectArticle, onNavigate }: AccountViewProps) {
  const {
    currentUser,
    guestAccess,
    isFirebaseAuthUser,
    isEmailVerified,
    articles,
    bookmarks,
    history,
    transactions,
    toggleBookmark,
    logout,
    logoutGuest,
    deleteAccount,
    resendAccountVerification,
    refreshEmailVerificationStatus
  } = useNewsStore();

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isSendingVerification, setIsSendingVerification] = useState(false);
  const [isCheckingVerification, setIsCheckingVerification] = useState(false);

  const bookmarkedArticles = articles.filter(a => bookmarks.includes(a.id) && a.status === 'published');
  const historyArticles = history
    .map(id => articles.find(a => a.id === id))
    .filter((a): a is Article => Boolean(a));

  const guestPurchasedArticles = guestAccess
    ? articles.filter(a => guestAccess.purchasedArticleIds.includes(a.id))
    : [];

  const userTransactions = currentUser
    ? transactions.filter(t => t.userId === currentUser.id || t.userEmail.toLowerCase() === currentUser.email.toLowerCase())
    : guestAccess
    ? transactions.filter(t => t.userId === guestAccess.id || t.phone === guestAccess.phone)
    : [];

  const subStatus: SubscriptionStatus = currentUser?.subscriptionStatus || 'none';
  const badge = STATUS_BADGES[subStatus];

  return (
    <div className="w-full sm:max-w-5xl sm:mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-[#111315] dark:border-[#364155] pb-6">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#277898] dark:text-[#53b4d8]">
            Espace lecteur
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#111315] dark:text-[#f4f2ed] tracking-tight mt-1">
            Mon Espace
          </h1>
          <p className="text-[#4b5159] dark:text-slate-300 text-sm mt-2">
            Consultez votre profil, votre statut d’abonnement, vos transactions Mobile Money et vos articles sauvegardés.
          </p>
        </div>

        {currentUser && (
          <div className="flex flex-wrap items-center gap-2">
            {(currentUser.role === 'administrateur' || currentUser.role === 'redacteur') && (
              <button
                type="button"
                onClick={() => onNavigate('redaction')}
                className="px-4 py-2 rounded-sm bg-[#111315] hover:bg-[#277898] dark:bg-[#171d29] dark:hover:bg-[#277898] text-white text-xs font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer inline-flex items-center gap-2"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>
                  {currentUser.role === 'redacteur' ? 'Espace Rédacteur' : 'Back-Office Admin'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2 rounded-sm bg-red-50 hover:bg-red-100 dark:bg-red-950/50 dark:hover:bg-red-900/60 text-red-700 dark:text-red-300 text-xs font-bold uppercase tracking-[0.12em] border border-red-200 dark:border-red-800 transition-colors cursor-pointer inline-flex items-center gap-2"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Se déconnecter</span>
            </button>
          </div>
        )}
      </div>

      {/* Si visiteur non connecté (avec ou sans Accès Invité) */}
      {!currentUser ? (
        guestAccess ? (
          <div className="space-y-6">
            <div className="p-6 sm:p-8 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-4 border-t-emerald-600 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-sm bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold uppercase tracking-[0.14em]">
                    Accès Invité actif (Sans compte)
                  </span>
                  <h2 className="font-serif text-2xl font-bold text-[#111315] dark:text-white">
                    {guestAccess.pseudo}
                  </h2>
                  <p className="text-xs text-[#4b5159] dark:text-slate-300 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#277898]" />
                    <span>{guestAccess.phone}</span>
                    <span>·</span>
                    <span>{guestPurchasedArticles.length} article(s) débloqué(s) à l’unité</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('register')}
                    className="px-4 py-2.5 bg-[#277898] hover:bg-[#111315] text-white rounded-sm text-xs font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Passer en Accès Abonné</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('abonnement')}
                    className="px-4 py-2.5 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] hover:border-[#277898] text-[#111315] dark:text-slate-200 text-xs font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer"
                  >
                    Voir les offres
                  </button>
                  <button
                    type="button"
                    onClick={logoutGuest}
                    className="px-4 py-2.5 rounded-sm bg-red-50 hover:bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 text-xs font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Quitter l’accès invité</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Articles achetés à l'unité par l'invité */}
            <section className="space-y-4">
              <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-white flex items-center gap-2 border-b-2 border-[#111315] dark:border-[#364155] pb-2.5">
                <BookOpen className="w-4 h-4 text-[#277898] dark:text-[#53b4d8]" />
                <span>Articles débloqués à l’unité ({guestPurchasedArticles.length})</span>
              </h2>
              {guestPurchasedArticles.length === 0 ? (
                <div className="py-10 text-center text-[#6e747c] dark:text-slate-400 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] space-y-2">
                  <p className="text-xs font-medium">
                    Vous pouvez lire tous les articles gratuits ou acheter un article réservé à l’unité (500 FCFA) sans créer de compte.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('home')}
                    className="px-4 py-2 bg-[#277898] text-white rounded-sm text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Parcourir la Une
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {guestPurchasedArticles.map(article => (
                    <div
                      key={article.id}
                      onClick={() => onSelectArticle(article.id)}
                      className="p-4 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] hover:border-[#277898] transition-colors cursor-pointer flex gap-4 group"
                    >
                      {article.image_url && (
                        <img
                          src={article.image_url}
                          alt={article.title}
                          className="w-20 h-20 object-cover shrink-0 border border-[#e3e0d6] dark:border-[#232a38]"
                        />
                      )}
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#277898] dark:text-[#53b4d8] block">
                            {article.category} · Débloqué
                          </span>
                          <h4 className="font-serif text-sm sm:text-base font-bold text-[#111315] dark:text-white group-hover:text-[#277898] transition-colors line-clamp-2 mt-0.5">
                            {article.title}
                          </h4>
                        </div>
                        <span className="text-[11px] text-[#6e747c] dark:text-slate-400">
                          {formatDateFr(article.published_at)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Transactions invité */}
            {userTransactions.length > 0 && (
              <section className="space-y-4">
                <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-white flex items-center gap-2 border-b-2 border-[#111315] dark:border-[#364155] pb-2.5">
                  <Receipt className="w-4 h-4 text-[#277898] dark:text-[#53b4d8]" />
                  <span>Mes achats à l’unité ({userTransactions.length})</span>
                </h2>
                <div className="bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#f3f1ec] dark:bg-[#171d29] border-b border-[#e3e0d6] dark:border-[#232a38] text-[#575c63] dark:text-slate-400 uppercase font-bold text-[10px] tracking-[0.14em]">
                        <tr>
                          <th className="p-3.5">Référence</th>
                          <th className="p-3.5">Article / Offre</th>
                          <th className="p-3.5">Moyen de paiement</th>
                          <th className="p-3.5">Date</th>
                          <th className="p-3.5">Montant</th>
                          <th className="p-3.5">Statut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e3e0d6] dark:divide-[#232a38]">
                        {userTransactions.map(tx => (
                          <tr key={tx.id} className="hover:bg-[#faf9f6] dark:hover:bg-[#171d29]">
                            <td className="p-3.5 font-mono font-bold text-[#111315] dark:text-slate-200">{tx.reference}</td>
                            <td className="p-3.5 font-semibold text-[#111315] dark:text-slate-200">{tx.offerName}</td>
                            <td className="p-3.5 text-[#4b5159] dark:text-slate-300">{tx.provider}</td>
                            <td className="p-3.5 text-[#6e747c] dark:text-slate-400">{formatDateTimeFr(tx.date)}</td>
                            <td className="p-3.5 font-bold tabular-nums text-[#111315] dark:text-white">
                              {formatAmountWithCurrency(tx.amount, tx.currency)}
                            </td>
                            <td className="p-3.5">
                              {tx.status === 'succeeded' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold uppercase">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Réussi
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 text-[10px] font-bold uppercase">
                                  <AlertCircle className="w-3 h-3" />
                                  Échoué
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            )}
          </div>
        ) : (
        <div className="p-6 sm:p-8 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-4 border-t-[#277898] space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <h3 className="font-serif text-xl font-bold text-[#111315] dark:text-white">
                Vous êtes actuellement déconnecté
              </h3>
              <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 leading-relaxed">
                Pour accéder à votre espace personnel, gérer votre abonnement et retrouver votre historique de paiements, connectez-vous ou créez votre compte lecteur (ou utilisez l’Accès Invité sur un article).
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-[#277898] hover:bg-[#111315] text-white rounded-sm text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Se connecter</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] hover:border-[#277898] text-xs font-bold uppercase tracking-[0.12em] text-[#111315] dark:text-slate-200 transition-colors cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Créer un compte</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('abonnement')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm bg-[#f3f1ec] hover:bg-[#e3e0d6] dark:bg-[#1a2130] dark:hover:bg-[#232a38] text-[#111315] dark:text-slate-200 text-xs font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Offres</span>
              </button>
            </div>
          </div>
        </div>
        )
      ) : (
        <>
          {/* Bandeau de vérification d'adresse e-mail pour les comptes créés par e-mail/mot de passe */}
          {isFirebaseAuthUser && !isEmailVerified && (
            <div className="p-4 sm:p-5 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 border-l-4 border-l-amber-600 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-serif text-base font-bold text-amber-950 dark:text-amber-100 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                  <span>Confirmez votre adresse e-mail</span>
                </h3>
                <p className="text-xs text-amber-900 dark:text-amber-200/90 leading-relaxed max-w-2xl">
                  Un lien de confirmation a été envoyé à <strong>{currentUser.email}</strong>. Cliquez dessus pour sécuriser votre compte et activer la synchronisation cloud de votre profil et de vos abonnements.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isCheckingVerification}
                  onClick={async () => {
                    setIsCheckingVerification(true);
                    await refreshEmailVerificationStatus();
                    setIsCheckingVerification(false);
                  }}
                  className="px-3.5 py-2 rounded-sm bg-amber-700 hover:bg-amber-800 text-white text-[11px] font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCheckingVerification ? 'animate-spin' : ''}`} />
                  <span>J’ai vérifié mon e-mail</span>
                </button>
                <button
                  type="button"
                  disabled={isSendingVerification}
                  onClick={async () => {
                    setIsSendingVerification(true);
                    await resendAccountVerification();
                    setIsSendingVerification(false);
                  }}
                  className="px-3.5 py-2 rounded-sm border border-amber-400 dark:border-amber-700 bg-white dark:bg-[#121722] hover:border-amber-600 text-amber-900 dark:text-amber-200 text-[11px] font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSendingVerification ? 'Envoi...' : 'Renvoyer le lien'}
                </button>
              </div>
            </div>
          )}

          {/* Profil & Abonnement */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-5 p-6 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] space-y-5">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-sm bg-[#277898] text-white flex items-center justify-center font-serif font-bold text-xl shrink-0">
                  {currentUser.firstName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-serif text-lg font-bold text-[#111315] dark:text-white truncate">
                      {currentUser.name}
                    </h2>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#277898]/30 text-[#277898] dark:text-[#53b4d8] text-[10px] font-bold uppercase tracking-wider">
                      {currentUser.role === 'administrateur' || currentUser.role === 'redacteur' ? (
                        <Shield className="w-3 h-3" />
                      ) : (
                        <User className="w-3 h-3" />
                      )}
                      {currentUser.role === 'administrateur'
                        ? 'Administrateur'
                        : currentUser.role === 'redacteur'
                        ? 'Rédacteur'
                        : 'Lecteur'}
                    </span>
                  </div>
                  <p className="text-xs text-[#6e747c] dark:text-slate-400 truncate mt-0.5">
                    {currentUser.email}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#e3e0d6] dark:border-[#232a38] space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#6e747c] dark:text-slate-400">Statut abonnement :</span>
                  <span className={`px-2.5 py-0.5 rounded-sm text-[11px] font-bold border ${badge.classes}`}>
                    {badge.label}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#6e747c] dark:text-slate-400">Téléphone :</span>
                  <span className="font-semibold text-[#111315] dark:text-slate-200">
                    {currentUser.phone || 'Non renseigné'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#6e747c] dark:text-slate-400">Membre depuis :</span>
                  <span className="font-semibold text-[#111315] dark:text-slate-200">
                    {formatDateFr(currentUser.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="md:col-span-7 p-6 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#6e747c] flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-[#277898] dark:text-[#53b4d8]" />
                    <span>Mon Abonnement</span>
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-sm text-[11px] font-bold border ${badge.classes}`}>
                    {badge.label}
                  </span>
                </div>

                {subStatus === 'active' ? (
                  <>
                    <h3 className="font-serif text-2xl font-bold text-[#111315] dark:text-white">
                      {currentUser.planName || 'Abonnement Mensuel'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                      <div className="p-3 bg-[#faf9f6] dark:bg-[#0b0e14] border border-[#e3e0d6] dark:border-[#232a38]">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6e747c] block">
                          Date de début
                        </span>
                        <span className="text-xs font-bold text-[#111315] dark:text-slate-100 mt-0.5 block">
                          {currentUser.startDate ? formatDateFr(currentUser.startDate) : '—'}
                        </span>
                      </div>
                      <div className="p-3 bg-[#faf9f6] dark:bg-[#0b0e14] border border-[#e3e0d6] dark:border-[#232a38]">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6e747c] block">
                          Date de fin
                        </span>
                        <span className="text-xs font-bold text-[#111315] dark:text-slate-100 mt-0.5 block">
                          {currentUser.endDate ? formatDateFr(currentUser.endDate) : '—'}
                        </span>
                      </div>
                      <div className="p-3 bg-[#faf9f6] dark:bg-[#0b0e14] border border-[#e3e0d6] dark:border-[#232a38]">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6e747c] block">
                          Moyen de paiement
                        </span>
                        <span className="text-xs font-bold text-[#277898] dark:text-[#53b4d8] mt-0.5 block">
                          {currentUser.paymentMethod || 'Mobile Money'}
                        </span>
                      </div>
                    </div>
                  </>
                ) : subStatus === 'expired' ? (
                  <div className="space-y-2">
                    <h3 className="font-serif text-xl font-bold text-red-700 dark:text-red-400">
                      Votre abonnement ({currentUser.planName || 'Précédent'}) a expiré
                    </h3>
                    <p className="text-xs text-[#4b5159] dark:text-slate-300">
                      Expiré le {currentUser.endDate ? formatDateFr(currentUser.endDate) : 'récemment'}. Renouvelez votre formule via Orange Money, MTN ou Wave.
                    </p>
                  </div>
                ) : subStatus === 'pending' ? (
                  <div className="space-y-2">
                    <h3 className="font-serif text-xl font-bold text-amber-700 dark:text-amber-400">
                      Abonnement en attente de validation
                    </h3>
                    <p className="text-xs text-[#4b5159] dark:text-slate-300">
                      Votre dernier règlement via {currentUser.paymentMethod || 'Mobile Money'} est en attente.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <h3 className="font-serif text-xl font-bold text-[#111315] dark:text-white">
                      Aucun abonnement actif
                    </h3>
                    <p className="text-xs text-[#4b5159] dark:text-slate-300">
                      Souscrivez à partir de 1 200 FCFA (Hebdo), 4 000 FCFA (Mensuel) ou 10 000 FCFA (Trimestriel) pour lire tous les articles sans limite.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#e3e0d6] dark:border-[#232a38]">
                {subStatus === 'active' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onNavigate('editions')}
                      className="px-4 py-2 bg-[#277898] hover:bg-[#111315] text-white rounded-sm text-xs font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer"
                    >
                      Accéder au Kiosque PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('abonnement')}
                      className="px-4 py-2 border border-[#e3e0d6] dark:border-[#232a38] hover:border-[#277898] text-[#111315] dark:text-slate-200 rounded-sm text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Changer de formule
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('abonnement')}
                    className="px-5 py-2.5 bg-[#277898] hover:bg-[#111315] text-white rounded-sm text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer inline-flex items-center gap-2"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{subStatus === 'expired' ? 'Renouveler mon abonnement' : 'M’abonner maintenant'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Historique des transactions */}
          <section className="space-y-4">
            <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-white flex items-center gap-2 border-b-2 border-[#111315] dark:border-[#364155] pb-2.5">
              <Receipt className="w-4 h-4 text-[#277898] dark:text-[#53b4d8]" />
              <span>Historique de mes transactions ({userTransactions.length})</span>
            </h2>

            {userTransactions.length === 0 ? (
              <div className="py-10 text-center text-[#6e747c] dark:text-slate-400 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38]">
                <Receipt className="w-8 h-8 mx-auto opacity-30 mb-2" />
                <p className="text-xs font-medium">Aucune transaction enregistrée pour ce compte.</p>
              </div>
            ) : (
              <div className="bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#f3f1ec] dark:bg-[#171d29] border-b border-[#e3e0d6] dark:border-[#232a38] text-[#575c63] dark:text-slate-400 uppercase font-bold text-[10px] tracking-[0.14em]">
                      <tr>
                        <th className="p-3.5">Référence</th>
                        <th className="p-3.5">Offre</th>
                        <th className="p-3.5">Opérateur</th>
                        <th className="p-3.5">Date</th>
                        <th className="p-3.5">Montant</th>
                        <th className="p-3.5">Statut</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e3e0d6] dark:divide-[#232a38]">
                      {userTransactions.map(tx => (
                        <tr key={tx.id} className="hover:bg-[#faf9f6] dark:hover:bg-[#171d29]">
                          <td className="p-3.5 font-mono font-bold text-[#111315] dark:text-slate-200">{tx.reference}</td>
                          <td className="p-3.5 font-semibold text-[#111315] dark:text-slate-200">{tx.offerName}</td>
                          <td className="p-3.5 text-[#4b5159] dark:text-slate-300">{tx.provider}</td>
                          <td className="p-3.5 text-[#6e747c] dark:text-slate-400">{formatDateTimeFr(tx.date)}</td>
                          <td className="p-3.5 font-bold tabular-nums text-[#111315] dark:text-white">
                            {formatAmountWithCurrency(tx.amount, tx.currency)}
                          </td>
                          <td className="p-3.5">
                            {tx.status === 'succeeded' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold uppercase">
                                <CheckCircle2 className="w-3 h-3" />
                                Réussi
                              </span>
                            ) : (
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 text-[10px] font-bold uppercase"
                                title={tx.failureReason}
                              >
                                <AlertCircle className="w-3 h-3" />
                                Échoué
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
          {/* Articles Sauvegardés */}
          <section className="space-y-4">
            <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-white flex items-center gap-2 border-b-2 border-[#111315] dark:border-[#364155] pb-2.5">
              <Bookmark className="w-4 h-4 text-[#277898] dark:text-[#53b4d8]" />
              <span>Articles sauvegardés ({bookmarkedArticles.length})</span>
            </h2>

            {bookmarkedArticles.length === 0 ? (
              <div className="py-10 text-center text-[#6e747c] dark:text-slate-400 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38]">
                <Bookmark className="w-8 h-8 mx-auto opacity-30 mb-2" />
                <p className="text-xs font-medium">Vous n’avez aucun article dans vos favoris.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {bookmarkedArticles.map(article => (
                  <div
                    key={article.id}
                    onClick={() => onSelectArticle(article.id)}
                    className="p-4 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] hover:border-[#277898] transition-colors cursor-pointer flex gap-4 group"
                  >
                    {article.image_url && (
                      <img
                        src={article.image_url}
                        alt={article.title}
                        className="w-20 h-20 object-cover shrink-0 border border-[#e3e0d6] dark:border-[#232a38]"
                      />
                    )}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#277898] dark:text-[#53b4d8] block">
                          {article.category}
                        </span>
                        <h4 className="font-serif text-sm sm:text-base font-bold text-[#111315] dark:text-white group-hover:text-[#277898] transition-colors line-clamp-2 mt-0.5">
                          {article.title}
                        </h4>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#6e747c] dark:text-slate-400 pt-1">
                        <span>{formatDateFr(article.published_at)}</span>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            toggleBookmark(article.id);
                          }}
                          className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                          title="Retirer des favoris"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Historique de lecture */}
          <section className="space-y-4">
            <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-white flex items-center gap-2 border-b-2 border-[#111315] dark:border-[#364155] pb-2.5">
              <Clock className="w-4 h-4 text-[#277898] dark:text-[#53b4d8]" />
              <span>Historique de lecture ({historyArticles.length})</span>
            </h2>

            {historyArticles.length === 0 ? (
              <div className="py-10 text-center text-[#6e747c] dark:text-slate-400 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38]">
                <Clock className="w-8 h-8 mx-auto opacity-30 mb-2" />
                <p className="text-xs font-medium">Aucun article consulté récemment.</p>
              </div>
            ) : (
              <div className="divide-y divide-[#e3e0d6] dark:divide-[#232a38] bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38]">
                {historyArticles.map(article => (
                  <div
                    key={article.id}
                    onClick={() => onSelectArticle(article.id)}
                    className="p-4 hover:bg-[#faf9f6] dark:hover:bg-[#171d29] transition-colors cursor-pointer flex items-center justify-between gap-4 group"
                  >
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#6e747c] dark:text-slate-400 flex items-center gap-1.5">
                        <Calendar className="w-3 h-3" />
                        {article.category} · {formatDateFr(article.published_at)}
                      </span>
                      <h4 className="font-serif text-sm sm:text-base font-bold text-[#111315] dark:text-white group-hover:text-[#277898] transition-colors line-clamp-1">
                        {article.title}
                      </h4>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#6e747c] group-hover:text-[#277898] group-hover:translate-x-1 transition-all shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Gestion & Suppression du compte */}
          <section className="p-6 bg-white dark:bg-[#121722] border border-red-200 dark:border-red-900/60 border-t-2 border-t-red-600 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-serif text-lg font-bold text-[#111315] dark:text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                <span>Suppression du compte</span>
              </h3>
              <p className="text-xs text-[#4b5159] dark:text-slate-300 leading-relaxed max-w-2xl">
                {subStatus === 'active'
                  ? 'La suppression définitive de votre compte entraînera également la résiliation automatique de votre abonnement actif et la réinitialisation de vos données.'
                  : 'Supprimez définitivement votre compte ainsi que l’ensemble des données qui y sont associées.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDeleteModalOpen(true)}
              className="px-4 py-2.5 rounded-sm bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer inline-flex items-center justify-center gap-2 shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Supprimer mon compte</span>
            </button>
          </section>
        </>
      )}

      {/* Fenêtre de confirmation de suppression du compte */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        title={
          subStatus === 'active'
            ? 'Supprimer le compte et résilier l’abonnement ?'
            : 'Supprimer votre compte ?'
        }
        message={
          subStatus === 'active'
            ? "Attention ! La suppression de votre compte entraînera également la résiliation de votre abonnement en cours ainsi que la perte de vos avantages d'abonné. Cette action est irréversible. Souhaitez-vous continuer ?"
            : 'Attention ! La suppression de votre compte est définitive et réinitialisera toutes les données associées à ce compte. Souhaitez-vous continuer ?'
        }
        cancelLabel="Annuler"
        confirmLabel="Confirmer la suppression"
        variant="danger"
        onCancel={() => setDeleteModalOpen(false)}
        onConfirm={async () => {
          setDeleteModalOpen(false);
          await deleteAccount();
          onNavigate('home');
        }}
      />
    </div>
  );
}
