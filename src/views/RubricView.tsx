/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Sparkles, Lock } from 'lucide-react';
import { Article, RUBRICS } from '../data/mockData';
import { formatDateFr, calculateReadingTime, useNewsStore } from '../data/store';
import { EditorialReveal, EditorialImageFrame } from '../components/EditorialMotion';

interface RubricViewProps {
  slug: string;
  articles: Article[];
  onSelectArticle: (id: string) => void;
  onBack: () => void;
}

export function RubricView({ slug, articles, onSelectArticle, onBack }: RubricViewProps) {
  const { categories, hasArticleAccess, currentUser, guestAccess } = useNewsStore();
  const [sortBy, setSortBy] = useState<'recent' | 'popular'>('recent');

  const dynamicCat = categories.find(c => c.slug === slug);
  const staticRubric = RUBRICS.find(r => r.slug === slug);

  const rubric = dynamicCat
    ? {
        slug: dynamicCat.slug,
        name: dynamicCat.name,
        section: 'Le Temps 18h',
        color: dynamicCat.color,
        description: dynamicCat.description
      }
    : staticRubric
    ? {
        ...staticRubric,
        description: `Retrouvez tous les reportages, décryptages et enquêtes de la rédaction du Temps sur la thématique ${staticRubric.name.toLowerCase()}.`
      }
    : {
        slug,
        name: slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, ' '),
        section: 'Le Temps 18h',
        color: '#277898',
        description: 'Retrouvez tous les reportages, décryptages et enquêtes de la rédaction du Temps.'
      };

  const normalizedSlug = slug.replace(/[éèê]/g, 'e').toLowerCase();

  const filtered = articles.filter(a => {
    const catSlug = a.category.toLowerCase().replace(/\s+/g, '-').replace(/[éèê]/g, 'e');
    return (
      catSlug === normalizedSlug ||
      a.category.toLowerCase() === rubric.name.toLowerCase() ||
      a.category.toLowerCase().includes(slug.replace(/-/g, ' ').toLowerCase())
    );
  });

  const sortedArticles = [...filtered].sort((a, b) => {
    if (sortBy === 'popular') return b.views - a.views;
    return new Date(b.published_at).getTime() - new Date(a.published_at).getTime();
  });

  return (
    <div className="w-full sm:max-w-7xl sm:mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      {/* En-tête éditorial de rubrique (sans texte fantôme en arrière-plan) */}
      <header
        className="bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-4 p-6 sm:p-10 space-y-4"
        style={{ borderTopColor: rubric.color }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onBack}
            className="inline-flex items-center space-x-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#575c63] dark:text-slate-300 hover:text-[#277898] dark:hover:text-[#53b4d8] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour à la Une</span>
          </button>

          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#6e747c] dark:text-slate-400">
            Rubrique · {rubric.section}
          </span>
        </div>

        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2.5">
            <span
              className="w-3 h-3 rounded-xs shrink-0"
              style={{ backgroundColor: rubric.color }}
            />
            <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#111315] dark:text-[#f4f2ed] tracking-tight">
              {rubric.name}
            </h1>
          </div>

          <p className="text-sm sm:text-base text-[#4b5159] dark:text-slate-300 leading-relaxed">
            {rubric.description}
          </p>
        </div>
      </header>

      {/* Barre de tri */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#111315] dark:border-[#364155] border-b border-b-[#e3e0d6] dark:border-b-[#232a38] py-3 text-xs">
        <span className="font-semibold text-[#111315] dark:text-slate-200">
          {sortedArticles.length} article{sortedArticles.length > 1 ? 's' : ''} publié{sortedArticles.length > 1 ? 's' : ''}
        </span>

        <div className="flex items-center space-x-2">
          <span className="text-[#6e747c] dark:text-slate-400">Trier :</span>
          <button
            onClick={() => setSortBy('recent')}
            className={`px-3 py-1 rounded-sm font-semibold transition-colors cursor-pointer ${
              sortBy === 'recent'
                ? 'bg-[#277898] text-white'
                : 'text-[#4b5159] dark:text-slate-300 hover:bg-[#f3f1ec] dark:hover:bg-[#1a2130]'
            }`}
          >
            Plus récents
          </button>
          <button
            onClick={() => setSortBy('popular')}
            className={`px-3 py-1 rounded-sm font-semibold transition-colors cursor-pointer ${
              sortBy === 'popular'
                ? 'bg-[#277898] text-white'
                : 'text-[#4b5159] dark:text-slate-300 hover:bg-[#f3f1ec] dark:hover:bg-[#1a2130]'
            }`}
          >
            Plus consultés
          </button>
        </div>
      </div>

      {/* Grille des articles */}
      {sortedArticles.length === 0 ? (
        <div className="py-16 px-4 text-center text-[#6e747c] dark:text-slate-400 space-y-3 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38]">
          <Sparkles className="w-9 h-9 mx-auto opacity-30 text-[#277898]" />
          <p className="font-serif text-lg font-bold text-[#111315] dark:text-slate-200">
            Aucun article dans cette rubrique pour le moment
          </p>
          <p className="text-xs text-[#6e747c] dark:text-slate-400">
            Nos journalistes préparent les prochains dossiers pour cette section.
          </p>
          <button
            onClick={onBack}
            className="mt-4 px-5 py-2.5 bg-[#277898] hover:bg-[#111315] text-white rounded-sm text-xs font-bold uppercase tracking-[0.14em] cursor-pointer transition-colors"
          >
            Retour au Temps 18h
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
          {sortedArticles.map(article => (
            <EditorialReveal key={article.id}>
              <article
                onClick={() => onSelectArticle(article.id)}
                className="group cursor-pointer flex flex-col justify-between h-full border-b border-[#e3e0d6] dark:border-[#232a38] pb-6 space-y-4"
              >
                <div className="space-y-3">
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
                    <span className="text-[#277898] dark:text-[#53b4d8]">{article.category}</span>
                    {article.is_premium && (
                      <span className="inline-flex items-center gap-1 text-[#9e7b3b] dark:text-[#d4af6a]">
                        <Lock className="w-2.5 h-2.5" />
                        Abonnés
                      </span>
                    )}
                  </div>

                  <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed] group-hover:text-[#277898] dark:group-hover:text-[#53b4d8] transition-colors leading-snug line-clamp-2">
                    {article.title}
                  </h2>

                  {(currentUser || guestAccess) && (
                    <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 line-clamp-3 leading-relaxed">
                      {article.excerpt}
                    </p>
                  )}
                </div>

                <div className="pt-2 flex items-center justify-between text-[11px] text-[#6e747c] dark:text-slate-400 gap-2">
                  <div className="flex items-center space-x-2 min-w-0">
                    <span className="font-semibold text-[#111315] dark:text-slate-200 truncate">
                      {article.author?.trim() || formatDateFr(article.published_at)}
                    </span>
                    <span className="hidden sm:inline">· {calculateReadingTime(article.content)} min</span>
                  </div>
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
            </EditorialReveal>
          ))}
        </div>
      )}
    </div>
  );
}
