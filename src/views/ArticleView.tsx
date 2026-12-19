/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Clock,
  Calendar,
  User,
  Eye,
  Bookmark,
  BookmarkCheck,
  Share2,
  Check,
  MessageSquare,
  ThumbsUp,
  Send,
  Lock,
  Shield,
  Sparkles,
  LogIn,
  CheckCircle2,
  ExternalLink,
  Maximize2
} from 'lucide-react';
import { Article, RUBRICS, BRAND_ASSETS } from '../data/mockData';
import { formatDateFr, calculateReadingTime, SINGLE_ARTICLE_PRICE, fcfaToEur, useNewsStore } from '../data/store';
import { isFacebookHost } from '../data/facebookParser';
import { MinimalVideoPlayer } from '../components/MinimalVideoPlayer';
import { ImageLightbox } from '../components/ImageLightbox';
import { ReadingProgressBar, EditorialReveal } from '../components/EditorialMotion';

interface ArticleViewProps {
  article: Article;
  articles: Article[];
  bookmarks: string[];
  onToggleBookmark: (id: string) => void;
  onSelectArticle: (id: string) => void;
  onOpenPaywall: (id: string) => void;
  onBack: () => void;
  onNavigate: (route: string) => void;
}

function getPreviewHtml(htmlContent: string): string {
  const match = htmlContent.match(/<p[^>]*>[\s\S]*?<\/p>/i);
  if (match) {
    return match[0];
  }
  const plain = htmlContent.replace(/<[^>]+>/g, '');
  const half = plain.slice(0, Math.max(120, Math.floor(plain.length * 0.45)));
  return `<p>${half}...</p>`;
}

