/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Eye,
  Play,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Lock
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Article, Edition, BRAND_ASSETS, RUBRICS } from '../data/mockData';
import { formatDateFr, calculateReadingTime, useNewsStore } from '../data/store';
import {
  HEADLINE_ROTATION_INTERVAL_MS,
  getFeaturedHeadlinePool,
  getMsUntilNextHeadlineRotation,
  getScheduledHeadlineIndex
} from '../data/headlineRotation';
import { MinimalVideoPlayer } from '../components/MinimalVideoPlayer';
import { EditorialReveal, EditorialImageFrame } from '../components/EditorialMotion';

interface HomeViewProps {
  articles: Article[];
  editions: Edition[];
  bookmarks: string[];
  onToggleBookmark: (id: string) => void;
  onSelectArticle: (id: string) => void;
  onNavigate: (route: string) => void;
}

export function HomeView({
  articles,
  bookmarks,
  onToggleBookmark,
  onSelectArticle,
  onNavigate
}: HomeViewProps) {
  const { categories, hasArticleAccess, currentUser, guestAccess } = useNewsStore();
  const isVisitor = !currentUser && !guestAccess;

  const featuredPool = useMemo(() => getFeaturedHeadlinePool(articles), [articles]);
  const [rotationSlot, setRotationSlot] = useState<number>(() =>
    getScheduledHeadlineIndex(Date.now(), Math.max(1, getFeaturedHeadlinePool(articles).length))
  );
  const [manualOffset, setManualOffset] = useState<number>(0);

  useEffect(() => {
    const poolLength = featuredPool.length;
    if (poolLength <= 1) return;

    const syncSlot = () => {
      setRotationSlot(getScheduledHeadlineIndex(Date.now(), poolLength, HEADLINE_ROTATION_INTERVAL_MS));
      setManualOffset(0);
    };

    syncSlot();

    let timeoutId: number | undefined;
    const scheduleNext = () => {
      const delay = getMsUntilNextHeadlineRotation(Date.now(), HEADLINE_ROTATION_INTERVAL_MS);
      timeoutId = window.setTimeout(() => {
        syncSlot();
        scheduleNext();
      }, delay + 50);
    };

    scheduleNext();
    return () => {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [featuredPool.length]);

  const activeFeaturedIndex =
    featuredPool.length > 0
      ? ((rotationSlot + manualOffset) % featuredPool.length + featuredPool.length) % featuredPool.length
      : 0;
  const featuredArticle = featuredPool[activeFeaturedIndex] || articles[0];
  const mostReadArticles = [...articles].sort((a, b) => b.views - a.views).slice(0, 5);

  const getArticlesForCategory = (categoryName: string, slug?: string) => {
    const normalizedSlug = slug ? slug.replace(/[éèê]/g, 'e') : '';
    return articles
      .filter(a => {
        const catSlug = a.category.toLowerCase().replace(/\s+/g, '-').replace(/[éèê]/g, 'e');
        if (normalizedSlug && catSlug === normalizedSlug) {
          return true;
        }
        return a.category.toLowerCase() === categoryName.toLowerCase();
      })
      .sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime());
  };

  const getRubricColor = (catName: string) => {
    const dyn = categories.find(c => c.name.toLowerCase() === catName.toLowerCase());
    if (dyn) return dyn.color;
    const rub = RUBRICS.find(r => r.name.toLowerCase() === catName.toLowerCase());
    return rub ? rub.color : '#277898';
  };

  const flashInfoArticle = getArticlesForCategory('Flash info', 'flash-info')[0];
  const faitsDiversArticle = getArticlesForCategory('Faits divers', 'faits-divers')[0];
  const portraitsArticle = getArticlesForCategory('Portraits', 'portraits')[0];
  const threeRubricArticles = [
    { rubric: 'Flash info', slug: 'flash-info', article: flashInfoArticle, color: getRubricColor('Flash info') },
    { rubric: 'Faits divers', slug: 'faits-divers', article: faitsDiversArticle, color: getRubricColor('Faits divers') },
    { rubric: 'Portraits', slug: 'portraits', article: portraitsArticle, color: getRubricColor('Portraits') }
  ];

  const accueilRubrics = categories;

  return (
    <div className="px-4 pt-6 sm:px-0 sm:pt-2 space-y-12 sm:space-y-16 pb-16">
      {/* SECTION 1 : GRANDE UNE ÉDITORIALE & COLONNE « LES PLUS LUS » */}
      <section className="border-b border-[#e3e0d6] dark:border-[#232a38] pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-0 lg:divide-x lg:divide-[#e3e0d6] dark:lg:divide-[#232a38] items-start">
          {/* Colonne principale (8 cols) */}
          <div className="lg:col-span-8 lg:pr-10 space-y-10">
            {featuredArticle && (
              <EditorialReveal yOffset={12}>
                <AnimatePresence mode="wait">
                  <motion.article
                    key={featuredArticle.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="group cursor-pointer space-y-4"
                    onClick={() => onSelectArticle(featuredArticle.id)}
                  >
                    {/* Kicker éditorial épuré sans pillule + navigation À la une */}
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <span className="editorial-kicker text-[#277898] dark:text-[#53b4d8]">
                          <span
                            className="w-2 h-2 rounded-xs inline-block"
                            style={{ backgroundColor: getRubricColor(featuredArticle.category) }}
                          />
                          {featuredArticle.category}
                        </span>
                        <span className="text-[#c8c3b8] dark:text-slate-600">·</span>
                        <span className="font-bold uppercase tracking-[0.16em] text-red-700 dark:text-red-400">
                          À la une
                        </span>
                        {featuredArticle.is_premium && (
                          <>
                            <span className="text-[#c8c3b8] dark:text-slate-600">·</span>
                            <span className="inline-flex items-center gap-1 font-bold uppercase tracking-[0.14em] text-[#9e7b3b] dark:text-[#d4af6a]">
                              <Lock className="w-3 h-3" />
                              Abonnés
                            </span>
                          </>
                        )}
                        <span className="text-[#c8c3b8] dark:text-slate-600">·</span>
                        <span className="text-[#6e747c] dark:text-slate-400">
                          {formatDateFr(featuredArticle.published_at)}
                        </span>
                      </div>

                      {featuredPool.length > 1 && (
                        <div
                          className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6e747c] dark:text-slate-400"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="tabular-nums mr-1">
                            {String(activeFeaturedIndex + 1).padStart(2, '0')} / {String(featuredPool.length).padStart(2, '0')}
                          </span>
                          <button
                            type="button"
                            onClick={() => setManualOffset(prev => prev - 1)}
                            className="p-1 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] hover:border-[#277898] hover:text-[#277898] dark:hover:text-[#53b4d8] transition-colors cursor-pointer"
                            aria-label="Titre à la une précédent"
                            title="Titre à la une précédent"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setManualOffset(prev => prev + 1)}
                            className="p-1 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] hover:border-[#277898] hover:text-[#277898] dark:hover:text-[#53b4d8] transition-colors cursor-pointer"
                            aria-label="Titre à la une suivant"
                            title="Titre à la une suivant"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Grand Titre Serif */}
                    <h1 className="font-serif text-3xl sm:text-4xl md:text-[44px] font-bold text-[#111315] dark:text-[#f4f2ed] group-hover:text-[#277898] dark:group-hover:text-[#53b4d8] transition-colors leading-[1.09] tracking-[-0.015em]">
                      {featuredArticle.title}
                    </h1>

                  {/* Chapô réservé aux membres connectés */}
                  {isVisitor ? (
                    <p className="text-sm italic text-[#6e747c] dark:text-slate-400">
                      Connectez-vous ou créez un compte pour consulter le résumé et l’article complet.
                    </p>
                  ) : (
                    <p className="text-[#4b5159] dark:text-slate-300 text-base sm:text-lg leading-relaxed max-w-3xl">
                      {featuredArticle.excerpt}
                    </p>
                  )}

                  {/* Photographie principale */}
                  {featuredArticle.image_url && (
                    <figure className="pt-1 space-y-2">
                      <EditorialImageFrame
                        src={featuredArticle.image_url}
                        alt={featuredArticle.title}
                        aspectClassName="aspect-[16/10]"
                        imgClassName="object-contain object-center"
                        className="border border-[#e3e0d6] dark:border-[#232a38] bg-[#e8eaee] dark:bg-[#121722]"
                      />
                      <figcaption className="text-[11px] text-[#6e747c] dark:text-slate-400 italic flex items-center justify-between">
                        <span>Fig. — Photo Le Temps / Rédaction Abidjan</span>
                      </figcaption>
                    </figure>
                  )}

                  {/* Signature & action Voir plus */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#e3e0d6] dark:border-[#232a38] text-xs text-[#575c63] dark:text-slate-400">
                    <div className="flex items-center flex-wrap gap-x-3 gap-y-1">
                      {featuredArticle.author?.trim() && (
                        <>
                          <span className="font-semibold text-[#111315] dark:text-[#f4f2ed]">
                            Par {featuredArticle.author}
                          </span>
                          <span>·</span>
                        </>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {calculateReadingTime(featuredArticle.content)} min de lecture
                      </span>
                      <span className="hidden sm:inline">·</span>
                      <span className="hidden sm:flex items-center gap-1 tabular-nums">
                        <Eye className="w-3.5 h-3.5" />
                        {featuredArticle.views.toLocaleString('fr-FR')} lectures
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectArticle(featuredArticle.id);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#277898] hover:bg-[#111315] dark:hover:bg-[#358cae] text-white text-[11px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
                      >
                        {!hasArticleAccess(featuredArticle.id) && <Lock className="w-3 h-3" />}
                        <span>Voir plus</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleBookmark(featuredArticle.id);
                        }}
                        className="p-2 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] hover:border-[#277898] dark:hover:border-[#53b4d8] transition-colors cursor-pointer text-[#575c63] dark:text-slate-400"
                        title="Sauvegarder"
                        aria-label="Sauvegarder l'article"
                      >
                        {bookmarks.includes(featuredArticle.id) ? (
                          <BookmarkCheck className="w-4 h-4 text-[#277898] dark:text-[#53b4d8]" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  </motion.article>
                </AnimatePresence>
              </EditorialReveal>
            )}

            {/* 3 Rubriques phares séparées par filets verticaux */}
            <EditorialReveal delay={0.08}>
              <div className="pt-8 border-t-2 border-[#111315] dark:border-[#364155]">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0 md:divide-x md:divide-[#e3e0d6] dark:md:divide-[#232a38]">
                  {threeRubricArticles.map(({ rubric, slug, article, color }, idx) =>
                    article && (
                      <article
                        key={rubric}
                        onClick={() => onSelectArticle(article.id)}
                        className={`group cursor-pointer flex flex-col justify-between space-y-3 ${
                          idx === 0
                            ? 'md:pr-6'
                            : idx === 1
                            ? 'md:px-6'
                            : 'md:pl-6'
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="editorial-kicker text-[#111315] dark:text-[#f4f2ed]">
                              <span
                                className="w-1.5 h-1.5 rounded-xs"
                                style={{ backgroundColor: color }}
                              />
                              {rubric}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onNavigate(`rubrique:${slug}`);
                              }}
                              className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6e747c] dark:text-slate-400 hover:text-[#277898] dark:hover:text-[#53b4d8] flex items-center gap-0.5 cursor-pointer"
                            >
                              <span>Rubrique</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="relative">
                            {article.image_url ? (
                              <EditorialImageFrame
                                src={article.image_url}
                                alt={article.title}
                                aspectClassName="aspect-[16/10]"
                                imgClassName="object-contain object-center"
                                className="border border-[#e3e0d6] dark:border-[#232a38] bg-[#ece8df] dark:bg-[#121722]"
                              />
                            ) : (
                              <div className="aspect-[16/10] bg-[#f3f1ec] dark:bg-[#171d29] flex items-center justify-center border border-[#e3e0d6] dark:border-[#232a38]">
                                <span className="font-serif italic text-xs text-[#6e747c]">Le Temps</span>
                              </div>
                            )}
                          </div>

                          <h2 className="font-serif text-lg font-bold text-[#111315] dark:text-[#f4f2ed] group-hover:text-[#277898] dark:group-hover:text-[#53b4d8] transition-colors leading-snug line-clamp-2">
                            {article.title}
                          </h2>
                          {!isVisitor && (
                            <p className="text-xs text-[#575c63] dark:text-slate-400 line-clamp-2 leading-relaxed">
                              {article.excerpt}
                            </p>
                          )}
                        </div>

                        <div className="text-[11px] text-[#6e747c] dark:text-slate-400 flex items-center justify-between pt-2.5 border-t border-[#e3e0d6]/70 dark:border-[#232a38] gap-2">
                          <span className="truncate">{formatDateFr(article.published_at)}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectArticle(article.id);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#277898] dark:text-[#53b4d8] hover:underline shrink-0 cursor-pointer"
                          >
                            {!hasArticleAccess(article.id) && <Lock className="w-2.5 h-2.5" />}
                            <span>Voir plus</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </article>
                    )
                  )}
                </div>
              </div>
            </EditorialReveal>
          </div>

          {/* Colonne de droite : Palmarès numéroté « Les plus lus » (4 cols) */}
          <aside className="lg:col-span-4 lg:pl-10 space-y-8">
            <EditorialReveal delay={0.1}>
              <div className="space-y-4">
                <div className="flex items-baseline justify-between border-b-2 border-[#111315] dark:border-[#364155] pb-2.5">
                  <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#111315] dark:text-[#f4f2ed]">
                    Les plus lus
                  </h2>
                  <span className="font-serif italic text-xs text-[#6e747c] dark:text-slate-400">
                    Sélection du jour
                  </span>
                </div>

                <div className="divide-y divide-[#e3e0d6] dark:divide-[#232a38]">
                  {mostReadArticles.map((article, index) => (
                    <div
                      key={article.id}
                      onClick={() => onSelectArticle(article.id)}
                      className="py-4 first:pt-2 last:pb-1 flex items-start gap-4 group cursor-pointer"
                    >
                      <span className="font-serif text-2xl font-bold text-[#277898]/40 dark:text-[#53b4d8]/40 group-hover:text-[#277898] dark:group-hover:text-[#53b4d8] transition-colors leading-none tabular-nums select-none pt-0.5">
                        {String(index + 1).padStart(2, '0')}
                      </span>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#277898] dark:text-[#53b4d8]">
                            {article.category}
                          </span>
                          {article.is_premium && (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-[#9e7b3b] dark:text-[#d4af6a] uppercase tracking-wider">
                              <Lock className="w-2.5 h-2.5" />
                              Abonnés
                            </span>
                          )}
                        </div>
                        <h3 className="font-serif text-sm sm:text-[15px] font-bold text-[#111315] dark:text-[#f4f2ed] group-hover:text-[#277898] dark:group-hover:text-[#53b4d8] transition-colors line-clamp-2 leading-snug">
                          {article.title}
                        </h3>
                        <span className="text-[11px] text-[#6e747c] dark:text-slate-400 tabular-nums block">
                          {article.views.toLocaleString('fr-FR')} lectures
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </EditorialReveal>

            {/* Encart Soutien éditorial */}
            <EditorialReveal delay={0.16}>
              <div className="bg-[#111620] text-[#f4f2ed] p-6 border-t-2 border-[#9e7b3b] space-y-3.5">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d4af6a] block">
                  Soutien à la rédaction
                </span>
                <h3 className="font-serif text-xl font-bold leading-snug text-white">
                  Soutenez le journalisme d’investigation en Côte d’Ivoire
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Accédez à l’intégralité des enquêtes, éditions PDF et archives dès 1 200 FCFA par semaine ou 4 000 FCFA par mois via Wave, Orange Money, MTN, PayPal, Apple Pay ou Carte bancaire.
                </p>
                <button
                  onClick={() => onNavigate('abonnement')}
                  className="w-full py-2.5 bg-[#277898] hover:bg-[#358cae] text-white font-bold text-[11px] uppercase tracking-[0.15em] rounded-sm transition-colors cursor-pointer"
                >
                  Découvrir nos offres
                </button>
              </div>
            </EditorialReveal>
          </aside>
        </div>
      </section>

      {/* SECTION VIDÉO & TALK-SHOW : BANDEAU CINÉMA */}
      <EditorialReveal>
        <section className="bg-[#111620] text-[#f4f2ed] -mx-4 sm:mx-0 px-4 py-8 sm:p-10 border-y sm:border border-[#232a38] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-center gap-4">
              <div className="bg-white p-2 rounded-sm inline-flex items-center justify-center shrink-0">
                <img
                  src="/assets/aistudio/IOJO_8aa94228.png"
                  alt="Résiste — Média de convictions"
                  className="h-9 w-9 sm:h-11 sm:w-11 object-contain"
                />
              </div>
              <div>
                <div className="hidden sm:flex items-center space-x-2 text-[#53b4d8] font-bold text-[10px] uppercase tracking-[0.2em]">
                  <Play className="w-3 h-3 fill-[#53b4d8]" />
                  <span>Vidéo & Talk-Show</span>
                </div>
                <h2 className="font-serif text-xl sm:text-3xl font-bold tracking-tight text-white mt-0.5">
                  RESISTE MEDIA
                </h2>
              </div>
            </div>

            <button
              onClick={() => onNavigate('emission')}
              className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer self-start sm:self-auto"
            >
              <span>Voir tous les épisodes</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 items-center">
            <div className="lg:col-span-8">
              <MinimalVideoPlayer
                videoId={BRAND_ASSETS.featuredVideoId}
                title="PDCI-RDA : le parti réagit au jugement et appelle à la mobilisation à Daoukro"
                badge="RESISTE MEDIA"
              />
            </div>

            <div className="lg:col-span-4 space-y-3 sm:space-y-4">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d4af6a]">
                Vidéo récente · Résiste Média
              </span>
              <h3 className="font-serif text-xl sm:text-2xl font-bold leading-snug text-white">
                PDCI-RDA : le parti réagit au jugement et appelle à la mobilisation à Daoukro
              </h3>
              <p className="hidden sm:block text-sm text-slate-300 leading-relaxed">
                Le PDCI-RDA a réagi, ce jeudi 17 décembre 2026, au jugement du tribunal de première instance d’Abidjan annulant l’élection de Tidjane Thiam à la présidence du parti. Déclaration officielle lue par le secrétaire exécutif en chef Yapo Calice.
              </p>
              <div className="hidden sm:flex pt-1 items-center space-x-3 text-xs text-slate-400">
                <span>Chaîne YouTube @resistemedia</span>
                <span>·</span>
                <span>17 décembre 2026</span>
              </div>
              <button
                onClick={() => onNavigate('emission')}
                className="mt-2 px-5 py-2.5 bg-[#277898] hover:bg-[#358cae] text-white font-bold text-[11px] uppercase tracking-[0.14em] rounded-sm transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Ouvrir la chaîne vidéo</span>
              </button>
            </div>
          </div>
        </section>
      </EditorialReveal>

      {/* RUBRIQUES EN RYTHME ÉDITORIAL ALTERNÉ */}
      <div className="space-y-14">
        {accueilRubrics.map((rubric, rubricIdx) => {
          const rubricArticles = getArticlesForCategory(rubric.name, rubric.slug);
          if (rubricArticles.length === 0) return null;

          const sliceThree = rubricArticles.slice(0, 3);
          const useFeatureLayout = rubricIdx % 2 === 0 && sliceThree.length >= 2;

          return (
            <EditorialReveal key={rubric.slug}>
              <section className="space-y-6 pt-2">
                {/* En-tête de rubrique style presse */}
                <div className="border-t-2 border-[#111315] dark:border-[#364155] border-b border-b-[#e3e0d6] dark:border-b-[#232a38] py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center space-x-3">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: rubric.color }}
                    />
                    <h2 className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#111315] dark:text-[#f4f2ed]">
                      {rubric.name}
                    </h2>
                  </div>

                  <button
                    onClick={() => onNavigate(`rubrique:${rubric.slug}`)}
                    className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#277898] dark:text-[#53b4d8] hover:text-[#111315] dark:hover:text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Tout voir</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {useFeatureLayout ? (
                  /* Disposition A : Grand article vedette (7 cols) + pile typographique à droite (5 cols) */
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-0 lg:divide-x lg:divide-[#e3e0d6] dark:lg:divide-[#232a38]">
                    {/* Article vedette de rubrique */}
                    {(() => {
                      const lead = sliceThree[0];
                      return (
                        <article
                          onClick={() => onSelectArticle(lead.id)}
                          className="lg:col-span-7 lg:pr-8 group cursor-pointer space-y-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
                            <div className="sm:col-span-6">
                              {lead.image_url ? (
                                <EditorialImageFrame
                                  src={lead.image_url}
                                  alt={lead.title}
                                  aspectClassName="aspect-[4/3]"
                                  imgClassName="object-contain object-center"
                                  className="border border-[#e3e0d6] dark:border-[#232a38] bg-[#ece8df] dark:bg-[#121722]"
                                />
                              ) : (
                                <div className="aspect-[4/3] bg-[#f3f1ec] dark:bg-[#171d29] flex items-center justify-center border border-[#e3e0d6] dark:border-[#232a38]">
                                  <span className="font-serif italic text-xs text-[#6e747c]">Le Temps</span>
                                </div>
                              )}
                            </div>

                            <div className="sm:col-span-6 space-y-2.5 flex flex-col justify-between h-full">
                              <div className="space-y-2">
                                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em]">
                                  <span className="text-[#277898] dark:text-[#53b4d8]">{lead.category}</span>
                                  {lead.is_premium && (
                                    <span className="inline-flex items-center gap-0.5 text-[#9e7b3b] dark:text-[#d4af6a]">
                                      · <Lock className="w-2.5 h-2.5" /> Abonnés
                                    </span>
                                  )}
                                </div>
                                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#111315] dark:text-[#f4f2ed] group-hover:text-[#277898] dark:group-hover:text-[#53b4d8] transition-colors leading-snug">
                                  {lead.title}
                                </h3>
                                {!isVisitor && (
                                  <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 leading-relaxed line-clamp-3">
                                    {lead.excerpt}
                                  </p>
                                )}
                              </div>

                              <div className="pt-2 flex items-center justify-between text-[11px] text-[#6e747c] dark:text-slate-400">
                                <span className="truncate">{lead.author?.trim() || formatDateFr(lead.published_at)}</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectArticle(lead.id);
                                  }}
                                  className="inline-flex items-center gap-1 font-bold text-[#277898] dark:text-[#53b4d8] hover:underline shrink-0 cursor-pointer"
                                >
                                  {!hasArticleAccess(lead.id) && <Lock className="w-2.5 h-2.5" />}
                                  <span>Voir plus</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })()}

                    {/* Pile d'articles secondaires */}
                    <div className="lg:col-span-5 lg:pl-8 divide-y divide-[#e3e0d6] dark:divide-[#232a38]">
                      {sliceThree.slice(1).map((article) => (
                        <article
                          key={article.id}
                          onClick={() => onSelectArticle(article.id)}
                          className="py-4 first:pt-0 last:pb-0 group cursor-pointer flex gap-4 items-start"
                        >
                          {article.image_url && (
                            <div className="w-24 sm:w-28 shrink-0">
                              <EditorialImageFrame
                                src={article.image_url}
                                alt={article.title}
                                aspectClassName="aspect-[4/3]"
                                imgClassName="object-contain object-center"
                                className="border border-[#e3e0d6] dark:border-[#232a38] bg-[#ece8df] dark:bg-[#121722]"
                              />
                            </div>
                          )}
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em]">
                              <span className="text-[#6e747c] dark:text-slate-400">
                                {formatDateFr(article.published_at)}
                              </span>
                              {article.is_premium && (
                                <span className="inline-flex items-center gap-0.5 text-[#9e7b3b] dark:text-[#d4af6a]">
                                  · <Lock className="w-2.5 h-2.5" /> Abonnés
                                </span>
                              )}
                            </div>
                            <h3 className="font-serif text-base font-bold text-[#111315] dark:text-[#f4f2ed] group-hover:text-[#277898] dark:group-hover:text-[#53b4d8] transition-colors leading-snug line-clamp-2">
                              {article.title}
                            </h3>
                            <div className="flex items-center justify-between pt-1 text-[11px]">
                              {article.author?.trim() ? (
                                <span className="text-[#6e747c] dark:text-slate-400 truncate">
                                  {article.author}
                                </span>
                              ) : (
                                <span />
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectArticle(article.id);
                                }}
                                className="inline-flex items-center gap-1 font-bold text-[#277898] dark:text-[#53b4d8] hover:underline shrink-0 cursor-pointer"
                              >
                                {!hasArticleAccess(article.id) && <Lock className="w-2.5 h-2.5" />}
                                <span>Voir plus</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* Disposition B : Bandeau 3 colonnes séparées par des filets */
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-0 md:divide-x md:divide-[#e3e0d6] dark:md:divide-[#232a38]">
                    {sliceThree.map((article, colIdx) => (
                      <article
                        key={article.id}
                        onClick={() => onSelectArticle(article.id)}
                        className={`space-y-3 group cursor-pointer flex flex-col justify-between ${
                          colIdx === 0
                            ? 'md:pr-6'
                            : colIdx === 1
                            ? 'md:px-6'
                            : 'md:pl-6'
                        }`}
                      >
                        <div className="space-y-2.5">
                          {article.image_url ? (
                            <EditorialImageFrame
                              src={article.image_url}
                              alt={article.title}
                              aspectClassName="aspect-[16/10]"
                              imgClassName="object-contain object-center"
                              className="border border-[#e3e0d6] dark:border-[#232a38] bg-[#ece8df] dark:bg-[#121722]"
                            />
                          ) : (
                            <div className="aspect-[16/10] bg-[#f3f1ec] dark:bg-[#171d29] flex items-center justify-center border border-[#e3e0d6] dark:border-[#232a38]">
                              <span className="font-serif italic text-xs text-[#6e747c]">Le Temps</span>
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.14em]">
                            <span className="text-[#277898] dark:text-[#53b4d8]">
                              {article.category}
                            </span>
                            {article.is_premium && (
                              <span className="inline-flex items-center gap-0.5 text-[#9e7b3b] dark:text-[#d4af6a]">
                                <Lock className="w-2.5 h-2.5" />
                                Abonnés
                              </span>
                            )}
                          </div>

                          <h3 className="font-serif text-lg font-bold text-[#111315] dark:text-[#f4f2ed] group-hover:text-[#277898] dark:group-hover:text-[#53b4d8] transition-colors leading-snug line-clamp-2">
                            {article.title}
                          </h3>
                          {!isVisitor && (
                            <p className="text-xs text-[#4b5159] dark:text-slate-300 line-clamp-2 leading-relaxed">
                              {article.excerpt}
                            </p>
                          )}
                        </div>

                        <div className="text-[11px] text-[#6e747c] dark:text-slate-400 flex items-center justify-between gap-2 pt-2.5 border-t border-[#e3e0d6]/70 dark:border-[#232a38]">
                          <span className="truncate">{article.author?.trim() || formatDateFr(article.published_at)}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectArticle(article.id);
                            }}
                            className="inline-flex items-center gap-1 font-bold text-[#277898] dark:text-[#53b4d8] hover:underline shrink-0 cursor-pointer"
                          >
                            {!hasArticleAccess(article.id) && <Lock className="w-2.5 h-2.5" />}
                            <span>Voir plus</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </EditorialReveal>
          );
        })}
      </div>
    </div>
  );
}
