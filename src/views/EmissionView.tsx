/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Play,
  Calendar,
  Eye,
  Clock,
  Tv,
  Maximize2,
  X,
  ChevronRight,
  Sparkles,
  ExternalLink,
  RefreshCw,
  Youtube
} from 'lucide-react';
import { MinimalVideoPlayer } from '../components/MinimalVideoPlayer';
import { useNewsStore } from '../data/store';
import {
  RESISTE_CHANNEL_URL,
  mergeEmissionVideos,
  type EmissionVideoItem
} from '../data/youtubeResiste';

export const stripEmojis = (str: string): string => {
  if (!str) return '';
  return str
    .replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{200D}\u{FE0F}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
};

export interface EmissionVideo {
  id: string;
  show: string;
  rubricKey: 'grand-format' | 'cmon-crush' | 'tranche-de-vie' | 'temps-emploi';
  title: string;
  duration: string;
  guest: string;
  date: string;
  views: number;
  videoId: string;
  description: string;
  thumbnail: string;
}

export interface RubricConfig {
  key: 'grand-format' | 'cmon-crush' | 'tranche-de-vie' | 'temps-emploi';
  title: string;
  subtitle: string;
  color: string;
  bgRgba: string;
  accentClass: string;
  borderClass: string;
  badgeClass: string;
  description: string;
  videos: EmissionVideo[];
}

