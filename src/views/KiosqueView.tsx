/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Download, Check } from 'lucide-react';
import { Edition } from '../data/mockData';
import { formatDateFr } from '../data/store';
import { EditorialReveal } from '../components/EditorialMotion';

interface KiosqueViewProps {
  editions: Edition[];
  onNavigate: (route: string) => void;
}

export function KiosqueView({ editions, onNavigate }: KiosqueViewProps) {
  const [selectedEdition, setSelectedEdition] = useState<Edition>(editions[0]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  const handleDownload = (edition: Edition) => {
    setDownloadingId(edition.id);
    setTimeout(() => {
      setDownloadingId(null);
      setDownloadSuccess(edition.id);
      setTimeout(() => setDownloadSuccess(null), 3000);
    }, 1200);
  };

  return (
    <div className="w-full sm:max-w-7xl sm:mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-10">
      {/* Kiosque Masthead */}
      <div className="border-b-2 border-[#111315] dark:border-[#364155] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#277898] dark:text-[#53b4d8]">
            Kiosque Numérique
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#111315] dark:text-[#f4f2ed] tracking-tight mt-1">
            Les Éditions PDF du Temps
          </h1>
          <p className="text-sm text-[#4b5159] dark:text-slate-300 mt-2 max-w-2xl leading-relaxed">
            Consultez et téléchargez l’édition intégrale du quotidien en version numérique haute définition, disponible chaque matin dès 6h.
          </p>
        </div>

        <button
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
            <div className="relative max-w-xs w-full aspect-[3/4] bg-[#171d29] overflow-hidden shadow-2xl border border-white/15">
              <img
                src={selectedEdition.cover_image_url}
                alt={selectedEdition.title}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <span className="text-[11px] text-[#53b4d8] font-bold uppercase tracking-[0.2em] block">
                {formatDateFr(selectedEdition.date)} · N° {selectedEdition.number}
              </span>
              <h2 className="font-serif text-2xl sm:text-4xl font-bold tracking-tight leading-snug text-white">
                Édition du {formatDateFr(selectedEdition.date)}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                {selectedEdition.summary}
              </p>
              <span className="text-xs text-slate-400 font-mono block">
                {selectedEdition.page_count} pages · Format PDF Haute Définition
              </span>
            </div>

            <div className="pt-2">
              <button
                onClick={() => handleDownload(selectedEdition)}
                disabled={downloadingId === selectedEdition.id}
                className="w-full sm:w-auto px-7 py-3.5 rounded-sm bg-[#277898] hover:bg-[#358cae] text-white font-bold text-xs uppercase tracking-[0.15em] transition-colors flex items-center justify-center space-x-3 cursor-pointer disabled:opacity-50"
              >
                {downloadingId === selectedEdition.id ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Téléchargement en cours...</span>
                  </>
                ) : downloadSuccess === selectedEdition.id ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-300" />
                    <span>PDF téléchargé avec succès</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Télécharger l’édition complète</span>
                  </>
                )}
              </button>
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
            Classées par date de parution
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
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div>
                  <span className="text-[10px] font-mono text-[#6e747c] dark:text-slate-400 block">
                    N° {ed.number} · {ed.page_count} p.
                  </span>
                  <h4 className="font-serif font-bold text-base text-[#111315] dark:text-[#f4f2ed] group-hover:text-[#277898] dark:group-hover:text-[#53b4d8] transition-colors line-clamp-1 mt-0.5">
                    Édition du {formatDateFr(ed.date)}
                  </h4>
                </div>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDownload(ed);
                }}
                className="mt-4 w-full py-2 rounded-sm bg-[#f3f1ec] dark:bg-[#1a2130] hover:bg-[#277898] dark:hover:bg-[#277898] text-[#111315] dark:text-slate-200 hover:text-white font-bold text-[11px] uppercase tracking-[0.12em] transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Télécharger</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
