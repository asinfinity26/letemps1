import fs from 'fs';

const articles = JSON.parse(fs.readFileSync('/tmp_articles.json', 'utf8'));

const tsContent = `/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Article {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  image_url: string;
  youtube_url?: string;
  is_premium: boolean;
  status: 'published' | 'draft' | 'archived';
  is_featured: boolean;
  published_at: string;
  views: number;
  content: string;
}

export interface Rubric {
  slug: string;
  name: string;
  section: 'Accueil' | 'Émission' | 'Week-end' | 'FYI';
  color: string;
  videoFormat?: boolean;
}

export interface Edition {
  id: string;
  number: number;
  date: string;
  title: string;
  cover_image_url: string;
  pdf_url?: string;
  page_count: number;
  summary: string;
}

export const BRAND_ASSETS = {
  logo: "https://media.base44.com/images/public/6ad350161b96842a13df8530/0b2eaf42e_logo.png/v1/fit/w_180,h_180/0b2eaf42e_logo.png",
  uneDuJour: "https://media.base44.com/images/public/user_6ab1d576fc8f20281531c010/c3bc62392_CRRRR.png",
  featuredVideoId: "ePYghfDPMIw",
  contactEmail: "redaction@letemps.ci",
  phone: "+225 27 20 25 30 00",
  address: "Boulevard de la République, Le Plateau, Abidjan - Côte d'Ivoire"
};

export const RUBRICS: Rubric[] = [
  { slug: "actualite", name: "Actualité", section: "Accueil", color: "#0047FF" },
  { slug: "economie", name: "Économie", section: "Accueil", color: "#4A5320" },
  { slug: "societe", name: "Société", section: "Accueil", color: "#0029C0" },
  { slug: "faits-divers", name: "Faits divers", section: "Accueil", color: "#0A3F29" },
  { slug: "flash-info", name: "Flash info", section: "Accueil", color: "#E51A1A" },
  { slug: "sport", name: "Sport", section: "Accueil", color: "#0029C0" },
  { slug: "portraits", name: "Portraits", section: "Accueil", color: "#4B2354" },
  { slug: "international", name: "International", section: "Accueil", color: "#800020" },
  { slug: "le-grand-format", name: "Le Grand format", section: "Émission", color: "#0047FF", videoFormat: true },
  { slug: "cmon-crush", name: "C'mon Crush", section: "Émission", color: "#E51A1A", videoFormat: true },
  { slug: "tranche-de-vie", name: "Tranche de vie", section: "Émission", color: "#277898", videoFormat: true },
  { slug: "le-temps-de-lemploi", name: "Le temps de l'emploi", section: "Émission", color: "#4A5320", videoFormat: true },
  { slug: "le-temps-weekend", name: "Le temps weekend", section: "Week-end", color: "#0047FF", videoFormat: true },
  { slug: "enquetes-de-la-semaine", name: "Enquêtes de la semaine", section: "Week-end", color: "#800020", videoFormat: true },
  { slug: "le-temps-des-archives", name: "Le temps des archives", section: "Week-end", color: "#4B2354", videoFormat: true },
  { slug: "fyi", name: "FYI", section: "FYI", color: "#00A896" }
];

export const INITIAL_ARTICLES: Article[] = ${JSON.stringify(articles, null, 2)};

export const INITIAL_EDITIONS: Edition[] = [
  {
    id: "ed-2026-10-27",
    number: 5842,
    date: "2026-10-27",
    title: "Édition Quotidienne N° 5842",
    cover_image_url: "https://media.base44.com/images/public/user_6ab1d576fc8f20281531c010/c3bc62392_CRRRR.png",
    page_count: 24,
    summary: "À la une : Plan d'urgence industriel, préparation CAN 2027 et décryptage des réformes économiques."
  },
  {
    id: "ed-2026-10-26",
    number: 5841,
    date: "2026-10-26",
    title: "Édition Quotidienne N° 5841",
    cover_image_url: "https://media.base44.com/images/public/6ad350161b96842a13df8530/86175c5de_generated_image.png",
    page_count: 20,
    summary: "Bilan économique du troisième trimestre et dossier spécial sur la rentrée universitaire."
  },
  {
    id: "ed-2026-10-24",
    number: 5840,
    date: "2026-10-24",
    title: "Le Temps Week-End N° 5840",
    cover_image_url: "https://media.base44.com/images/public/6ad350161b96842a13df8530/6200619c9_generated_image.png",
    page_count: 32,
    summary: "Cahier spécial Culture : Rencontre avec les nouveaux maîtres de la peinture ivoirienne."
  },
  {
    id: "ed-2026-10-23",
    number: 5839,
    date: "2026-10-23",
    title: "Édition Quotidienne N° 5839",
    cover_image_url: "https://media.base44.com/images/public/6ad350161b96842a13df8530/397ae5e84_generated_image.png",
    page_count: 20,
    summary: "Diplomatie : Sommet Union Européenne - Union Africaine, les positions ivoiriennes."
  }
];

export const FYI_STORIES = [
  {
    id: "fyi-1",
    title: "Pourquoi le prix du cacao bat tous les records mondiaux ?",
    author: "Équipe FYI",
    duration: "1:45",
    video_url: "https://assets.mixkit.co/videos/preview/mixkit-african-market-busy-with-people-42171-large.mp4",
    likes: 1240,
    tag: "#Économie"
  },
  {
    id: "fyi-2",
    title: "5 innovations ivoiriennes qui révolutionnent l'agriculture",
    author: "Équipe FYI",
    duration: "2:10",
    video_url: "https://assets.mixkit.co/videos/preview/mixkit-drone-flying-over-a-large-green-field-42777-large.mp4",
    likes: 890,
    tag: "#Tech"
  },
  {
    id: "fyi-3",
    title: "CAN 2027 : Où en sont les travaux des stades à Yamoussoukro ?",
    author: "Équipe FYI",
    duration: "1:30",
    video_url: "https://assets.mixkit.co/videos/preview/mixkit-soccer-player-controlling-the-ball-in-a-stadium-42861-large.mp4",
    likes: 2150,
    tag: "#Sport"
  }
];

export const FLASH_NEWS = [
  { id: "f1", time: "16:04", title: "Abidjan : fluidification du trafic sur le 5e pont ce mardi soir.", category: "Société" },
  { id: "f2", time: "15:20", title: "Cacao : la Côte d'Ivoire et le Ghana harmonisent leur barème de prime différentielle.", category: "Économie" },
  { id: "f3", time: "14:45", title: "Éléphants : publication de la liste des 25 joueurs convoqués pour le stage de Yamoussoukro.", category: "Sport" },
  { id: "f4", time: "13:30", title: "Conseil des ministres : nomination de nouveaux préfets de région.", category: "Politique" },
  { id: "f5", time: "11:15", title: "Marché de gros de Bouaké : nouvelle halle de conservation frigorifique inaugurée.", category: "Société" }
];
`;

fs.writeFileSync('src/data/mockData.ts', tsContent);
console.log("Updated src/data/mockData.ts with all 48 articles");
