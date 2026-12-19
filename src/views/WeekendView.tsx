/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Play, Calendar, Eye, Clock, Tv, Maximize2, X, ChevronRight, Sparkles } from 'lucide-react';
import { MinimalVideoPlayer } from '../components/MinimalVideoPlayer';

export const stripEmojis = (str: string): string => {
  if (!str) return '';
  return str
    .replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{200D}\u{FE0F}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
};

export interface WeekendVideo {
  id: string;
  show: string;
  rubricKey: 'le-temps-weekend' | 'enquetes-de-la-semaine' | 'le-temps-des-archives';
  title: string;
  duration: string;
  guest: string;
  date: string;
  views: number;
  videoId: string;
  description: string;
  thumbnail: string;
}

export interface WeekendRubricConfig {
  key: 'le-temps-weekend' | 'enquetes-de-la-semaine' | 'le-temps-des-archives';
  title: string;
  subtitle: string;
  color: string;
  bgRgba: string;
  badgeClass: string;
  description: string;
  videos: WeekendVideo[];
}

export const RUBRICS_WEEKEND: WeekendRubricConfig[] = [
  // 1. LE TEMPS WEEKEND
  {
    key: 'le-temps-weekend',
    title: 'Le Temps Weekend',
    subtitle: 'Magazines de société, culture, politique de fin de semaine et débats d\'idées',
    color: '#0047FF',
    bgRgba: 'rgba(0, 71, 255, 0.88)',
    badgeClass: 'bg-[#0047FF]',
    description: "Le grand format du samedi et dimanche : une respiration éditoriale avec des regards croisés sur la société ivoirienne, la culture et l'actualité politique.",
    videos: [
      {
        id: 'tw-1',
        show: 'Le Temps Weekend',
        rubricKey: 'le-temps-weekend',
        title: "LE TEMPS WEEKEND : DÉCRYPTAGE SOCIÉTO-POLITIQUE AVEC LE DR CHRISTOPHE KOUAMÉ",
        duration: "48:12",
        guest: "Dr Christophe Kouamé",
        date: "25 Octobre 2026",
        views: 15400,
        videoId: "karKxQnHIR0",
        description: "Analyse des mutations citoyennes en Côte d'Ivoire, de la démocratie participative et des attentes pour les années à venir.",
        thumbnail: "https://img.youtube.com/vi/karKxQnHIR0/hqdefault.jpg"
      },
      {
        id: 'tw-2',
        show: 'Le Temps Weekend',
        rubricKey: 'le-temps-weekend',
        title: "LE TEMPS WEEKEND : REGARD CULTURE ET SOCIÉTÉ AVEC LASSANE ZOHORÉ",
        duration: "39:45",
        guest: "Lassane Zohoré",
        date: "18 Octobre 2026",
        views: 12900,
        videoId: "tpwT_YQTQEk",
        description: "Culture urbaine, caricature politique et liberté d'expression : comment la satire reflète l'âme de notre nation.",
        thumbnail: "https://img.youtube.com/vi/tpwT_YQTQEk/hqdefault.jpg"
      },
      {
        id: 'tw-3',
        show: 'Le Temps Weekend',
        rubricKey: 'le-temps-weekend',
        title: "LE TEMPS WEEKEND : CONFIDENCES MUSIQUE ET SHOWBIZ AVEC SHANE BABA",
        duration: "34:20",
        guest: "Shane Baba",
        date: "11 Octobre 2026",
        views: 18100,
        videoId: "S9y72vKHTGQ",
        description: "L'artiste ivoirien se livre sur son parcours, les défis de l'industrie musicale et ses projets à dimension panafricaine.",
        thumbnail: "https://img.youtube.com/vi/S9y72vKHTGQ/hqdefault.jpg"
      },
      {
        id: 'tw-4',
        show: 'Le Temps Weekend',
        rubricKey: 'le-temps-weekend',
        title: "LE TEMPS WEEKEND : ÉCONOMIE DU QUOTIDIEN ET ÉVOLUTION DES PROFILS",
        duration: "16:45",
        guest: "Rédaction Économie",
        date: "04 Octobre 2026",
        views: 10400,
        videoId: "_-i0vMGUyrY",
        description: "Bilan des dynamiques de marché et prospective sur l'emploi des jeunes en Côte d'Ivoire.",
        thumbnail: "https://img.youtube.com/vi/_-i0vMGUyrY/hqdefault.jpg"
      }
    ]
  },

  // 2. ENQUÊTES DE LA SEMAINE
  {
    key: 'enquetes-de-la-semaine',
    title: 'Enquêtes de la Semaine',
    subtitle: 'Investigations exclusives, reportages de terrain et révélations citoyennes',
    color: '#800020',
    bgRgba: 'rgba(128, 0, 32, 0.88)',
    badgeClass: 'bg-[#800020]',
    description: "La rédaction plonge au cœur des réalités ivoiriennes : enquêtes économiques, environnementales, droits des travailleurs et sécurité alimentaire.",
    videos: [
      {
        id: 'es-1',
        show: 'Enquête de la Semaine',
        rubricKey: 'enquetes-de-la-semaine',
        title: "ENQUÊTE EXCLUSIVE : LUTTES SOCIALES ET FLAMBÉE DES PRIX SUR LE MARCHÉ",
        duration: "44:20",
        guest: "Bli Blé David",
        date: "24 Octobre 2026",
        views: 16700,
        videoId: "suRbqXH1-Yo",
        description: "Enquête approfondie sur le pouvoir d'achat des ménages ivoiriens, les négociations collectives et les marges de la grande distribution.",
        thumbnail: "https://img.youtube.com/vi/suRbqXH1-Yo/hqdefault.jpg"
      },
      {
        id: 'es-2',
        show: 'Enquête de la Semaine',
        rubricKey: 'enquetes-de-la-semaine',
        title: "ENQUÊTE DE TERRAIN : LE CRI DU CŒUR DES CONSOMMATEURS FACE À LA VIE CHÈRE",
        duration: "12:30",
        guest: "Soumahoro Ben N'Faly",
        date: "17 Octobre 2026",
        views: 14200,
        videoId: "4X6yGW66_OQ",
        description: "Vérifications sur le terrain des prix affichés dans les marchés d'Abidjan et des engagements pris pour plafonner les produits de base.",
        thumbnail: "https://img.youtube.com/vi/4X6yGW66_OQ/hqdefault.jpg"
      },
      {
        id: 'es-3',
        show: 'Enquête de la Semaine',
        rubricKey: 'enquetes-de-la-semaine',
        title: "DOSSIER ÉCOLOGIQUE : DRAGUES ET ORPAILLAGE ILLÉGAL SUR LE FLEUVE BAGOUÉ",
        duration: "18:20",
        guest: "Brigade Fluviale & Observateurs",
        date: "10 Octobre 2026",
        views: 19800,
        videoId: "ePYghfDPMIw",
        description: "Immersion le long des cours d'eau touchés par l'orpaillage clandestin et mesures d'urgence pour restaurer les écosystèmes menacés.",
        thumbnail: "https://img.youtube.com/vi/ePYghfDPMIw/hqdefault.jpg"
      },
      {
        id: 'es-4',
        show: 'Enquête de la Semaine',
        rubricKey: 'enquetes-de-la-semaine',
        title: "ENQUÊTE TÉMOIGNAGE : UNE DÉCENNIE DE COMBAT POUR LA VÉRITÉ",
        duration: "16:25",
        guest: "Mme Dogbo Blé Georgette",
        date: "03 Octobre 2026",
        views: 23400,
        videoId: "R9_c8rcXGBg",
        description: "Enquête humaine sur les répercussions des crises passées et la résilience silencieuse des familles ivoiriennes.",
        thumbnail: "https://img.youtube.com/vi/R9_c8rcXGBg/hqdefault.jpg"
      }
    ]
  },

  // 3. LE TEMPS DES ARCHIVES
  {
    key: 'le-temps-des-archives',
    title: 'Le Temps des Archives',
    subtitle: 'Mémoire historique de la Côte d\'Ivoire, grands orateurs et témoins du passé',
    color: '#4B2354',
    bgRgba: 'rgba(75, 35, 84, 0.88)',
    badgeClass: 'bg-[#4B2354]',
    description: "Explorer les tournants de l'histoire ivoirienne à travers des entretiens patrimoniaux rares, des hommages aux pionniers et des leçons politiques inoubliables.",
    videos: [
      {
        id: 'ta-1',
        show: 'Le Temps des Archives',
        rubricKey: 'le-temps-des-archives',
        title: "DEVOIR DE MÉMOIRE : MAMADOU BEN SOUMAHORO – « NE JAMAIS NOUS LAISSER HUMILIER »",
        duration: "24:50",
        guest: "Archives Historiques",
        date: "25 Octobre 2026",
        views: 28900,
        videoId: "1e6RQOgHeoY",
        description: "Retour sur l'éloquence et l'intransigeance patriotique de l'un des orateurs et journalistes les plus marquants de l'audiovisuel ivoirien.",
        thumbnail: "https://img.youtube.com/vi/1e6RQOgHeoY/hqdefault.jpg"
      },
      {
        id: 'ta-2',
        show: 'Le Temps des Archives',
        rubricKey: 'le-temps-des-archives',
        title: "ARCHIVES POLITIQUES : LEÇONS D'HISTOIRE AVEC LE MINISTRE AMANI N'GUESSAN",
        duration: "18:40",
        guest: "Ministre Amani N'Guessan",
        date: "18 Octobre 2026",
        views: 17200,
        videoId: "06qKNmwD9N0",
        description: "Rétrospective sur les grandes heures des accords de paix et la gouvernance démocratique en Côte d'Ivoire.",
        thumbnail: "https://img.youtube.com/vi/06qKNmwD9N0/hqdefault.jpg"
      },
      {
        id: 'ta-3',
        show: 'Le Temps des Archives',
        rubricKey: 'le-temps-des-archives',
        title: "TÉMOIGNAGE DES PIONNIERS : MÉMOIRE CIVIQUE AVEC L'HONORABLE SÉHI GASPARD",
        duration: "15:10",
        guest: "Honorable Séhi Gaspard",
        date: "11 Octobre 2026",
        views: 13800,
        videoId: "nynU9o_ubI8",
        description: "Récit d'un député témoin des transformations territoriales et de l'affirmation républicaine dans nos régions.",
        thumbnail: "https://img.youtube.com/vi/nynU9o_ubI8/hqdefault.jpg"
      },
      {
        id: 'ta-4',
        show: 'Le Temps des Archives',
        rubricKey: 'le-temps-des-archives',
        title: "ARCHIVES POPULAIRES : SOLIDARITÉ ET RACINES AVEC BESSÉ ANTOINETTE",
        duration: "15:50",
        guest: "Bessé Antoinette",
        date: "04 Octobre 2026",
        views: 14600,
        videoId: "iwwYzheBN5I",
        description: "Un regard d'époque sur l'attachement à la terre, la préservation des coutumes et l'entraide communautaire.",
        thumbnail: "https://img.youtube.com/vi/iwwYzheBN5I/hqdefault.jpg"
      }
    ]
  }
];

