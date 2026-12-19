/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Search, X, Calendar, Lock } from 'lucide-react';
import { Article } from '../data/mockData';
import { formatDateFr, useNewsStore } from '../data/store';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  articles: Article[];
  onSelectArticle: (id: string) => void;
}

export function SearchModal({ isOpen, onClose, articles, onSelectArticle }: SearchModalProps) {
  const { categories, currentUser, guestAccess } = useNewsStore();
  const hasIdentifiedAccess = Boolean(currentUser || guestAccess);
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filteredArticles = articles.filter(art => {
    const q = query.toLowerCase();
    const matchesQuery = hasIdentifiedAccess
      ? art.title.toLowerCase().includes(q) ||
        art.excerpt.toLowerCase().includes(q) ||
        art.author.toLowerCase().includes(q) ||
        art.content.toLowerCase().includes(q)
      : art.title.toLowerCase().includes(q) ||
        art.category.toLowerCase().includes(q) ||
        art.author.toLowerCase().includes(q);

    const matchesCategory =
      selectedCategory === 'all' || art.category.toLowerCase() === selectedCategory.toLowerCase();

    return matchesQuery && matchesCategory;
  });

  const filterCats =
    categories.length > 0
      ? categories.slice(0, 7).map(c => c.name)
      : ['Actualité', 'Économie', 'Société', 'Sport', 'Culture', 'International'];

  return (
    <div className="fixed inset-0 z-50 bg-[#0b0e14]/70 backdrop-blur-sm flex items-start justify-center pt-12 sm:pt-20 px-4 overflow-y-auto">
      <div className="bg-[#faf9f6] dark:bg-[#121722] w-full max-w-2xl rounded-sm shadow-2xl border border-[#e3e0d6] dark:border-[#232a38] overflow-hidden flex flex-col max-h-[82vh]">
        {/* Search Input Bar */}
        <div className="p-4 sm:p-5 border-b border-[#e3e0d6] dark:border-[#232a38] flex items-center gap-3 bg-white dark:bg-[#0b0e14]">
          <Search className="w-5 h-5 text-[#277898] dark:text-[#53b4d8] flex-shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un article, un dossier, un journaliste..."
            className="flex-1 bg-transparent text-sm sm:text-base text-[#111315] dark:text-[#f4f2ed] placeholder:text-[#6e747c] focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-[#6e747c] hover:text-[#111315] dark:hover:text-white cursor-pointer"
              aria-label="Effacer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1.5 text-[#6e747c] hover:text-[#111315] dark:hover:text-white rounded-sm hover:bg-[#f3f1ec] dark:hover:bg-[#1a2130] transition-colors cursor-pointer"
            aria-label="Fermer la recherche"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Filter Tabs (Unboxed editorial tabs) */}
        <div className="px-4 py-2.5 bg-[#f3f1ec] dark:bg-[#151b28] border-b border-[#e3e0d6] dark:border-[#232a38] flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
          <span className="text-[10px] uppercase font-bold tracking-[0.16em] text-[#6e747c] dark:text-slate-400 mr-1 flex-shrink-0">
            Rubrique :
          </span>
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1 rounded-sm text-xs font-semibold flex-shrink-0 transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#277898] text-white'
                : 'bg-white dark:bg-[#121722] text-[#4b5159] dark:text-slate-300 hover:text-[#277898] border border-[#e3e0d6] dark:border-[#232a38]'
            }`}
          >
            Toutes
          </button>
          {filterCats.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-sm text-xs font-semibold flex-shrink-0 transition-colors cursor-pointer ${
                selectedCategory.toLowerCase() === cat.toLowerCase()
                  ? 'bg-[#277898] text-white'
                  : 'bg-white dark:bg-[#121722] text-[#4b5159] dark:text-slate-300 hover:text-[#277898] border border-[#e3e0d6] dark:border-[#232a38]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search Results List */}
        <div className="divide-y divide-[#e3e0d6] dark:divide-[#232a38] overflow-y-auto flex-1">
          {filteredArticles.length === 0 ? (
            <div className="py-14 px-6 text-center text-[#6e747c] dark:text-slate-400">
              <Search className="w-8 h-8 mx-auto mb-3 opacity-30" />
              <p className="font-serif text-lg font-semibold text-[#111315] dark:text-[#f4f2ed]">
                Aucun article ne correspond à votre recherche
              </p>
              <p className="text-xs text-[#6e747c] dark:text-slate-400 mt-1">
                Essayez d’autres mots-clés comme « cacao », « industrie » ou « Abobo ».
              </p>
            </div>
          ) : (
            filteredArticles.map(article => (
              <div
                key={article.id}
                onClick={() => {
                  onSelectArticle(article.id);
                  onClose();
                }}
                className="p-4 hover:bg-white dark:hover:bg-[#171d29] transition-colors cursor-pointer flex gap-4 group"
              >
                {article.image_url && (
                  <img
                    src={article.image_url}
                    alt={article.title}
                    className="w-20 h-16 object-cover object-center bg-[#ece8df] dark:bg-[#171d29] flex-shrink-0 border border-[#e3e0d6] dark:border-[#232a38]"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center flex-wrap gap-2 mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#277898] dark:text-[#53b4d8]">
                      {article.category}
                    </span>
                    {article.is_premium && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#9e7b3b] dark:text-[#d4af6a]">
                        <Lock className="w-2.5 h-2.5" />
                        Abonnés
                      </span>
                    )}
                    <span className="text-[11px] text-[#6e747c] dark:text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDateFr(article.published_at)}
                    </span>
                  </div>
                  <h4 className="font-serif text-sm sm:text-base font-bold text-[#111315] dark:text-[#f4f2ed] group-hover:text-[#277898] dark:group-hover:text-[#53b4d8] line-clamp-2 leading-snug">
                    {article.title}
                  </h4>
                  {hasIdentifiedAccess && (
                    <p className="text-xs text-[#575c63] dark:text-slate-400 line-clamp-1 mt-1">
                      {article.excerpt}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-[#f3f1ec] dark:bg-[#151b28] border-t border-[#e3e0d6] dark:border-[#232a38] text-xs text-[#575c63] dark:text-slate-400 flex items-center justify-between">
          <span className="font-mono text-[11px]">
            {filteredArticles.length} résultat{filteredArticles.length > 1 ? 's' : ''}
          </span>
          <span className="text-[11px]">Touche Échap pour fermer</span>
        </div>
      </div>
    </div>
  );
}