export const RUBRICS_EMISSIONS: RubricConfig[] = [
  // 1. LE GRAND MOMENT
  {
    key: 'grand-format',
    title: 'Le Grand Moment',
    subtitle: 'Grands entretiens, débats politiques et décryptages de fond',
    color: '#0047FF',
    bgRgba: 'rgba(0, 71, 255, 0.88)',
    accentClass: 'text-[#0047FF]',
    borderClass: 'border-[#0047FF]',
    badgeClass: 'bg-[#0047FF]',
    description: "Les grandes figures politiques, économiques et intellectuelles de Côte d'Ivoire s'expriment en exclusivité pour éclairer les enjeux nationaux et internationaux.",
    videos: [
      {
        id: 'gf-dec-1',
        show: 'Le Grand Moment',
        rubricKey: 'grand-format',
        title: "LE GRAND MOMENT : INTERVIEW EXCLUSIVE — ABDON BAYETO",
        duration: "Mer. 16 déc. · 18h",
        guest: "Abdon Bayeto — Vice-président chargé de l'encadrement et de la formation politique des représentations PPA-CI à l'extérieur",
        date: "Mercredi 16 Décembre 2026 · 18h",
        views: 18400,
        videoId: "",
        description: "Interview exclusive d'Abdon Bayeto, Vice-président chargé de l'encadrement et de la formation politique des représentations PPA-CI à l'extérieur. À retrouver sur la chaîne YouTube Résiste.",
        thumbnail: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.07_6d17e96b.jpeg"
      },
      {
        id: 'gf-dec-2',
        show: 'Le Grand Moment',
        rubricKey: 'grand-format',
        title: "LE GRAND MOMENT : INTERVIEW EXCLUSIVE — DR OUSMANE CHÉRIF",
        duration: "Mer. 9 déc. · 18h",
        guest: "Dr Ousmane Chérif",
        date: "Mercredi 9 Décembre 2026 · 18h",
        views: 15900,
        videoId: "",
        description: "Interview exclusive du Dr Ousmane Chérif dans Le Grand Moment. À retrouver sur la chaîne YouTube Résiste.",
        thumbnail: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.22_31c72ad7.jpeg"
      },
      {
        id: 'gf-1',
        show: 'Le Grand Moment',
        rubricKey: 'grand-format',
        title: "LE GRAND MOMENT : INTERVIEW EXCLUSIVE AVEC LE DR CHRISTOPHE KOUAMÉ",
        duration: "48:12",
        guest: "Dr Christophe Kouamé",
        date: "21 Octobre 2026",
        views: 14200,
        videoId: "karKxQnHIR0",
        description: "Analyse percutante du paysage socio-politique ivoirien, de la gouvernance et des réformes institutionnelles par le président de la plateforme de la société civile.",
        thumbnail: "https://img.youtube.com/vi/karKxQnHIR0/hqdefault.jpg"
      },
      {
        id: 'gf-2',
        show: 'Le Grand Moment',
        rubricKey: 'grand-format',
        title: "LE GRAND MOMENT : INTERVIEW EXCLUSIVE AVEC LASSANE ZOHORÉ",
        duration: "39:45",
        guest: "Lassane Zohoré",
        date: "14 Octobre 2026",
        views: 11800,
        videoId: "tpwT_YQTQEk",
        description: "Le célèbre caricaturiste et directeur de publication partage son regard sans complaisance sur la liberté de la presse, le dessin satirique et l'actualité politique en Côte d'Ivoire.",
        thumbnail: "https://img.youtube.com/vi/tpwT_YQTQEk/hqdefault.jpg"
      },
      {
        id: 'gf-3',
        show: 'Le Grand Moment',
        rubricKey: 'grand-format',
        title: "LE GRAND MOMENT : INTERVIEW EXCLUSIVE AVEC BLI BLÉ DAVID",
        duration: "44:20",
        guest: "Bli Blé David",
        date: "08 Octobre 2026",
        views: 9650,
        videoId: "suRbqXH1-Yo",
        description: "Entretien en profondeur sur les luttes sociales, l'engagement syndical et les attentes des travailleurs face à la conjoncture économique actuelle.",
        thumbnail: "https://img.youtube.com/vi/suRbqXH1-Yo/hqdefault.jpg"
      },
      {
        id: 'gf-4',
        show: 'Le Grand Moment',
        rubricKey: 'grand-format',
        title: "EXTRAIT – LE GRAND MOMENT AVEC SOUMAHORO BEN N'FALY",
        duration: "12:30",
        guest: "Soumahoro Ben N'Faly",
        date: "27 Octobre 2026",
        views: 8400,
        videoId: "4X6yGW66_OQ",
        description: "Focus sur la flambée des prix et la défense des consommateurs en Côte d'Ivoire. Le leader d'opinion dresse un constat direct sur le coût de la vie.",
        thumbnail: "https://img.youtube.com/vi/4X6yGW66_OQ/hqdefault.jpg"
      },
      {
        id: 'gf-5',
        show: 'Le Grand Moment',
        rubricKey: 'grand-format',
        title: "EXTRAIT – LE GRAND MOMENT AVEC L'HONORABLE SÉHI GASPARD",
        duration: "15:10",
        guest: "Honorable Séhi Gaspard",
        date: "04 Octobre 2026",
        views: 10200,
        videoId: "nynU9o_ubI8",
        description: "Point de vue d'élu sur les élections, les projets d'infrastructures en région et les défis de réconciliation nationale.",
        thumbnail: "https://img.youtube.com/vi/nynU9o_ubI8/hqdefault.jpg"
      },
      {
        id: 'gf-6',
        show: 'Le Grand Moment',
        rubricKey: 'grand-format',
        title: "EXTRAIT – LE GRAND MOMENT AVEC LE MINISTRE AMANI N'GUESSAN",
        duration: "18:40",
        guest: "Ministre Amani N'Guessan",
        date: "29 Septembre 2026",
        views: 13500,
        videoId: "06qKNmwD9N0",
        description: "Rétrospective politique et témoignage historique sur les grandes étapes de la démocratisation en Côte d'Ivoire.",
        thumbnail: "https://img.youtube.com/vi/06qKNmwD9N0/hqdefault.jpg"
      }
    ]
  },

  // 2. C'MON CRUSH
  {
    key: 'cmon-crush',
    title: "C'mon Crush",
    subtitle: 'Confidences sans filtre avec les artistes et personnalités par Soraya',
    color: '#E51A1A',
    bgRgba: 'rgba(229, 26, 26, 0.88)',
    accentClass: 'text-[#E51A1A]',
    borderClass: 'border-[#E51A1A]',
    badgeClass: 'bg-[#E51A1A]',
    description: "Présenté par Soraya, C'mon Crush invite les stars de la culture, de la musique et du showbiz à se dévoiler en toute intimité, entre émotions et révélations.",
    videos: [
      {
        id: 'cc-1',
        show: "C'mon Crush",
        rubricKey: 'cmon-crush',
        title: "C'MON CRUSH : SHANE BABA",
        duration: "34:20",
        guest: "Shane Baba",
        date: "10 Octobre 2026",
        views: 16700,
        videoId: "S9y72vKHTGQ",
        description: "Le fils et manager de la diva Aïcha Koné se livre à cœur ouvert à Soraya sur son parcours artistique, ses coups de cœur, ses passions et ses projets.",
        thumbnail: "https://img.youtube.com/vi/S9y72vKHTGQ/hqdefault.jpg"
      },
      {
        id: 'cc-2',
        show: "C'mon Crush",
        rubricKey: 'cmon-crush',
        title: "C'MON CRUSH : EXTRAIT AVEC SHANE BABA",
        duration: "08:15",
        guest: "Shane Baba",
        date: "10 Octobre 2026",
        views: 8900,
        videoId: "q0Fcf5qbdjM",
        description: "Un extrait fort et sincère où Shane Baba raconte les coulisses de la tournée et sa relation privilégiée avec le public ivoirien.",
        thumbnail: "https://img.youtube.com/vi/q0Fcf5qbdjM/hqdefault.jpg"
      },
      {
        id: 'cc-3',
        show: "C'mon Crush",
        rubricKey: 'cmon-crush',
        title: "C'MON CRUSH – EXTRAIT AVEC FRANÇOIS KENCY",
        duration: "14:50",
        guest: "François Kency",
        date: "02 Octobre 2026",
        views: 12400,
        videoId: "4hAGCZm6rAM",
        description: "L'artiste engagé François Kency revient sur sa longue carrière musicale, l'exil, son retour au pays et sa vision de la chanson ivoirienne.",
        thumbnail: "https://img.youtube.com/vi/4hAGCZm6rAM/hqdefault.jpg"
      },
      {
        id: 'cc-4',
        show: "C'mon Crush",
        rubricKey: 'cmon-crush',
        title: "C'MON CRUSH – GADJI CELI EN TOUTE INTIMITÉ",
        duration: "38:05",
        guest: "Gadji Celi Saint-Joseph",
        date: "25 Septembre 2026",
        views: 21300,
        videoId: "dpcZRMyOnYw",
        description: "L'ancien capitaine des Éléphants de Côte d'Ivoire et icône de la musique populaire se confie à Soraya sur ses amours, ses souvenirs et ses nouveaux projets scéniques.",
        thumbnail: "https://img.youtube.com/vi/dpcZRMyOnYw/hqdefault.jpg"
      },
      {
        id: 'cc-5',
        show: "C'mon Crush",
        rubricKey: 'cmon-crush',
        title: "C'MON CRUSH : SERGES KASSY SE CONFIE À SORAYA",
        duration: "36:40",
        guest: "Serges Kassy",
        date: "18 Septembre 2026",
        views: 19800,
        videoId: "0Mw0WvdZjz4",
        description: "Le reggae-maker ivoirien parle de musique, de convictions inébranlables et de ses attaches familiales dans un échange chaleureux et franc.",
        thumbnail: "https://img.youtube.com/vi/0Mw0WvdZjz4/hqdefault.jpg"
      },
      {
        id: 'cc-6',
        show: "C'mon Crush",
        rubricKey: 'cmon-crush',
        title: "C'MON CRUSH : JÉSUS JEEH, PARCOURS ET CONFIDENCES",
        duration: "29:15",
        guest: "Jésus Jeeh",
        date: "11 Septembre 2026",
        views: 9400,
        videoId: "zNGmiV1a-_M",
        description: "Découverte d'un univers musical singulier, anecdotes inédites et projets d'avenir avec une figure montante de la scène ivoirienne.",
        thumbnail: "https://img.youtube.com/vi/zNGmiV1a-_M/hqdefault.jpg"
      }
    ]
  },

  // 3. TRANCHES DE VIE
  {
    key: 'tranche-de-vie',
    title: 'Tranches de vie',
    subtitle: 'Portraits intenses, mémoires vivantes et récits poignants',
    color: '#277898',
    bgRgba: 'rgba(39, 120, 152, 0.88)',
    accentClass: 'text-[#277898]',
    borderClass: 'border-[#277898]',
    badgeClass: 'bg-[#277898]',
    description: "Des témoignages exclusifs d'hommes et de femmes aux destins hors du commun, marqués par l'histoire contemporaine, les épreuves et l'espérance.",
    videos: [
      {
        id: 'tv-dec-1',
        show: 'Tranches de vie',
        rubricKey: 'tranche-de-vie',
        title: "TRANCHES DE VIE : INTERVIEW EXCLUSIVE — MME JENNIFER BOLOU",
        duration: "Ven. 18 déc. · 12h",
        guest: "Mme Jennifer Bolou, femme politique",
        date: "Vendredi 18 Décembre 2026 · 12h",
        views: 17200,
        videoId: "",
        description: "Interview exclusive de Mme Jennifer Bolou, femme politique, dans Tranches de vie. À retrouver sur la chaîne YouTube Résiste.",
        thumbnail: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.18_4cd60546.jpeg"
      },
      {
        id: 'tv-1',
        show: 'Tranches de vie',
        rubricKey: 'tranche-de-vie',
        title: "TRANCHES DE VIE : MARTHE DAKAUD, EX-AGENTE D'AIR AFRIQUE",
        duration: "27:50",
        guest: "Marthe Dakaud",
        date: "23 Octobre 2026",
        views: 15600,
        videoId: "andLetAlUnQ",
        description: "Témoignage historique et humain bouleversant d'une pionnière de la compagnie panafricaine Air Afrique sur l'âge d'or de l'aviation et ses combats.",
        thumbnail: "https://img.youtube.com/vi/andLetAlUnQ/hqdefault.jpg"
      },
      {
        id: 'tv-2',
        show: 'Tranches de vie',
        rubricKey: 'tranche-de-vie',
        title: "TRANCHES DE VIE : MME DOGBO BLÉ GEORGETTE EN EXCLUSIVITÉ",
        duration: "41:30",
        guest: "Mme Dogbo Blé Georgette",
        date: "16 Octobre 2026",
        views: 28400,
        videoId: "sV_qEwxl7AM",
        description: "Dans cet entretien exclusif d'une rare intensité, Mme Dogbo Blé Georgette témoigne des années d'attente, de foi et de résilience auprès de sa famille.",
        thumbnail: "https://img.youtube.com/vi/sV_qEwxl7AM/hqdefault.jpg"
      },
      {
        id: 'tv-3',
        show: 'Tranches de vie',
        rubricKey: 'tranche-de-vie',
        title: "TRANCHES DE VIE : BESSÉ DOMINIQUE EN EXCLUSIVITÉ",
        duration: "33:15",
        guest: "Bessé Dominique",
        date: "05 Octobre 2026",
        views: 14700,
        videoId: "ETHBd9gr3lI",
        description: "Récit captivant d'un parcours semé d'épreuves, d'engagement fraternel et de fidélité à des idéaux de justice et de réconciliation.",
        thumbnail: "https://img.youtube.com/vi/ETHBd9gr3lI/hqdefault.jpg"
      },
      {
        id: 'tv-4',
        show: 'Tranches de vie',
        rubricKey: 'tranche-de-vie',
        title: "TRANCHES DE VIE : « JE NE RESSENS AUCUNE HAINE »",
        duration: "19:40",
        guest: "Témoignage exclusif",
        date: "21 Octobre 2026",
        views: 18200,
        videoId: "M_7oe33chMo",
        description: "Une leçon de pardon et d'apaisement. Des confidences bouleversantes sur le dépassement de la souffrance pour reconstruire l'avenir.",
        thumbnail: "https://img.youtube.com/vi/M_7oe33chMo/hqdefault.jpg"
      },
      {
        id: 'tv-5',
        show: 'Tranches de vie',
        rubricKey: 'tranche-de-vie',
        title: "TRANCHES DE VIE : LE JOUR OÙ ELLE A APPRIS L'ARRESTATION DE SON MARI",
        duration: "16:25",
        guest: "Mme Dogbo Blé Georgette",
        date: "20 Octobre 2026",
        views: 22100,
        videoId: "R9_c8rcXGBg",
        description: "Le récit minute par minute des événements qui ont fait basculer son foyer en avril 2011 et son combat silencieux pendant plus d'une décennie.",
        thumbnail: "https://img.youtube.com/vi/R9_c8rcXGBg/hqdefault.jpg"
      },
      {
        id: 'tv-6',
        show: 'Tranches de vie',
        rubricKey: 'tranche-de-vie',
        title: "TRANCHES DE VIE – EXTRAIT AVEC BESSÉ ANTOINETTE",
        duration: "15:50",
        guest: "Bessé Antoinette",
        date: "01 Octobre 2026",
        views: 11300,
        videoId: "iwwYzheBN5I",
        description: "Extrait émouvant sur la solidarité familiale, la survie pendant les crises et l'attachement indéfectible à la terre ivoirienne.",
        thumbnail: "https://img.youtube.com/vi/iwwYzheBN5I/hqdefault.jpg"
      }
    ]
  },

  // 4. LE TEMPS DE L'EMPLOI
  {
    key: 'temps-emploi',
    title: "Le Temps de l'Emploi",
    subtitle: "Recrutements, offres de la semaine, concours et conseils carrières",
    color: '#4A5320',
    bgRgba: 'rgba(74, 83, 32, 0.88)',
    accentClass: 'text-[#4A5320]',
    borderClass: 'border-[#4A5320]',
    badgeClass: 'bg-[#4A5320]',
    description: "Le rendez-vous vidéo incontournable pour les chercheurs d'emploi, jeunes diplômés et professionnels : annonces vérifiées, profils recherchés et opportunités d'insertion.",
    videos: [
      {
        id: 'te-1',
        show: "Le Temps de l'Emploi",
        rubricKey: 'temps-emploi',
        title: "LE TEMPS DE L'EMPLOI – LES OFFRES DE LA SEMAINE (26 OCTOBRE)",
        duration: "18:20",
        guest: "BOAD, Adenka & Entreprises partenaires",
        date: "26 Octobre 2026",
        views: 11200,
        videoId: "zpGGDKregRo",
        description: "15 postes qualifiés à la BOAD (finance, risques, communication), 8 profils chez Adenka Abidjan et plus de 200 postes d'ouvriers et chauffeurs.",
        thumbnail: "https://img.youtube.com/vi/zpGGDKregRo/hqdefault.jpg"
      },
      {
        id: 'te-2',
        show: "Le Temps de l'Emploi",
        rubricKey: 'temps-emploi',
        title: "LE TEMPS DE L'EMPLOI – LES OFFRES DE LA SEMAINE (19 OCTOBRE)",
        duration: "16:45",
        guest: "Rédaction Économie & Emploi",
        date: "19 Octobre 2026",
        views: 9800,
        videoId: "_-i0vMGUyrY",
        description: "Tour d'horizon des opportunités d'embauche dans les secteurs agro-industriel, bancaire, logistique et services numériques à Abidjan et en région.",
        thumbnail: "https://img.youtube.com/vi/_-i0vMGUyrY/hqdefault.jpg"
      },
      {
        id: 'te-3',
        show: "Le Temps de l'Emploi",
        rubricKey: 'temps-emploi',
        title: "LE TEMPS DE L'EMPLOI – VOTRE RENDEZ-VOUS EMPLOI DU JOUR",
        duration: "14:30",
        guest: "Agence Emploi Jeunes & Partenaires",
        date: "12 Octobre 2026",
        views: 8400,
        videoId: "lPGH70U7Ctc",
        description: "Comment postuler efficacement, soigner sa lettre de motivation et réussir son entretien d'embauche selon les recruteurs ivoiriens.",
        thumbnail: "https://img.youtube.com/vi/lPGH70U7Ctc/hqdefault.jpg"
      },
      {
        id: 'te-4',
        show: "Le Temps de l'Emploi",
        rubricKey: 'temps-emploi',
        title: "LE TEMPS DE L'EMPLOI – SÉLECTION SPÉCIALE RECRUTEMENT",
        duration: "20:10",
        guest: "Cabinets RH d'Abidjan",
        date: "06 Octobre 2026",
        views: 10500,
        videoId: "X5_soJZAcGw",
        description: "Focus sur les métiers en tension : comptabilité informatisée, télécoms, gestion de stocks et maintenance industrielle.",
        thumbnail: "https://img.youtube.com/vi/X5_soJZAcGw/hqdefault.jpg"
      },
      {
        id: 'te-5',
        show: "Le Temps de l'Emploi",
        rubricKey: 'temps-emploi',
        title: "LE TEMPS DE L'EMPLOI – POSTES À POURVOIR EN CÔTE D'IVOIRE",
        duration: "15:40",
        guest: "Observatoire national de l'Emploi",
        date: "28 Septembre 2026",
        views: 7900,
        videoId: "NxhghJWPX-U",
        description: "Les nouveaux dispositifs d'insertion des jeunes, les stages professionnels rémunérés et les bourses d'apprentissage de l'année 2026.",
        thumbnail: "https://img.youtube.com/vi/NxhghJWPX-U/hqdefault.jpg"
      },
      {
        id: 'te-6',
        show: "Le Temps de l'Emploi",
        rubricKey: 'temps-emploi',
        title: "DEVOIR DE MÉMOIRE – MAMADOU BEN SOUMAHORO : « NE JAMAIS NOUS LAISSER HUMILIER »",
        duration: "24:50",
        guest: "Archives & Analyses",
        date: "22 Septembre 2026",
        views: 17300,
        videoId: "1e6RQOgHeoY",
        description: "Rétrospective et témoignage marquant sur l'éthique du travail, la dignité professionnelle et l'histoire des grands journalistes et orateurs ivoiriens.",
        thumbnail: "https://img.youtube.com/vi/1e6RQOgHeoY/hqdefault.jpg"
      }
    ]
  }
];