interface WeekendViewProps {
  initialCategory?: string;
}

export function WeekendView({ initialCategory }: WeekendViewProps) {
  const [selectedRubricKey, setSelectedRubricKey] = useState<string>(initialCategory || 'all');
  const [currentEpisode, setCurrentEpisode] = useState<WeekendVideo>(RUBRICS_WEEKEND[0].videos[0]);
  const [fullscreenEpisode, setFullscreenEpisode] = useState<WeekendVideo | null>(null);
  const [showCoverZoom, setShowCoverZoom] = useState(false);
  const theaterRef = useRef<HTMLDivElement>(null);

  // Synchronize when initialCategory changes
  useEffect(() => {
    if (initialCategory) {
      // Map potential slugs
      const normalized = initialCategory.replace('weekend:', '');
      setSelectedRubricKey(normalized);
      const targetRubric = RUBRICS_WEEKEND.find(r => r.key === normalized);
      if (targetRubric && targetRubric.videos.length > 0) {
        setCurrentEpisode(targetRubric.videos[0]);
      }
    }
  }, [initialCategory]);

  // ESC key handler for fullscreen modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (fullscreenEpisode) setFullscreenEpisode(null);
        if (showCoverZoom) setShowCoverZoom(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fullscreenEpisode, showCoverZoom]);

  // Lock body scroll when fullscreen is active
  useEffect(() => {
    if (fullscreenEpisode || showCoverZoom) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [fullscreenEpisode, showCoverZoom]);

  const handleSelectVideo = (video: WeekendVideo) => {
    setCurrentEpisode(video);
    if (theaterRef.current) {
      theaterRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 180, behavior: 'smooth' });
    }
  };

  const handleFilterClick = (key: string) => {
    setSelectedRubricKey(key);
    if (key !== 'all') {
      const targetRubric = RUBRICS_WEEKEND.find(r => r.key === key);
      if (targetRubric && targetRubric.videos.length > 0) {
        setCurrentEpisode(targetRubric.videos[0]);
      }
    }
  };

  const displayedRubrics = selectedRubricKey === 'all' 
    ? RUBRICS_WEEKEND 
    : RUBRICS_WEEKEND.filter(r => r.key === selectedRubricKey);

  return (
    <div className="space-y-8 sm:space-y-12 pb-20">
      {/* ======================================================== */}
      {/* MODE PLEIN ÉCRAN POUR LES VIDÉOS                         */}
      {/* ======================================================== */}
      {fullscreenEpisode && (
        <div 
          className="fixed inset-0 z-50 bg-black flex flex-col justify-between items-center select-none"
          role="dialog"
          aria-modal="true"
          aria-label="Mode Plein Écran Vidéo"
        >
          {/* Top Header Bar */}
          <div className="w-full flex items-center justify-between px-3 sm:px-6 py-2.5 sm:py-3.5 bg-black/95 border-b border-white/10 z-10 backdrop-blur-md">
            <div className="flex items-center gap-2 min-w-0 pr-3">
              <span className={`px-2 py-0.5 rounded-none sm:rounded text-[10px] font-black uppercase tracking-wider text-white shrink-0 ${
                fullscreenEpisode.rubricKey === 'le-temps-weekend' ? 'bg-[#0047FF]' :
                fullscreenEpisode.rubricKey === 'enquetes-de-la-semaine' ? 'bg-[#800020]' :
                'bg-[#4B2354]'
              }`}>
                {fullscreenEpisode.show}
              </span>
              <h3 className="text-xs sm:text-sm font-bold text-white truncate max-w-md sm:max-w-xl">
                {stripEmojis(fullscreenEpisode.title)}
              </h3>
            </div>

            {/* Exit Fullscreen Button */}
            <button
              onClick={() => setFullscreenEpisode(null)}
              className="px-3 py-1.5 sm:px-4 sm:py-2 rounded-none sm:rounded-lg bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-black text-xs uppercase tracking-wider flex items-center gap-1.5 transition shadow-lg shrink-0 cursor-pointer"
              title="Quitter le plein écran"
            >
              <X className="w-4 h-4" />
              <span>Quitter</span>
            </button>
          </div>

          {/* Fullscreen Player Container */}
          <div className="flex-1 w-full flex items-center justify-center p-0 sm:p-4 bg-black">
            <iframe
              src={`https://www.youtube.com/embed/${fullscreenEpisode.videoId}?autoplay=1&controls=1&modestbranding=1&rel=0&showinfo=0&iv_load_policy=3&playsinline=1&fs=1&enablejsapi=1`}
              title={fullscreenEpisode.title}
              className="w-full h-full max-h-[92vh] aspect-video border-0 shadow-2xl"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
        </div>
      )}

      {showCoverZoom && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between items-center select-none"
          role="dialog"
          aria-modal="true"
          aria-label="Une Le Temps Week-end N°24"
          onClick={() => setShowCoverZoom(false)}
        >
          <div
            className="w-full flex items-center justify-between px-4 sm:px-6 py-3 bg-black border-b border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xs sm:text-sm font-bold text-white truncate">
              Le Temps Week-end N° 24 — Samedi 12 au vendredi 18 décembre 2026
            </h3>
            <button
              type="button"
              onClick={() => setShowCoverZoom(false)}
              className="px-3 py-1.5 rounded-sm bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Fermer</span>
            </button>
          </div>
          <div className="flex-1 w-full flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.17__1__7766deb7.jpeg"
              alt="Le Temps Week-end N° 24 — Samedi 12 au vendredi 18 décembre 2026"
              className="max-w-full max-h-[86vh] object-contain shadow-2xl border border-white/15"
            />
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SECTION DE PRÉSENTATION « LE TEMPS WEEK-END »            */}
      {/* ======================================================== */}
      <section className="relative overflow-hidden bg-slate-950 text-white shadow-2xl border-b border-slate-800 rounded-none">
        {/* Main site banner image in background */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat pointer-events-none transform scale-105 filter brightness-75 contrast-110"
          style={{ backgroundImage: "url('/assets/aistudio/CRRRR2__1__ed472774.png')" }}
          aria-hidden="true"
        />

        {/* Semi-transparent dark overlay */}
        <div 
          className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/85 to-slate-950/90 backdrop-blur-[2px] pointer-events-none"
          aria-hidden="true"
        />

        {/* Hero Content */}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-14 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 sm:space-y-4 max-w-3xl">
              <div className="flex items-center gap-3.5">
                <div className="bg-white p-2 sm:p-2.5 rounded-none sm:rounded-2xl shadow-xl inline-flex items-center justify-center shrink-0 border border-white/20">
                  <img 
                    src="/assets/aistudio/IOJO_8aa94228.png" 
                    alt="Résiste — Média de convictions" 
                    className="h-8 w-8 sm:h-12 sm:w-12 object-contain"
                  />
                </div>
                <div>
                  <div className="hidden lg:inline-flex items-center gap-1.5 text-[#53b4d8] text-[10px] font-bold uppercase tracking-[0.22em]">
                    <Tv className="w-3.5 h-3.5 text-[#53b4d8]" />
                    <span>Édition Spéciale Week-End</span>
                  </div>
                  <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-white mt-0.5 sm:mt-1">
                    Le Temps Week-End
                  </h1>
                </div>
              </div>

              <p className="hidden lg:block text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl font-normal">
                Plongez dans les 3 rubriques exclusives du Week-End par <strong className="text-white font-semibold">Résiste Média</strong> et <strong className="text-white font-semibold">Le Temps</strong> : magazines de fin de semaine, enquêtes d’impact citoyen et mémoire vivante des archives de Côte d’Ivoire.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  onClick={() => handleFilterClick('all')}
                  className={`px-4 py-2 text-xs font-bold transition-colors cursor-pointer rounded-sm ${
                    selectedRubricKey === 'all'
                      ? 'bg-white text-[#111315]'
                      : 'bg-slate-800 hover:bg-slate-700 text-white'
                  }`}
                >
                  Toutes les rubriques
                </button>

                <button
                  onClick={() => handleFilterClick('le-temps-weekend')}
                  className={`px-4 py-2 text-xs font-bold transition-colors cursor-pointer rounded-sm text-white ${
                    selectedRubricKey === 'le-temps-weekend'
                      ? 'bg-[#0047FF] ring-1 ring-white'
                      : 'bg-[#0047FF]/90 hover:bg-[#0047FF]'
                  }`}
                >
                  Le Temps Weekend
                </button>

                <button
                  onClick={() => handleFilterClick('enquetes-de-la-semaine')}
                  className={`px-4 py-2 text-xs font-bold transition-colors cursor-pointer rounded-sm text-white ${
                    selectedRubricKey === 'enquetes-de-la-semaine'
                      ? 'bg-[#800020] ring-1 ring-white'
                      : 'bg-[#800020]/90 hover:bg-[#800020]'
                  }`}
                >
                  Enquête de la Semaine
                </button>

                <button
                  onClick={() => handleFilterClick('le-temps-des-archives')}
                  className={`px-4 py-2 text-xs font-bold transition-colors cursor-pointer rounded-sm text-white ${
                    selectedRubricKey === 'le-temps-des-archives'
                      ? 'bg-[#4B2354] ring-1 ring-white'
                      : 'bg-[#4B2354]/90 hover:bg-[#4B2354]'
                  }`}
                >
                  Le Temps des Archives
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-2 sm:px-6 space-y-10 sm:space-y-16">
        {/* ======================================================== */}
        {/* À LA UNE DU WEEK-END — ÉDITION N° 24                     */}
        {/* ======================================================== */}
        <section className="bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-4 border-t-[#800020] p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 items-center">
          <div className="lg:col-span-5 flex justify-center">
            <div
              onClick={() => setShowCoverZoom(true)}
              className="relative max-w-sm w-full aspect-[3/4] bg-[#ece8df] dark:bg-[#171d29] border border-[#e3e0d6] dark:border-[#232a38] overflow-hidden shadow-xl cursor-pointer group"
            >
              <img
                src="/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.17__1__7766deb7.jpeg"
                alt="Le Temps Week-end N° 24 — Samedi 12 au vendredi 18 décembre 2026"
                className="w-full h-full object-cover object-top group-hover:scale-[1.02] transition-transform duration-300"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
              <span className="font-bold uppercase tracking-[0.18em] text-[#800020] dark:text-rose-400">
                À la Une · Édition Week-end N° 24
              </span>
              <span className="text-[#c8c3b8] dark:text-slate-600">·</span>
              <span className="text-[#575c63] dark:text-slate-400">
                Samedi 12 au vendredi 18 décembre 2026 · 300 FCFA
              </span>
            </div>

            <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#111315] dark:text-[#f4f2ed] leading-tight">
              PPEF / Projet immobilier : Un policier poursuivi pour le détournement de plus d’un milliard de francs CFA
            </h2>

            <p className="text-sm sm:text-base font-semibold text-[#800020] dark:text-rose-300">
              Des magistrats dans le désarroi total
            </p>

            <ul className="space-y-2 text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 border-y border-[#e3e0d6] dark:border-[#232a38] py-4">
              <li>• <strong>Un jeune retrouvé pendu dans un hôtel à Marcory</strong></li>
              <li>• <strong>Des jeunes de Yopougon se mobilisent contre l’emprisonnement de leurs proches</strong></li>
              <li>• <strong>Concerts de Noël : le moment d’exaltation de la foi</strong></li>
            </ul>

            <button
              type="button"
              onClick={() => setShowCoverZoom(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-[#800020] hover:bg-[#111315] text-white text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Consulter la Une en grand format</span>
            </button>
          </div>
        </section>

        {/* ======================================================== */}
        {/* LECTEUR PRINCIPAL EN VEDETTE (THEATER)                    */}
        {/* ======================================================== */}
        <div ref={theaterRef} className="scroll-mt-6">
          <div className="bg-[#111620] overflow-hidden border border-[#232a38] p-3 sm:p-7 space-y-4 sm:space-y-5">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3 px-1 sm:px-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-300">
                  Lecteur Vidéo Week-End
                </span>
              </div>
              
              <div className="flex items-center gap-2">
                <span className="hidden lg:inline text-xs text-slate-400 font-medium">
                  Cliquez sur un reportage ci-dessous pour le visionner ici
                </span>
                <button
                  onClick={() => setFullscreenEpisode(currentEpisode)}
                  className="px-2.5 py-1 rounded-none sm:rounded-md bg-white/10 hover:bg-white/20 active:bg-white/30 text-white text-[11px] font-bold flex items-center gap-1.5 transition shadow-sm cursor-pointer"
                  title="Plein écran"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Plein écran</span>
                </button>
              </div>
            </div>

            {/* Video Player */}
            <MinimalVideoPlayer 
              key={currentEpisode.id}
              videoId={currentEpisode.videoId}
              title={stripEmojis(currentEpisode.title)}
              customThumbnail={currentEpisode.thumbnail}
              badge={currentEpisode.show}
              onFullscreen={() => setFullscreenEpisode(currentEpisode)}
            />

            {/* Video Details */}
            <div className="space-y-2 sm:space-y-3 pt-1 px-1 sm:px-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className={`px-2.5 py-1 rounded-none sm:rounded-md text-white font-black text-xs uppercase tracking-wider shadow ${
                  currentEpisode.rubricKey === 'le-temps-weekend' ? 'bg-[#0047FF]' :
                  currentEpisode.rubricKey === 'enquetes-de-la-semaine' ? 'bg-[#800020]' :
                  'bg-[#4B2354]'
                }`}>
                  {currentEpisode.show}
                </span>

                {/* Date, vues, durée : masqués sur mobile ET tablette */}
                <div className="hidden lg:flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {currentEpisode.date}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-slate-400" />
                    {currentEpisode.views.toLocaleString()} vues
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {currentEpisode.duration}
                  </span>
                </div>
              </div>

              <h2 className="font-serif text-lg sm:text-2xl md:text-3xl font-bold text-white leading-tight">
                {stripEmojis(currentEpisode.title)}
              </h2>

              {/* Description : masquée sur mobile ET tablette */}
              <p className="hidden lg:block text-sm sm:text-base text-slate-300 leading-relaxed">
                {currentEpisode.description}
              </p>

              {/* Invité : masqué sur mobile ET tablette */}
              {currentEpisode.guest && (
                <div className="hidden lg:flex pt-2 items-center gap-2 text-xs sm:text-sm text-brand-teal font-semibold">
                  <span>Invité / Intervenant : <strong className="text-white">{currentEpisode.guest}</strong></span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* LES RUBRIQUES WEEK-END SÉLECTIONNÉES                     */}
        {/* ======================================================== */}
        <div className="space-y-10 sm:space-y-16">
          {displayedRubrics.map((rubric) => (
            <section 
              key={rubric.key} 
              id={rubric.key}
              className="space-y-4 sm:space-y-6 scroll-mt-20"
            >
              {/* Rubric Header with site banner background + rubric color tint */}
              <div 
                className="relative overflow-hidden rounded-none sm:rounded-2xl shadow-xl text-white p-4 sm:p-8 border border-white/10"
              >
                {/* Main banner background image */}
                <div 
                  className="absolute inset-0 bg-cover bg-center bg-no-repeat pointer-events-none transform scale-105 filter brightness-80 contrast-105"
                  style={{ backgroundImage: "url('/assets/aistudio/CRRRR2__1__ed472774.png')" }}
                  aria-hidden="true"
                />

                {/* Rubric dominant color overlay */}
                <div 
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundColor: rubric.bgRgba,
                    backgroundImage: `linear-gradient(135deg, ${rubric.bgRgba} 0%, rgba(10, 15, 29, 0.88) 100%)`
                  }}
                  aria-hidden="true"
                />

                {/* Inner content */}
                <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="hidden lg:inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white/80">
                      <Sparkles className="w-3 h-3" />
                      <span>Édition Officielle Résiste Média</span>
                    </div>
                    <h3 className="font-serif text-2xl sm:text-4xl font-bold tracking-tight text-white">
                      {rubric.title}
                    </h3>
                    {/* Subtitle & Description : masqués sur mobile ET tablette */}
                    <p className="hidden lg:block text-white/90 text-sm font-medium leading-relaxed drop-shadow-sm">
                      {rubric.subtitle}
                    </p>
                    <p className="hidden lg:block text-white/75 text-xs leading-relaxed">
                      {rubric.description}
                    </p>
                  </div>

                  {/* Boutons d'action : masqués sur mobile ET tablette */}
                  <div className="hidden lg:flex items-center gap-3 shrink-0">
                    <span className="px-3 py-1.5 rounded-xl bg-black/40 backdrop-blur-md text-white font-bold text-xs border border-white/20">
                      {rubric.videos.length} reportages
                    </span>
                    <button
                      onClick={() => handleSelectVideo(rubric.videos[0])}
                      className="px-4 py-2 rounded-xl bg-white text-slate-950 font-black text-xs hover:bg-white/90 shadow-lg transition inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-slate-950" />
                      Voir le numéro
                    </button>
                  </div>
                </div>
              </div>

              {/* Grid of authentic videos */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-6">
                {rubric.videos.map((video) => {
                  const isCurrent = currentEpisode.id === video.id;
                  const cleanVideoTitle = stripEmojis(video.title);

                  return (
                    <article
                      key={video.id}
                      onClick={() => handleSelectVideo(video)}
                      className={`group border overflow-hidden flex flex-col justify-between transition-colors cursor-pointer ${
                        isCurrent
                          ? 'border-[#277898] ring-1 ring-[#277898] bg-[#f3f1ec] dark:bg-[#171d29]'
                          : 'border-[#e3e0d6] dark:border-[#232a38] bg-white dark:bg-[#121722] hover:border-[#277898]/60'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="relative aspect-[16/9] bg-[#111620] overflow-hidden">
                          <img
                            src={video.thumbnail}
                            alt={cleanVideoTitle}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            loading="lazy"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${video.videoId}/hqdefault.jpg`;
                            }}
                          />

                          <div className="absolute inset-0 bg-black/25 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                            <div className="w-11 h-11 rounded-full bg-red-600/90 text-white flex items-center justify-center shadow-xl group-hover:bg-red-600 group-hover:scale-110 transition-all duration-300">
                              <Play className="w-5 h-5 fill-white ml-0.5" />
                            </div>
                          </div>

                          <span className="hidden lg:inline-block absolute bottom-2 right-2 bg-black/85 text-white text-[11px] font-mono px-2 py-0.5">
                            {video.duration}
                          </span>

                          {isCurrent && (
                            <span className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-bold uppercase px-2 py-0.5">
                              En lecture
                            </span>
                          )}
                        </div>

                        <div className="px-4 py-1 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="text-[10px] font-bold uppercase tracking-[0.14em] block"
                              style={{ color: rubric.color }}
                            >
                              {video.show}
                            </span>
                            <span className="hidden lg:inline text-[11px] text-[#6e747c] dark:text-slate-400">
                              {video.date}
                            </span>
                          </div>

                          <h4 className="font-serif text-sm sm:text-base font-bold text-[#111315] dark:text-[#f4f2ed] group-hover:text-[#277898] dark:group-hover:text-[#53b4d8] transition-colors line-clamp-2 leading-snug">
                            {cleanVideoTitle}
                          </h4>

                          <p className="hidden lg:block text-xs text-[#4b5159] dark:text-slate-300 line-clamp-2 leading-relaxed">
                            {video.description}
                          </p>

                          {video.guest && (
                            <div className="hidden lg:block text-[11px] text-[#575c63] dark:text-slate-400 pt-0.5 line-clamp-1">
                              <span className="font-semibold text-[#111315] dark:text-slate-200">Invité :</span> {video.guest}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="px-4 py-3 border-t border-[#e3e0d6] dark:border-[#232a38] flex items-center justify-between text-xs text-[#6e747c] dark:text-slate-400 mt-2">
                        <span className="hidden lg:inline-flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5" />
                          {video.views.toLocaleString('fr-FR')} vues
                        </span>

                        <div className="flex items-center justify-between w-full sm:w-auto ml-auto gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setFullscreenEpisode(video);
                            }}
                            className="px-2.5 py-1 rounded-sm bg-[#f3f1ec] dark:bg-[#1a2130] hover:bg-[#e3e0d6] dark:hover:bg-[#232a38] text-[#111315] dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Mode Plein Écran"
                          >
                            <Maximize2 className="w-3 h-3" />
                            <span>Plein écran</span>
                          </button>

                          <span className="font-bold text-[#277898] dark:text-[#53b4d8] group-hover:underline inline-flex items-center gap-1 text-xs">
                            Regarder
                            <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

      </div>
    </div>
  );
}
