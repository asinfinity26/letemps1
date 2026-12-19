/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ArrowRight, Newspaper, Maximize2, Clock } from 'lucide-react';
import { Edition, REVUE_DE_PRESSE_COVERS } from '../data/mockData';
import { formatDateFr } from '../data/store';
import { EditorialReveal } from '../components/EditorialMotion';
import { ImageLightbox } from '../components/ImageLightbox';

interface KiosqueViewProps {
  editions: Edition[];
  onNavigate: (route: string) => void;
  onSelectArticle?: (id: string) => void;
}

export function KiosqueView({ editions, onNavigate, onSelectArticle }: KiosqueViewProps) {
  const [selectedEdition, setSelectedEdition] = useState<Edition>(editions[0]);
  const [lightboxCover, setLightboxCover] = useState<{ src: string; alt: string; caption?: string } | null>(null);

  useEffect(() => {
    if (editions.length > 0 && (!selectedEdition || !editions.some(e => e.id === selectedEdition.id))) {
      setSelectedEdition(editions[0]);
    }
  }, [editions, selectedEdition]);

  if (!selectedEdition) return null;

  const openCoverLightbox = (edition: Edition) => {
    setLightboxCover({
      src: edition.cover_image_url,
      alt: `${edition.title} — N° ${edition.number}`,
      caption: `${edition.title} · N° ${edition.number} (${formatDateFr(edition.date)}) — ${edition.page_count} pages`
    });
  };

  return (
    <div className="w-full sm:max-w-7xl sm:mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-12">
      {/* Kiosque Masthead */}
      <div className="border-b-2 border-[#111315] dark:border-[#364155] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#277898] dark:text-[#53b4d8]">
            Kiosque Numérique
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#111315] dark:text-[#f4f2ed] tracking-tight mt-1">
            Les Éditions du Temps
          </h1>
          <p className="text-sm text-[#4b5159] dark:text-slate-300 mt-2 max-w-2xl leading-relaxed">
            Consultez les dernières Unes du quotidien Le Temps et de l’édition Le Temps Week-end en haute définition. Cliquez sur une couverture pour l’agrandir en entier.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('abonnement')}
          className="px-5 py-2.5 rounded-sm bg-[#277898] hover:bg-[#111315] dark:hover:bg-[#358cae] text-white font-bold text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer self-start md:self-auto"
        >
          Accès Abonnés
        </button>
      </div>

      {/* Présentation de l'édition sélectionnée (contraste élevé Light/Dark) */}
      <EditorialReveal>
        <div className="bg-[#111620] text-[#f4f2ed] p-6 sm:p-10 border border-[#232a38] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex flex-col items-center">
            <button
              type="button"
              onClick={() => openCoverLightbox(selectedEdition)}
              data-testid="kiosque-featured-cover-btn"
              className="group relative max-w-sm w-full aspect-[3/4] bg-[#171d29] overflow-hidden shadow-2xl border border-white/15 cursor-zoom-in"
              title="Cliquer pour agrandir la Une en entier"
            >
              <img
                src={selectedEdition.cover_image_url}
                alt={selectedEdition.title}
                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
              />
              <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-black/80 text-white text-[11px] font-sans font-bold uppercase tracking-wider backdrop-blur-sm border border-white/20">
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Agrandir la Une</span>
              </span>
            </button>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <span className="text-[11px] text-[#53b4d8] font-bold uppercase tracking-[0.2em] block">
                {formatDateFr(selectedEdition.date)} · N° {selectedEdition.number}
              </span>
              <h2 className="font-serif text-2xl sm:text-4xl font-bold tracking-tight leading-snug text-white">
                {selectedEdition.title}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                {selectedEdition.summary}
              </p>
              <span className="text-xs text-slate-400 font-mono block">
                {selectedEdition.page_count} pages · Format Journal Haute Définition
              </span>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-4">
              <button
                type="button"
                onClick={() => openCoverLightbox(selectedEdition)}
                data-testid="kiosque-enlarge-btn"
                className="w-full sm:w-auto px-7 py-3.5 rounded-sm bg-[#277898] hover:bg-[#358cae] text-white font-bold text-xs uppercase tracking-[0.15em] transition-colors flex items-center justify-center space-x-2.5 cursor-pointer"
              >
                <Maximize2 className="w-4 h-4" />
                <span>Agrandir la Une</span>
              </button>

              <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm border border-white/15 bg-white/5 text-xs text-slate-300">
                <Clock className="w-4 h-4 text-[#53b4d8] shrink-0" />
                <span>Version PDF bientôt disponible</span>
              </div>
            </div>
          </div>
        </div>
      </EditorialReveal>

      {/* Grille des parutions récentes */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b-2 border-[#111315] dark:border-[#364155] pb-3">
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#111315] dark:text-[#f4f2ed]">
            Archives des parutions récentes
          </h3>
          <span className="text-xs text-[#6e747c] dark:text-slate-400 hidden sm:inline">
            Classées de la plus récente à la plus ancienne
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          {editions.map(ed => (
            <div
              key={ed.id}
              onClick={() => setSelectedEdition(ed)}
              className={`p-4 border transition-colors cursor-pointer flex flex-col justify-between group ${
                selectedEdition.id === ed.id
                  ? 'border-[#277898] bg-white dark:bg-[#121722] ring-1 ring-[#277898]'
                  : 'border-[#e3e0d6] dark:border-[#232a38] bg-white dark:bg-[#121722] hover:border-[#277898]/60'
              }`}
            >
              <div className="space-y-3">
                <div className="aspect-[3/4] bg-[#ece8df] dark:bg-[#171d29] overflow-hidden border border-[#e3e0d6] dark:border-[#232a38]">
                  <img
                    src={ed.cover_image_url}
                    alt={ed.title}
                    className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                  />
                </div>
                <div>
                  <span className="text-[10px] font-mono text-[#6e747c] dark:text-slate-400 block">
                    N° {ed.number} · {formatDateFr(ed.date)}
                  </span>
                  <h4 className="font-serif font-bold text-base text-[#111315] dark:text-[#f4f2ed] group-hover:text-[#277898] dark:group-hover:text-[#53b4d8] transition-colors line-clamp-2 mt-0.5">
                    {ed.title}
                  </h4>
                </div>
              </div>

              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  openCoverLightbox(ed);
                }}
                className="mt-4 w-full py-2 rounded-sm bg-[#f3f1ec] dark:bg-[#1a2130] hover:bg-[#277898] dark:hover:bg-[#277898] text-[#111315] dark:text-slate-200 hover:text-white font-bold text-[11px] uppercase tracking-[0.12em] transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Agrandir la Une</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Revue de presse du jour — Unes des quotidiens ivoiriens */}
      <div className="space-y-6 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111315] dark:border-[#364155] pb-3">
          <div className="flex items-center gap-2.5">
            <Newspaper className="w-5 h-5 text-[#277898] dark:text-[#53b4d8]" />
            <div>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#111315] dark:text-[#f4f2ed]">
                Revue de presse — Lundi 14 décembre 2026
              </h3>
              <p className="text-xs text-[#575c63] dark:text-slate-400">
                Les Unes des quotidiens ivoiriens du jour sélectionnées par la rédaction.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('rubrique:revue-de-presse')}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#277898] dark:text-[#53b4d8] hover:underline cursor-pointer"
          >
            <span>Voir toute la rubrique</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {REVUE_DE_PRESSE_COVERS.map(cover => (
            <article
              key={cover.id}
              onClick={() =>
                onSelectArticle
                  ? onSelectArticle(cover.articleId)
                  : onNavigate('rubrique:revue-de-presse')
              }
              className="group cursor-pointer bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] hover:border-[#277898] transition-colors p-4 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-3">
                <div className="aspect-[3/4] bg-[#ece8df] dark:bg-[#171d29] border border-[#e3e0d6] dark:border-[#232a38] overflow-hidden">
                  <img
                    src={cover.image_url}
                    alt={`${cover.newspaper} — ${cover.headline}`}
                    className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                    loading="lazy"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.12em]">
                    <span className="text-[#277898] dark:text-[#53b4d8] truncate">{cover.newspaper}</span>
                    <span className="font-mono text-[#6e747c] dark:text-slate-400 shrink-0">{cover.issue}</span>
                  </div>
                  <h4 className="font-serif text-sm font-bold text-[#111315] dark:text-[#f4f2ed] group-hover:text-[#277898] dark:group-hover:text-[#53b4d8] transition-colors line-clamp-2 leading-snug">
                    {cover.headline}
                  </h4>
                </div>
              </div>

              <div className="pt-2 border-t border-[#e3e0d6]/70 dark:border-[#232a38] flex items-center justify-between text-[11px] text-[#6e747c] dark:text-slate-400">
                <span>{formatDateFr(cover.date)}</span>
                <span className="font-bold text-[#277898] dark:text-[#53b4d8] inline-flex items-center gap-1">
                  Lire <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>

      <ImageLightbox
        src={lightboxCover?.src || null}
        alt={lightboxCover?.alt || selectedEdition.title}
        caption={lightboxCover?.caption}
        onClose={() => setLightboxCover(null)}
      />
    </div>
  );
}