export function ArticleView({
  article,
  articles,
  bookmarks,
  onToggleBookmark,
  onSelectArticle,
  onOpenPaywall,
  onBack,
  onNavigate
}: ArticleViewProps) {
  const { currentUser, guestAccess, currentRole, comments, submitComment, likeComment, addToast, hasArticleAccess } = useNewsStore();
  const [copied, setCopied] = useState(false);
  const [newCommentName, setNewCommentName] = useState(currentUser?.name || guestAccess?.pseudo || '');
  const [newCommentText, setNewCommentText] = useState('');
  const [commentSubmittedBanner, setCommentSubmittedBanner] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string; caption?: string } | null>(null);

  useEffect(() => {
    const preferredName = currentUser?.name || guestAccess?.pseudo;
    if (preferredName && !newCommentName) {
      setNewCommentName(preferredName);
    }
  }, [currentUser, guestAccess]);

  const rubric = RUBRICS.find(r => r.name.toLowerCase() === article.category.toLowerCase());
  const rubricColor = rubric ? rubric.color : '#277898';

  const approvedComments = comments.filter(
    c => c.articleId === article.id && c.status === 'approved'
  );

  const relatedArticles = articles
    .filter(
      a =>
        a.id !== article.id &&
        a.status === 'published' &&
        (a.category === article.category || a.is_featured)
    )
    .slice(0, 3);

  const isPremium = article.is_premium;
  const isAdmin = currentRole === 'administrateur';
  const subStatus = currentUser?.subscriptionStatus || 'none';
  const isSinglePurchased = Boolean(
    currentUser?.purchasedArticleIds?.includes(article.id) ||
    guestAccess?.purchasedArticleIds?.includes(article.id)
  );
  const isUnlocked = hasArticleAccess(article.id);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    addToast('Lien copié dans le presse-papiers.', 'info');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(`${article.title} - À lire sur Le Temps : ${window.location.href}`);
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentName.trim() || !newCommentText.trim()) return;

    submitComment({
      articleId: article.id,
      articleTitle: article.title,
      author: newCommentName,
      email: currentUser?.email,
      text: newCommentText
    });

    setNewCommentText('');
    setCommentSubmittedBanner(true);
    setTimeout(() => setCommentSubmittedBanner(false), 5000);
  };

  return (
    <>
      <ReadingProgressBar />

      <article className="w-full sm:max-w-3xl sm:mx-auto px-4 sm:px-4 py-6 sm:py-10 space-y-7 sm:space-y-9">
        {/* Barre de retour */}
        <div className="flex items-center justify-between border-b border-[#e3e0d6] dark:border-[#232a38] pb-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center space-x-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#575c63] dark:text-slate-300 hover:text-[#277898] dark:hover:text-[#53b4d8] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour à la Une</span>
          </button>

          {article.status !== 'published' && isAdmin && (
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9e7b3b] dark:text-[#d4af6a]">
              Aperçu Rédaction · {article.status}
            </span>
          )}
        </div>

        {/* En-tête éditorial */}
        <header className="space-y-5">
          <div className="flex items-center flex-wrap gap-3 text-[11px]">
            <span className="editorial-kicker text-[#277898] dark:text-[#53b4d8]">
              <span
                className="w-2 h-2 rounded-xs inline-block"
                style={{ backgroundColor: rubricColor }}
              />
              {article.category}
            </span>
            {article.is_premium && (
              <>
                <span className="text-[#c8c3b8] dark:text-slate-600">·</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#9e7b3b] dark:text-[#d4af6a]">
                  <Lock className="w-3 h-3" />
                  Réservé aux abonnés
                </span>
              </>
            )}
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl md:text-[46px] font-bold text-[#111315] dark:text-[#f4f2ed] tracking-[-0.015em] leading-[1.09]">
            {article.title}
          </h1>

          {/* Chapô encadré de filets haut/bas (aucune bordure gauche épaisse) */}
          <p className="font-serif italic text-lg sm:text-xl text-[#4b5159] dark:text-slate-300 leading-relaxed border-y border-[#e3e0d6] dark:border-[#232a38] py-4">
            {article.excerpt}
          </p>

          {/* Barre de signature et partage */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-2 text-xs text-[#575c63] dark:text-slate-400">
            <div className="flex items-center flex-wrap gap-x-3 gap-y-1.5">
              {article.author?.trim() && (
                <>
                  <span className="font-semibold text-[#111315] dark:text-[#f4f2ed] flex items-center gap-1.5">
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
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {calculateReadingTime(article.content)} min
              </span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:flex items-center gap-1 tabular-nums">
                <Eye className="w-3.5 h-3.5" />
                {article.views.toLocaleString('fr-FR')} lectures
              </span>
            </div>

            <div className="flex items-center space-x-2">
              {article.sourceUrl && isFacebookHost(article.sourceUrl) && (
                <a
                  href={article.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] bg-white dark:bg-[#121722] hover:border-[#277898] text-[#111315] dark:text-slate-200 font-semibold text-[11px] uppercase tracking-wider transition-colors"
                  title="Consulter la publication originale sur Facebook"
                >
                  <span>Facebook</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}

              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="px-3 py-1.5 rounded-sm bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-[11px] uppercase tracking-wider transition-colors cursor-pointer"
                title="Partager sur WhatsApp"
              >
                WhatsApp
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="p-2 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] bg-white dark:bg-[#121722] hover:border-[#277898] text-[#111315] dark:text-slate-200 transition-colors cursor-pointer"
                title="Copier le lien de l’article"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => onToggleBookmark(article.id)}
                className="p-2 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] bg-white dark:bg-[#121722] hover:border-[#277898] text-[#111315] dark:text-slate-200 transition-colors cursor-pointer"
                title="Sauvegarder l’article"
              >
                {bookmarks.includes(article.id) ? (
                  <BookmarkCheck className="w-4 h-4 text-[#277898] dark:text-[#53b4d8]" />
                ) : (
                  <Bookmark className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Photographie principale — recadrage plein cadre + aperçu plein écran au clic */}
        {article.image_url && (
          <figure className="space-y-2">
            <button
              type="button"
              onClick={() =>
                setLightboxImage({
                  src: article.image_url,
                  alt: article.title,
                  caption: `${article.title} — Crédit : Direction de l’information / Le Temps`
                })
              }
              data-testid="article-hero-image-btn"
              className="group relative block w-full aspect-[16/10] sm:aspect-[16/9] overflow-hidden bg-[#111620] border border-[#e3e0d6] dark:border-[#232a38] cursor-zoom-in text-left"
              title="Cliquer pour afficher l’image en entier"
            >
              <img
                src={article.image_url}
                alt={article.title}
                data-testid="article-hero-image"
                className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
              />
              <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-black/75 text-white text-[11px] font-sans font-bold uppercase tracking-wider backdrop-blur-sm border border-white/20 opacity-90 group-hover:opacity-100 transition-opacity">
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Voir en entier</span>
              </span>
            </button>
            <figcaption className="text-[11px] text-[#6e747c] dark:text-slate-400 italic">
              Fig. — Crédit : Direction de l’information / Le Temps — Abidjan · Cliquez sur l’image pour l’agrandir en entier
            </figcaption>
          </figure>
        )}

        {/* Vidéo associée si disponible */}
        {article.youtube_url && isUnlocked && (
          <MinimalVideoPlayer videoUrl={article.youtube_url} title={article.title} />
        )}

        {/* Bandeaux statut d'accès */}
        {isAdmin && isPremium && (
          <div className="p-3.5 border border-[#277898]/40 bg-[#277898]/5 dark:bg-[#277898]/15 text-xs font-semibold text-[#277898] dark:text-[#53b4d8] flex items-center gap-2.5">
            <Shield className="w-4 h-4 shrink-0" />
            <span>Accès Administrateur — Article débloqué en lecture intégrale.</span>
          </div>
        )}

        {!isAdmin && subStatus === 'active' && (
          <div className="p-3.5 border border-emerald-600/30 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>Article intégral débloqué via votre abonnement ({currentUser?.planName || 'Actif'}).</span>
          </div>
        )}

        {!isAdmin && subStatus !== 'active' && isSinglePurchased && (
          <div className="p-3.5 border border-emerald-600/30 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              {!currentUser && guestAccess
                ? `Article débloqué en Accès Invité (${guestAccess.pseudo}) — Bonne lecture.`
                : 'Article débloqué par achat à l’unité — Bonne lecture.'}
            </span>
          </div>
        )}

        {/* Corps de l'article OU Paywall */}
        {isUnlocked ? (
          <div className="space-y-6">
            <div
              className="editorial-prose editorial-dropcap max-w-[68ch] text-[#1d2024] dark:text-slate-200 text-[16.5px] sm:text-[18px]"
              dangerouslySetInnerHTML={{ __html: article.content }}
            />
            {Array.isArray(article.gallery_images) && article.gallery_images.length > 1 && (
              <div className="border-t border-[#e3e0d6] dark:border-[#232a38] pt-5 space-y-3">
                <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#575c63] dark:text-slate-400">
                  Galerie photos de la publication ({article.gallery_images.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {article.gallery_images.slice(1).map((imgUrl, idx) => (
                    <figure
                      key={`${imgUrl.slice(0, 32)}_${idx}`}
                      className="overflow-hidden bg-[#111620] border border-[#e3e0d6] dark:border-[#232a38]"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxImage({
                            src: imgUrl,
                            alt: `${article.title} — Photo ${idx + 2}`,
                            caption: `${article.title} — Photo ${idx + 2}`
                          })
                        }
                        className="group relative block w-full aspect-[4/3] overflow-hidden cursor-zoom-in"
                        title="Afficher la photo en entier"
                      >
                        <img
                          src={imgUrl}
                          alt={`${article.title} — Photo ${idx + 2}`}
                          className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                        />
                        <span className="absolute bottom-2 right-2 p-1.5 rounded-sm bg-black/70 text-white opacity-85 group-hover:opacity-100 transition-opacity">
                          <Maximize2 className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    </figure>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="relative overflow-hidden">
              <div
                className="editorial-prose max-w-[68ch] text-[#1d2024] dark:text-slate-200 text-[16.5px] sm:text-[18px]"
                dangerouslySetInnerHTML={{ __html: getPreviewHtml(article.content) }}
              />
              <div className="h-20 bg-gradient-to-t from-[#faf9f6] dark:from-[#0b0e14] to-transparent -mt-14 relative z-10 pointer-events-none" />
            </div>

            <div
              data-testid="article-paywall"
              className="p-6 sm:p-10 border-y-2 sm:border border-[#111315] dark:border-[#364155] border-t-2 border-t-[#277898] bg-white dark:bg-[#121722] text-center space-y-4"
            >
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#f3f1ec] dark:bg-[#1a2130] text-[#277898] dark:text-[#53b4d8] mx-auto">
                <Lock className="w-5 h-5" />
              </div>

              {currentRole === 'visiteur' && (
                <>
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#111315] dark:text-[#f4f2ed]">
                    La suite de cet article est réservée aux lecteurs abonnés ou à l’achat à l’unité
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 max-w-lg mx-auto leading-relaxed">
                    Débloquez uniquement cet article à l’unité ({SINGLE_ARTICLE_PRICE} FCFA · ~{fcfaToEur(SINGLE_ARTICLE_PRICE).toFixed(2)} €) sans créer de compte, ou souscrivez à l’abonnement mensuel (4 000 FCFA · ~{fcfaToEur(4000).toFixed(2)} €) pour lire l’intégralité.
                  </p>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => onNavigate(guestAccess ? 'register' : 'login')}
                      className="w-full sm:w-auto px-5 py-2.5 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] hover:border-[#277898] text-[#111315] dark:text-slate-100 text-xs font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>{guestAccess ? 'Créer un compte abonné' : 'Se connecter'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPaywall(article.id)}
                      className="w-full sm:w-auto px-6 py-2.5 rounded-sm bg-[#277898] hover:bg-[#111315] dark:hover:bg-[#358cae] text-white text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Débloquer cet article (500 FCFA)</span>
                    </button>
                  </div>
                </>
              )}

              {currentRole === 'lecteur' && (subStatus === 'none' || subStatus === 'pending') && (
                <>
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#111315] dark:text-[#f4f2ed]">
                    Débloquez l’intégralité de cet article
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 max-w-lg mx-auto leading-relaxed">
                    Bonjour <strong>{currentUser?.name}</strong>, choisissez l’achat à l’unité ({SINGLE_ARTICLE_PRICE} FCFA) pour cet article ou l’abonnement mensuel (4 000 FCFA) pour tout lire.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenPaywall(article.id)}
                      className="px-6 py-3 rounded-sm bg-[#277898] hover:bg-[#111315] dark:hover:bg-[#358cae] text-white text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Voir les options d’accès</span>
                    </button>
                  </div>
                </>
              )}

              {currentRole === 'lecteur' && subStatus === 'expired' && (
                <>
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-red-700 dark:text-red-400">
                    Votre abonnement a expiré
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 max-w-lg mx-auto leading-relaxed">
                    Votre formule précédente ({currentUser?.planName || 'Abonnement'}) est arrivée à échéance. Achetez cet article à l’unité ({SINGLE_ARTICLE_PRICE} FCFA) ou renouvelez votre abonnement mensuel.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenPaywall(article.id)}
                      className="px-6 py-3 rounded-sm bg-red-700 hover:bg-red-800 text-white text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Débloquer ou renouveler</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Canal WhatsApp */}
        <div className="hidden sm:flex p-6 border border-[#e3e0d6] dark:border-[#232a38] bg-[#f3f1ec]/70 dark:bg-[#121722] flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <h4 className="font-serif font-bold text-[#111315] dark:text-[#f4f2ed] text-lg">
              Rejoignez le canal WhatsApp officiel du Temps
            </h4>
            <p className="text-xs text-[#4b5159] dark:text-slate-300">
              Recevez nos alertes de la rédaction et nos grands dossiers directement sur votre téléphone.
            </p>
          </div>
          <a
            href={BRAND_ASSETS.whatsappChannelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 rounded-sm bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] uppercase tracking-[0.14em] transition-colors whitespace-nowrap cursor-pointer"
          >
            Rejoindre le canal
          </a>
        </div>

        {/* Section Commentaires */}
        <EditorialReveal>
          <section className="pt-8 border-t-2 border-[#111315] dark:border-[#364155] space-y-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#111315] dark:text-[#f4f2ed] flex items-center gap-2.5">
                <MessageSquare className="w-5 h-5 text-[#277898] dark:text-[#53b4d8]" />
                <span>Réactions & Commentaires ({approvedComments.length})</span>
              </h3>
              <span className="text-[11px] text-[#6e747c] dark:text-slate-400">
                Modéré par la rédaction
              </span>
            </div>

            <form
              onSubmit={handleAddComment}
              className="p-5 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] space-y-3.5"
            >
              <h4 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#575c63] dark:text-slate-300">
                Contribuer au débat
              </h4>

              {commentSubmittedBanner && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Votre commentaire a été transmis à la rédaction pour modération.</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={newCommentName}
                  onChange={e => setNewCommentName(e.target.value)}
                  placeholder="Votre nom complet ou signature"
                  className="bg-[#faf9f6] dark:bg-[#0b0e14] border border-[#e3e0d6] dark:border-[#232a38] rounded-sm px-3 py-2 text-xs text-[#111315] dark:text-slate-100 focus:outline-none focus:border-[#277898]"
                />
              </div>
              <textarea
                required
                rows={3}
                value={newCommentText}
                onChange={e => setNewCommentText(e.target.value)}
                placeholder="Rédigez votre réaction avec courtoisie..."
                className="w-full bg-[#faf9f6] dark:bg-[#0b0e14] border border-[#e3e0d6] dark:border-[#232a38] rounded-sm p-3 text-xs text-[#111315] dark:text-slate-100 focus:outline-none focus:border-[#277898]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#277898] hover:bg-[#111315] dark:hover:bg-[#358cae] text-white font-bold text-[11px] uppercase tracking-[0.14em] rounded-sm transition-colors inline-flex items-center space-x-2 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Publier mon commentaire</span>
              </button>
            </form>

            <div className="divide-y divide-[#e3e0d6] dark:divide-[#232a38] border-y border-[#e3e0d6] dark:border-[#232a38]">
              {approvedComments.length === 0 ? (
                <div className="py-8 text-center text-[#6e747c] dark:text-slate-400 text-xs sm:text-sm">
                  Aucun commentaire publié pour l’instant. Soyez le premier à réagir.
                </div>
              ) : (
                approvedComments.map(c => (
                  <div key={c.id} className="py-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#111315] dark:text-[#f4f2ed]">{c.author}</span>
                      <span className="text-[#6e747c] dark:text-slate-400">{c.date}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 leading-relaxed">
                      {c.text}
                    </p>
                    <button
                      type="button"
                      onClick={() => likeComment(c.id)}
                      className="inline-flex items-center space-x-1.5 text-xs text-[#6e747c] dark:text-slate-400 hover:text-[#277898] dark:hover:text-[#53b4d8] transition-colors cursor-pointer pt-1"
                    >
                      <ThumbsUp className="w-3 h-3" />
                      <span className="tabular-nums">{c.likes}</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        </EditorialReveal>

        {/* Dans la même rubrique */}
        {relatedArticles.length > 0 && (
          <EditorialReveal>
            <section className="pt-8 border-t border-[#e3e0d6] dark:border-[#232a38] space-y-5">
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-[#111315] dark:text-[#f4f2ed]">
                À lire également · {article.category}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-0 sm:divide-x sm:divide-[#e3e0d6] dark:sm:divide-[#232a38]">
                {relatedArticles.map((rel, i) => (
                  <div
                    key={rel.id}
                    onClick={() => onSelectArticle(rel.id)}
                    className={`group cursor-pointer space-y-2.5 ${
                      i === 0 ? 'sm:pr-5' : i === 1 ? 'sm:px-5' : 'sm:pl-5'
                    }`}
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-[#ece8df] dark:bg-[#171d29] border border-[#e3e0d6] dark:border-[#232a38]">
                      <img
                        src={rel.image_url}
                        alt={rel.title}
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em]">
                      <span className="text-[#277898] dark:text-[#53b4d8]">{rel.category}</span>
                      {rel.is_premium && (
                        <span className="text-[#9e7b3b] dark:text-[#d4af6a]">· Abonnés</span>
                      )}
                    </div>
                    <h4 className="font-serif text-sm sm:text-base font-bold text-[#111315] dark:text-[#f4f2ed] group-hover:text-[#277898] dark:group-hover:text-[#53b4d8] transition-colors line-clamp-2 leading-snug">
                      {rel.title}
                    </h4>
                    <span className="text-[11px] text-[#6e747c] dark:text-slate-400 block">
                      {formatDateFr(rel.published_at)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </EditorialReveal>
        )}
      </article>

      <ImageLightbox
        src={lightboxImage?.src || null}
        alt={lightboxImage?.alt || article.title}
        caption={lightboxImage?.caption}
        onClose={() => setLightboxImage(null)}
      />
    </>
  );
}