interface EmissionViewProps {
  initialCategory?: string;
}

export function EmissionView({ initialCategory }: EmissionViewProps) {
  const { emissionVideos, resisteLiveVideos, isSyncingResiste, refreshResisteVideos } = useNewsStore();

  const mergedRubrics = useMemo<RubricConfig[]>(() => {
    const seedItems: EmissionVideoItem[] = RUBRICS_EMISSIONS.flatMap(r =>
      r.videos.map(v => ({ ...v, source: 'seed' as const }))
    );
    const mergedAll = mergeEmissionVideos(emissionVideos, resisteLiveVideos, seedItems);
    return RUBRICS_EMISSIONS.map(rubric => ({
      ...rubric,
      videos: mergedAll.filter(v => v.rubricKey === rubric.key)
    }));
  }, [emissionVideos, resisteLiveVideos]);

  const recentResisteVideos = useMemo<EmissionVideo[]>(() => {
    const editorialPlayable = emissionVideos.filter(v => Boolean(v.videoId));
    const combined = mergeEmissionVideos(editorialPlayable, resisteLiveVideos, []);
    return combined.filter(v => Boolean(v.videoId)).slice(0, 12);
  }, [emissionVideos, resisteLiveVideos]);

  const [selectedRubricKey, setSelectedRubricKey] = useState<string>(initialCategory || 'all');
  const [currentEpisode, setCurrentEpisode] = useState<EmissionVideo>(
    recentResisteVideos[0] || mergedRubrics[0].videos[0]
  );
  const [hasManualSelection, setHasManualSelection] = useState<boolean>(false);
  const [fullscreenEpisode, setFullscreenEpisode] = useState<EmissionVideo | null>(null);
  const theaterRef = useRef<HTMLDivElement>(null);

  // Auto-select latest playable RESISTE video once live feed arrives (unless user already picked one)
  useEffect(() => {
    if (!hasManualSelection && !initialCategory && recentResisteVideos.length > 0) {
      setCurrentEpisode(recentResisteVideos[0]);
    }
  }, [recentResisteVideos, hasManualSelection, initialCategory]);

  // Synchronize when initialCategory changes
  useEffect(() => {
    if (initialCategory) {
      const normalized = initialCategory.replace('emission:', '');
      setSelectedRubricKey(normalized);
      const targetRubric = mergedRubrics.find(r => r.key === normalized);
      if (targetRubric && targetRubric.videos.length > 0) {
        setCurrentEpisode(targetRubric.videos[0]);
      }
    }
  }, [initialCategory, mergedRubrics]);

  // ESC key handler for fullscreen modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && fullscreenEpisode) {
        setFullscreenEpisode(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fullscreenEpisode]);

  // Lock body scroll when fullscreen is active
  useEffect(() => {
    if (fullscreenEpisode) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [fullscreenEpisode]);

  const handleSelectVideo = (video: EmissionVideo) => {
    setHasManualSelection(true);
    setCurrentEpisode(video);
    if (theaterRef.current) {
      theaterRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 180, behavior: 'smooth' });
    }
  };

  const handleFilterClick = (key: string) => {
    setSelectedRubricKey(key);
    setHasManualSelection(true);
    if (key === 'resiste-recent') {
      if (recentResisteVideos.length > 0) {
        setCurrentEpisode(recentResisteVideos[0]);
      }
      return;
    }
    if (key !== 'all') {
      const targetRubric = mergedRubrics.find(r => r.key === key);
      if (targetRubric && targetRubric.videos.length > 0) {
        setCurrentEpisode(targetRubric.videos[0]);
      }
    }
  };

  const displayedRubrics =
    selectedRubricKey === 'all'
      ? mergedRubrics
      : selectedRubricKey === 'resiste-recent'
      ? []
      : mergedRubrics.filter(r => r.key === selectedRubricKey);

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
                fullscreenEpisode.rubricKey === 'grand-format' ? 'bg-[#0047FF]' :
                fullscreenEpisode.rubricKey === 'cmon-crush' ? 'bg-[#E51A1A]' :
                fullscreenEpisode.rubricKey === 'tranche-de-vie' ? 'bg-[#277898]' :
                'bg-[#4A5320]'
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
          <div className="flex-1 w-full flex flex-col items-center justify-center p-2 sm:p-6 bg-black gap-4">
            {fullscreenEpisode.videoId ? (
              <iframe
                src={`https://www.youtube.com/embed/${fullscreenEpisode.videoId}?autoplay=1&controls=1&modestbranding=1&rel=0&showinfo=0&iv_load_policy=3&playsinline=1&fs=1&enablejsapi=1`}
                title={fullscreenEpisode.title}
                className="w-full h-full max-h-[92vh] aspect-video border-0 shadow-2xl"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            ) : (
              <>
                <img
                  src={fullscreenEpisode.thumbnail}
                  alt={stripEmojis(fullscreenEpisode.title)}
                  className="max-w-full max-h-[78vh] object-contain shadow-2xl border border-white/15"
                />
                <a
                  href="https://www.youtube.com/@resistemedia"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  <span>À retrouver sur la chaîne YouTube Résiste</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SECTION DE PRÉSENTATION « ÉMISSIONS ET DÉBATS »          */}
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

        {/* Hero Content - Clean full-width balance without "Chaîne officielle" card */}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-14 space-y-5">
          <div className="space-y-4 max-w-4xl">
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
                  <span>Vidéo & Talk-Show</span>
                </div>
                <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-white mt-0.5 sm:mt-1">
                  Émissions & Débats
                </h1>
              </div>
            </div>

            <p className="hidden lg:block text-slate-300 text-sm sm:text-base leading-relaxed max-w-3xl font-normal">
              Retrouvez l’intégralité des 4 grands formats originaux de la rédaction de <strong className="text-white font-semibold">Résiste Média</strong> et du journal <strong className="text-white font-semibold">Le Temps</strong> : entretiens politiques, confidences d’artistes, mémoires vivantes et rendez-vous hebdomadaires pour l’emploi.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleFilterClick('all')}
                className={`px-4 py-2 text-xs font-bold transition-colors cursor-pointer rounded-sm ${
                  selectedRubricKey === 'all'
                    ? 'bg-white text-[#111315]'
                    : 'bg-slate-800 hover:bg-slate-700 text-white'
                }`}
              >
                Toutes les émissions
              </button>

              {recentResisteVideos.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleFilterClick('resiste-recent')}
                  className={`px-4 py-2 text-xs font-bold transition-colors cursor-pointer rounded-sm inline-flex items-center gap-1.5 ${
                    selectedRubricKey === 'resiste-recent'
                      ? 'bg-red-600 text-white ring-1 ring-white'
                      : 'bg-red-600/90 hover:bg-red-600 text-white'
                  }`}
                >
                  <Youtube className="w-3.5 h-3.5" />
                  <span>YouTube RESISTE ({recentResisteVideos.length})</span>
                </button>
              )}

              <button
                onClick={() => handleFilterClick('grand-format')}
                className={`px-4 py-2 text-xs font-bold transition-colors cursor-pointer rounded-sm text-white ${
                  selectedRubricKey === 'grand-format'
                    ? 'bg-[#0047FF] ring-1 ring-white'
                    : 'bg-[#0047FF]/90 hover:bg-[#0047FF]'
                }`}
              >
                Le Grand Moment
              </button>

              <button
                onClick={() => handleFilterClick('cmon-crush')}
                className={`px-4 py-2 text-xs font-bold transition-colors cursor-pointer rounded-sm text-white ${
                  selectedRubricKey === 'cmon-crush'
                    ? 'bg-[#E51A1A] ring-1 ring-white'
                    : 'bg-[#E51A1A]/90 hover:bg-[#E51A1A]'
                }`}
              >
                C'mon Crush
              </button>

              <button
                onClick={() => handleFilterClick('tranche-de-vie')}
                className={`px-4 py-2 text-xs font-bold transition-colors cursor-pointer rounded-sm text-white ${
                  selectedRubricKey === 'tranche-de-vie'
                    ? 'bg-[#277898] ring-1 ring-white'
                    : 'bg-[#277898]/90 hover:bg-[#277898]'
                }`}
              >
                Tranches de vie
              </button>

              <button
                onClick={() => handleFilterClick('temps-emploi')}
                className={`px-4 py-2 text-xs font-bold transition-colors cursor-pointer rounded-sm text-white ${
                  selectedRubricKey === 'temps-emploi'
                    ? 'bg-[#4A5320] ring-1 ring-white'
                    : 'bg-[#4A5320]/90 hover:bg-[#4A5320]'
                }`}
              >
                Le Temps de l'Emploi
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-2 sm:px-6 space-y-10 sm:space-y-16">
        
        {/* ======================================================== */}
        {/* LECTEUR PRINCIPAL EN VEDETTE (THEATER)                    */}
        {/* ======================================================== */}
        <div ref={theaterRef} className="scroll-mt-6">
          <div className="bg-[#111620] overflow-hidden border border-[#232a38] p-3 sm:p-7 space-y-4 sm:space-y-5">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3 px-1 sm:px-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-300">
                  Lecteur Vidéo
                </span>
              </div>
              
              <div className="flex items-center gap-2">
                <span className="hidden lg:inline text-xs text-slate-400 font-medium">
                  Cliquez sur une émission ci-dessous pour la regarder ici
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
              externalUrl="https://www.youtube.com/@resistemedia"
              badge={currentEpisode.show}
              onFullscreen={() => setFullscreenEpisode(currentEpisode)}
            />

            {/* Video Details */}
            <div className="space-y-2 sm:space-y-3 pt-1 px-1 sm:px-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className={`px-2.5 py-1 rounded-none sm:rounded-md text-white font-black text-xs uppercase tracking-wider shadow ${
                  currentEpisode.rubricKey === 'grand-format' ? 'bg-[#0047FF]' :
                  currentEpisode.rubricKey === 'cmon-crush' ? 'bg-[#E51A1A]' :
                  currentEpisode.rubricKey === 'tranche-de-vie' ? 'bg-[#277898]' :
                  'bg-[#4A5320]'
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
        {/* DERNIÈRES VIDÉOS DE LA CHAÎNE YOUTUBE RESISTE            */}
        {/* ======================================================== */}
        {(selectedRubricKey === 'all' || selectedRubricKey === 'resiste-recent') &&
          recentResisteVideos.length > 0 && (
            <section
              id="resiste-recent"
              data-testid="resiste-recent-section"
              className="space-y-4 sm:space-y-6 scroll-mt-20"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-[#111315] dark:border-[#364155] pb-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-red-600 dark:text-red-400">
                    <Youtube className="w-4 h-4" />
                    <span>Flux Officiel · Chaîne YouTube RESISTE</span>
                  </div>
                  <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#111315] dark:text-[#f4f2ed]">
                    Vidéos récentes de la chaîne RESISTE
                  </h3>
                </div>

                <div className="flex items-center gap-2.5 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => void refreshResisteVideos(true)}
                    disabled={isSyncingResiste}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] bg-white dark:bg-[#121722] hover:border-[#277898] text-xs font-bold text-[#111315] dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncingResiste ? 'animate-spin' : ''}`} />
                    <span>Actualiser</span>
                  </button>
                  <a
                    href={RESISTE_CHANNEL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider transition-colors"
                  >
                    <span>Chaîne YouTube</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {recentResisteVideos.slice(0, selectedRubricKey === 'resiste-recent' ? 12 : 6).map(video => {
                  const isCurrent = currentEpisode.id === video.id;
                  const cleanVideoTitle = stripEmojis(video.title);
                  return (
                    <article
                      key={`live-${video.id}`}
                      data-testid="resiste-live-video-card"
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
                            className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                            loading="lazy"
                            onError={e => {
                              if (video.videoId) {
                                (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${video.videoId}/hqdefault.jpg`;
                              }
                            }}
                          />
                          <div className="absolute inset-0 bg-black/25 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                            <div className="w-11 h-11 rounded-full bg-red-600/90 text-white flex items-center justify-center shadow-xl group-hover:bg-red-600 group-hover:scale-110 transition-all duration-300">
                              <Play className="w-5 h-5 fill-white ml-0.5" />
                            </div>
                          </div>
                          <span className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                            RESISTE
                          </span>
                          {isCurrent && (
                            <span className="absolute bottom-2 left-2 bg-[#277898] text-white text-[10px] font-bold uppercase px-2 py-0.5">
                              En lecture
                            </span>
                          )}
                        </div>

                        <div className="px-4 py-1 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold uppercase tracking-[0.12em] text-[#277898] dark:text-[#53b4d8]">
                              {video.show}
                            </span>
                            <span className="text-[#6e747c] dark:text-slate-400">{video.date}</span>
                          </div>
                          <h4 className="font-serif text-sm sm:text-base font-bold text-[#111315] dark:text-[#f4f2ed] group-hover:text-[#277898] dark:group-hover:text-[#53b4d8] transition-colors line-clamp-2 leading-snug">
                            {cleanVideoTitle}
                          </h4>
                        </div>
                      </div>

                      <div className="px-4 py-3 border-t border-[#e3e0d6] dark:border-[#232a38] flex items-center justify-between text-xs text-[#6e747c] dark:text-slate-400 mt-2">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setFullscreenEpisode(video);
                          }}
                          className="px-2.5 py-1 rounded-sm bg-[#f3f1ec] dark:bg-[#1a2130] hover:bg-[#e3e0d6] dark:hover:bg-[#232a38] text-[#111315] dark:text-slate-200 text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Maximize2 className="w-3 h-3" />
                          <span>Plein écran</span>
                        </button>
                        <span className="font-bold text-[#277898] dark:text-[#53b4d8] inline-flex items-center gap-1">
                          Regarder <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

        {/* ======================================================== */}
        {/* LES RUBRIQUES D'ÉMISSIONS SÉLECTIONNÉES                 */}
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
                      <span>Rubrique Officielle Résiste Média</span>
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

                  {/* Boutons « 6 vidéos » et « Voir le dernier numéro » : masqués sur mobile ET tablette */}
                  <div className="hidden lg:flex items-center gap-3 shrink-0">
                    <span className="px-3 py-1.5 rounded-xl bg-black/40 backdrop-blur-md text-white font-bold text-xs border border-white/20">
                      {rubric.videos.length} vidéos disponibles
                    </span>
                    <button
                      onClick={() => handleSelectVideo(rubric.videos[0])}
                      className="px-4 py-2 rounded-xl bg-white text-slate-950 font-black text-xs hover:bg-white/90 shadow-lg transition inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-slate-950" />
                      Voir le dernier numéro
                    </button>
                  </div>
                </div>
              </div>

              {/* Grid of authentic videos */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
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
                            className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                            loading="lazy"
                            onError={(e) => {
                              if (video.videoId) {
                                (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${video.videoId}/hqdefault.jpg`;
                              }
                            }}
                          />

                          {video.videoId ? (
                            <div className="absolute inset-0 bg-black/25 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                              <div className="w-11 h-11 rounded-full bg-red-600/90 text-white flex items-center justify-center shadow-xl group-hover:bg-red-600 group-hover:scale-110 transition-all duration-300">
                                <Play className="w-5 h-5 fill-white ml-0.5" />
                              </div>
                            </div>
                          ) : (
                            <span className="absolute top-2 right-2 bg-red-600/95 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                              YouTube Résiste
                            </span>
                          )}

                          <span className="hidden lg:inline-block absolute bottom-2 right-2 bg-black/85 text-white text-[11px] font-mono px-2 py-0.5">
                            {video.duration}
                          </span>

                          {isCurrent && (
                            <span className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-bold uppercase px-2 py-0.5">
                              En vedette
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
                            {video.videoId ? 'Regarder' : 'Voir l’affiche'}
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
