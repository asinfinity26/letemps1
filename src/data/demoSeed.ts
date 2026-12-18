/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Article, INITIAL_ARTICLES, RUBRICS } from './mockData';
import {
  UserAccount,
  Journalist,
  CategoryItem,
  MediaItem,
  CommentItem,
  SubscriptionOffer,
  Transaction,
  TeamActivity
} from './types';

export const SEED_USERS: UserAccount[] = [];

export const SEED_JOURNALISTS: Journalist[] = [
  {
    id: 'j_1',
    name: 'Aminata Touré',
    role: 'Grand Reporter • Société & Éducation',
    email: 'a.toure@letemps.ci',
    bio: 'Spécialiste des questions sociales, éducatives et d’urbanisme à Abidjan depuis 8 ans.',
    avatar: '/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.10__1__4f5b94c6.jpeg',
    active: true,
    joinedAt: '2022-03-14'
  },
  {
    id: 'j_2',
    name: 'Mamadou Sanogo',
    role: 'Chef de Rubrique Économie',
    email: 'm.sanogo@letemps.ci',
    bio: 'Analyste des filières agricoles, du secteur cacao et des finances publiques de l’UEMOA.',
    avatar: '/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.09__1__f23abd1e.jpeg',
    active: true,
    joinedAt: '2021-09-01'
  },
  {
    id: 'j_3',
    name: 'Konan Yao',
    role: 'Rédacteur Politique & Régions',
    email: 'k.yao@letemps.ci',
    bio: 'Correspondant permanent couvrant les politiques agricoles et les grands chantiers régionaux.',
    avatar: '/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.14_32eb42ea.jpeg',
    active: true,
    joinedAt: '2023-01-10'
  },
  {
    id: 'j_4',
    name: 'Bakary Cissé',
    role: 'Journaliste d’Investigation',
    email: 'b.cisse@letemps.ci',
    bio: 'Enquêtes de terrain sur les infrastructures, l’environnement et les dynamiques transfrontalières.',
    avatar: '/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.13_05393360.jpeg',
    active: true,
    joinedAt: '2020-11-05'
  },
  {
    id: 'j_5',
    name: 'Dr. Aïssata Koné',
    role: 'Chroniqueuse Santé & Société',
    email: 'a.kone@letemps.ci',
    bio: 'Médecin de santé publique et chroniqueuse dédiée à la prévention et au bien-être.',
    avatar: '/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.35.09_2afba8df.jpeg',
    active: true,
    joinedAt: '2024-02-18'
  },
  {
    id: 'j_6',
    name: 'Rédaction Le Temps',
    role: 'Desk Central & Dépêches',
    email: 'redaction@letemps.ci',
    bio: 'Équipe de permanence chargée du fil continu Le Temps 18h et des éditions spéciales.',
    avatar: '/assets/aistudio/CRRRR2__1__ed472774.png',
    active: true,
    joinedAt: '2019-01-01'
  }
];

export const SEED_CATEGORIES: CategoryItem[] = RUBRICS.filter(
  r => r.section === 'Le Temps 18h'
).map((r, idx) => ({
  id: `cat_${idx + 1}`,
  slug: r.slug,
  name: r.name,
  color: r.color,
  description: `Dossiers, reportages et analyses de la rubrique ${r.name}.`
}));

const EXTRA_EDITORIAL_ARTICLES: Article[] = [
  {
    id: 'draft-1',
    title: 'Port d’Abidjan : les nouveaux quais à conteneurs face au défi logistique régional',
    excerpt: 'Analyse chiffrée des cadences portuaires et des projets de desserte ferroviaire vers l’hinterland ouest-africain.',
    category: 'Économie',
    author: 'Mamadou Sanogo',
    image_url: '/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.31.18_bb07d185.jpeg',
    is_premium: true,
    status: 'pending_review',
    is_featured: false,
    published_at: '2026-10-27T15:10:00',
    views: 0,
    content: '<p>Avec l’extension du deuxième terminal à conteneurs, le Port autonome d’Abidjan ambitionne de capter une part croissante du trafic en transit vers le Mali et le Burkina Faso.</p><p>Notre enquête détaille les investissements douaniers, le renouvellement des portiques automatisés et l’impact attendu sur les délais de dédouanement pour les importateurs ivoiriens.</p>'
  },
  {
    id: 'draft-2',
    title: 'Numérique à l’école : premier bilan des salles multimédias dans le District des Lacs',
    excerpt: 'Plus de quarante collèges ruraux testent des tablettes éducatives hors ligne pour combler la fracture numérique.',
    category: 'Société',
    author: 'Aminata Touré',
    image_url: '/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.35.09__1__828452eb.jpeg',
    is_premium: false,
    status: 'draft',
    is_featured: false,
    published_at: '2026-10-27T14:20:00',
    views: 0,
    content: '<p>Dans plusieurs établissements secondaires de Yamoussoukro et Toumodi, l’intégration d’outils numériques autonomes transforme les cours de sciences et de mathématiques.</p><p>Les enseignants soulignent toutefois le besoin d’un plan de maintenance solaire pérenne.</p>'
  },
  {
    id: 'draft-3',
    title: 'Basket-ball ivoirien : la préparation stratégique des Éléphants pour les fenêtres FIBA',
    excerpt: 'Entretien exclusif avec le staff technique sur le rajeunissement de l’effectif et les stages d’évaluation à Abidjan.',
    category: 'Sport',
    author: 'Konan Yao',
    image_url: '/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.10__2__6b637d03.jpeg',
    is_premium: true,
    status: 'pending_review',
    is_featured: false,
    published_at: '2026-10-27T12:45:00',
    views: 0,
    content: '<p>À quelques mois des prochaines échéances continentales, la sélection nationale masculine entame un nouveau cycle axé sur la défense collective et l’intégration des jeunes pousses du championnat local.</p>'
  },
  {
    id: 'unpub-1',
    title: 'Archive spéciale : retour sur la réforme fiscale des PME artisanales',
    excerpt: 'Dossier archivé suite à la publication de la nouvelle loi de finances rectificative.',
    category: 'Actualité',
    author: 'Bakary Cissé',
    image_url: '/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.15_cd66436f.jpeg',
    is_premium: false,
    status: 'unpublished',
    is_featured: false,
    published_at: '2026-10-15T09:00:00',
    views: 842,
    content: '<p>Cet article a été retiré de la mise en ligne publique en attendant l’actualisation des barèmes fiscaux applicables au premier trimestre.</p>'
  }
];

const PREMIUM_CONTENT_ENRICHMENTS: Record<string, string> = {
  'act-4': '<p>Le tronçon routier Toro-Kinkéné-Kong constitue un jalon décisif pour la connectivité interrégionale dans le nord de la Côte d’Ivoire. Les usagers témoignent d’un gain de temps substantiel et d’un confort de circulation inédit.</p><p>Selon les données techniques recueillies par notre rédaction auprès de la maîtrise d’ouvrage, cet axe de 78 kilomètres intègre des ouvrages de drainage renforcés pour résister aux crues saisonnières et réduire de 45 % le coût du fret agricole vers les marchés de Korhogo et Bouaké.</p><p>Les coopératives de mangues et d’anacarde interrogées sur place estiment que les pertes post-récolte pourraient chuter dès la prochaine campagne grâce à l’arrivée plus rapide des camions frigorifiques.</p>',
  'eco-1': '<p>Le ministère des Ressources animales et halieutiques a officialisé ce matin le déblocage de 700 millions de francs CFA au bénéfice des coopératives d’éleveurs affectées par les récentes sécheresses dans le septentrion ivoirien.</p><p>Ce plan d’urgence comprend des indemnisations directes, l’accès à des aliments pour bétail subventionnés et un accompagnement vétérinaire renforcé dans les zones pastorales de Ferkessédougou, Tengrela et Boundiali.</p><p>D’après notre analyse budgétaire détaillée, les versements s’effectueront par tranches trimestrielles via un registre biométrique validé avec les chambres régionales d’agriculture afin de garantir la traçabilité intégrale des fonds publics.</p>',
  'eco-6': '<p>Les grands groupes agro-industriels installés dans la zone portuaire de San Pedro accélèrent la mise en service de nouvelles lignes de broyage de fèves pour porter la transformation locale au-delà de 45 % de la récolte nationale.</p><p>Ce virage industriel s’accompagne d’exigences strictes de traçabilité parcellaire et de rémunération directe des producteurs certifiés, analysées en profondeur dans notre dossier exclusif réservé aux abonnés.</p>',
  'soc-5': '<p>À Abidjan, l’ouverture de centres d’accompagnement psychologique de proximité marque un tournant dans la prise en charge de la santé mentale, longtemps reléguée au second plan des priorités sanitaires.</p><p>Nos journalistes ont suivi pendant trois semaines le quotidien des équipes pluridisciplinaires de Yopougon et Treichville, révélant les défis de financement, la formation des travailleurs sociaux et l’essor des lignes d’écoute anonymes.</p>'
};

export const SEED_ARTICLES: Article[] = [
  ...EXTRA_EDITORIAL_ARTICLES,
  ...INITIAL_ARTICLES.map(art => ({
    ...art,
    content: PREMIUM_CONTENT_ENRICHMENTS[art.id] || art.content
  }))
];

export const SEED_MEDIA: MediaItem[] = [
  {
    id: 'med_dec_int_1',
    title: 'Brésil : Raoni Metuktire, icône de la défense de l’Amazonie, est mort à 94 ans',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.05_1ff515d4.jpeg',
    type: 'image',
    addedAt: '2026-12-18T11:40:00Z',
    addedBy: ''
  },
  {
    id: 'med_fb_3',
    title: 'Le Temps, toujours plus proche de vous : découvrez notre nouveau site internet le 17 décembre 2026',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.03__2__c20d80e1.jpeg',
    type: 'image',
    addedAt: '2026-12-18T11:30:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_fl_1',
    title: 'Xénophobie et préférence nationale : le gouvernement mis en garde',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.06__1__478e39e9.jpeg',
    type: 'image',
    addedAt: '2026-12-18T11:20:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_fd_1',
    title: 'Adjamé : il vole 7,26 millions FCFA et perd tout aux paris sportifs en quelques heures',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.06__3__7762794e.jpeg',
    type: 'image',
    addedAt: '2026-12-18T11:10:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_por_1',
    title: 'Charlette N’Guessan : l’Ivoirienne qui met l’intelligence artificielle au service de l’Afrique',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.06__2__228ebbd1.jpeg',
    type: 'image',
    addedAt: '2026-12-18T11:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_fl_2',
    title: 'Du plomb dans des produits de consommation : enfants et femmes enceintes exposés',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.06_c474e748.jpeg',
    type: 'image',
    addedAt: '2026-12-18T10:45:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_san_1',
    title: 'Lutte contre le sida : la Côte d’Ivoire maintient le cap vers 2030',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.07__1__4011a9c3.jpeg',
    type: 'image',
    addedAt: '2026-12-18T10:30:00Z',
    addedBy: ''
  },
  {
    id: 'med_fb_1',
    title: 'Hommage : les mots de Marie Odette Lorougnon pour Gbagbo',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.03_26873bfc.jpeg',
    type: 'image',
    addedAt: '2026-12-17T18:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_fb_4',
    title: 'Cocody : le restaurant de Yvidero ravagé par un incendie',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.03__3__7122bf88.jpeg',
    type: 'image',
    addedAt: '2026-12-17T15:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_fb_2',
    title: 'Côte d’Ivoire : le gouvernement annonce la dissolution du CEPICI',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.03__1__b2eaa916.jpeg',
    type: 'image',
    addedAt: '2026-12-16T18:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_em_1',
    title: 'Le Grand Moment — Interview exclusive : Abdon Bayeto',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.07_6d17e96b.jpeg',
    type: 'image',
    addedAt: '2026-12-16T18:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_em_2',
    title: 'Tranches de vie — Interview exclusive : Mme Jennifer Bolou',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.18_4cd60546.jpeg',
    type: 'image',
    addedAt: '2026-12-18T12:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_em_3',
    title: 'Le Grand Moment — Interview exclusive : Dr Ousmane Chérif',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.22_31c72ad7.jpeg',
    type: 'image',
    addedAt: '2026-12-09T18:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_ed_6560',
    title: 'Une Le Temps 18H N° 6560 — Lundi 14 décembre 2026',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.07__2__672fd472.jpeg',
    type: 'image',
    addedAt: '2026-12-14T06:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_ed_we24',
    title: 'Une Le Temps Week-end N° 24 — Samedi 12 au vendredi 18 décembre 2026',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.17__1__7766deb7.jpeg',
    type: 'image',
    addedAt: '2026-12-12T06:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_ed_6558',
    title: 'Une Le Temps 18H N° 6558 — Jeudi 10 décembre 2026',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.19__1__8adc9a99.jpeg',
    type: 'image',
    addedAt: '2026-12-10T06:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_ed_6557',
    title: 'Une Le Temps 18H N° 6557 — Mercredi 9 décembre 2026',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.18__2__47e41c09.jpeg',
    type: 'image',
    addedAt: '2026-12-09T06:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_ed_6556',
    title: 'Une Le Temps 18H N° 6556 — Mardi 8 décembre 2026',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.20__3__67f20fce.jpeg',
    type: 'image',
    addedAt: '2026-12-08T06:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_act_2',
    title: 'Bingerville : une caravane de solidarité au profit des enfants vulnérables',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.08__3__516a8f2c.jpeg',
    type: 'image',
    addedAt: '2026-12-16T10:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_act_3',
    title: 'Hommage à Laurent Gbagbo : Mme Nadiany Bamba Gbagbo marraine de l’événement',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.17_6eeee07e.jpeg',
    type: 'image',
    addedAt: '2026-12-12T10:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_fl_5',
    title: 'Taekwondo : Jean-Marc Yacé réélu pour 4 ans',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.08_75d2ae5a.jpeg',
    type: 'image',
    addedAt: '2026-12-15T18:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_fl_6',
    title: 'Transit maritime en Côte d’Ivoire : rien ne va plus dans le secteur portuaire',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.19__2__56def036.jpeg',
    type: 'image',
    addedAt: '2026-12-14T18:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_fl_7',
    title: 'À 3 ans de la présidentielle en CI : comment Ouattara veut positionner son petit frère',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.19_dc28701c.jpeg',
    type: 'image',
    addedAt: '2026-12-13T18:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_fl_8',
    title: 'Chantage sexuel en CI et au Nigeria : comment le FBI traque les criminels',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.20__2__13b8cbf9.jpeg',
    type: 'image',
    addedAt: '2026-12-11T18:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_fd_3',
    title: 'Un policier poursuivi pour détournement de plus d’un milliard de francs',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.12__1__196a3523.jpeg',
    type: 'image',
    addedAt: '2026-12-16T14:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_fd_4',
    title: 'Angré : un livreur écrasé par un camion après un contrôle de police à Abidjan',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.17__3__dc739e39.jpeg',
    type: 'image',
    addedAt: '2026-12-15T12:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_fd_5',
    title: 'Abobo : un Ivoirien interpellé avec l’appui du FBI',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.18__1__11d089f7.jpeg',
    type: 'image',
    addedAt: '2026-12-14T11:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_fd_6',
    title: 'Abidjan : plus de 300 accidents en trois jours',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.18__3__3078d4b4.jpeg',
    type: 'image',
    addedAt: '2026-12-13T11:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_fd_7',
    title: 'Tanda : un homme retrouvé mort après un incendie dans son studio',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.20__1__63c50dab.jpeg',
    type: 'image',
    addedAt: '2026-12-11T10:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_fd_8',
    title: 'Yopougon : un gbaka fait deux morts, le conducteur interpellé',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.21__1__ff393309.jpeg',
    type: 'image',
    addedAt: '2026-12-10T10:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_por_2',
    title: 'Fally Ipupa, l’aigle de la musique africaine',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.08__1__9597fd63.jpeg',
    type: 'image',
    addedAt: '2026-12-16T16:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_por_3',
    title: 'Dobet Gnahoré : la voix ivoirienne qui fait rayonner l’Afrique à l’international',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.17__2__e2ab8aba.jpeg',
    type: 'image',
    addedAt: '2026-12-14T16:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_por_4',
    title: 'Marie-Josée Ta Lou-Smith, la sprinteuse ivoirienne qui défie les limites',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.19__3__9c3970e7.jpeg',
    type: 'image',
    addedAt: '2026-12-12T16:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_por_5',
    title: 'Gabriel Tiacoh, le premier héros olympique de la Côte d’Ivoire',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.21__3__00ea820f.jpeg',
    type: 'image',
    addedAt: '2026-12-10T16:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_rp_1',
    title: 'Revue de presse — Le Canard Déchaîné N°409',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.08__2__3f0b307e.jpeg',
    type: 'image',
    addedAt: '2026-12-14T08:00:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_rp_2',
    title: 'Revue de presse — Dernière Heure Monde N°1660',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.09__1__da883421.jpeg',
    type: 'image',
    addedAt: '2026-12-14T07:55:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_rp_3',
    title: 'Revue de presse — Le Nouveau Réveil N°7251',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.09_707af4d0.jpeg',
    type: 'image',
    addedAt: '2026-12-14T07:50:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_rp_4',
    title: 'Revue de presse — Le Quotidien d’Abidjan N°5242',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.10__1__dc6fa50a.jpeg',
    type: 'image',
    addedAt: '2026-12-14T07:45:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_rp_5',
    title: 'Revue de presse — La Voie Originale N°1620',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.10_1609a09d.jpeg',
    type: 'image',
    addedAt: '2026-12-14T07:40:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_rp_6',
    title: 'Revue de presse — Soir Info N°9628',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.11__1__9dcfa846.jpeg',
    type: 'image',
    addedAt: '2026-12-14T07:35:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_rp_7',
    title: 'Revue de presse — Le Sursaut N°2462',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.11_a4509379.jpeg',
    type: 'image',
    addedAt: '2026-12-14T07:30:00Z',
    addedBy: ''
  },
  {
    id: 'med_dec_rp_8',
    title: 'Revue de presse — L’Inter N°8530',
    url: '/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.12_fb2988d8.jpeg',
    type: 'image',
    addedAt: '2026-12-14T07:25:00Z',
    addedBy: ''
  },
  {
    id: 'med_1',
    title: 'À la Une — Opération Bagoué',
    url: '/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.09_7a5e07ea.jpeg',
    type: 'image',
    addedAt: '2026-10-27T08:00:00Z',
    addedBy: 'Sarah M.'
  },
  {
    id: 'med_2',
    title: 'Élevage & Soutien rural',
    url: '/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.09__1__f23abd1e.jpeg',
    type: 'image',
    addedAt: '2026-10-27T07:30:00Z',
    addedBy: 'Mamadou Sanogo'
  },
  {
    id: 'med_3',
    title: 'Distribution kits scolaires Abobo',
    url: '/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.10__1__4f5b94c6.jpeg',
    type: 'image',
    addedAt: '2026-10-26T13:50:00Z',
    addedBy: 'Aminata Touré'
  },
  {
    id: 'med_4',
    title: 'Sport & Cahier Week-End',
    url: '/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.10__2__6b637d03.jpeg',
    type: 'image',
    addedAt: '2026-10-25T16:10:00Z',
    addedBy: 'Konan Yao'
  },
  {
    id: 'med_5',
    title: 'Infrastructures routières Nord',
    url: '/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.13_05393360.jpeg',
    type: 'image',
    addedAt: '2026-10-24T15:00:00Z',
    addedBy: 'Bakary Cissé'
  },
  {
    id: 'med_6',
    title: 'Filière cacao & coopératives',
    url: '/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.31.139_abdac5e0.jpeg',
    type: 'image',
    addedAt: '2026-10-24T11:20:00Z',
    addedBy: 'Mamadou Sanogo'
  },
  {
    id: 'med_7',
    title: 'Agriculture vivrière nationale',
    url: '/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.14_32eb42ea.jpeg',
    type: 'image',
    addedAt: '2026-10-23T10:40:00Z',
    addedBy: 'Konan Yao'
  },
  {
    id: 'med_8',
    title: 'Santé & Société Abidjan',
    url: '/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.35.09_2afba8df.jpeg',
    type: 'image',
    addedAt: '2026-10-22T09:15:00Z',
    addedBy: 'Dr. Aïssata Koné'
  },
  {
    id: 'med_9',
    title: 'Reportage Vidéo — Bagoué',
    url: 'https://www.youtube.com/watch?v=ePYghfDPMIw',
    type: 'video',
    addedAt: '2026-10-27T08:15:00Z',
    addedBy: 'Sarah M.'
  },
  {
    id: 'med_10',
    title: 'C’mon Crush — Musique urbaine à Abidjan',
    url: 'https://www.youtube.com/watch?v=q0Fcf5qbdjM',
    type: 'video',
    addedAt: '2026-10-25T19:00:00Z',
    addedBy: 'Rédaction Le Temps'
  }
];

export const SEED_COMMENTS: CommentItem[] = [
  {
    id: 'com_1',
    articleId: 'act-1',
    articleTitle: 'Orpaillage illégal : dix dragues détruites sur le fleuve Bagoué',
    author: 'Moussa Coulibaly',
    email: 'moussa.c@exemple.ci',
    date: '27 octobre 2026 à 10:15',
    text: 'Excellente initiative pour protéger nos rivières. Il faut maintenir la pression sur les sites clandestins.',
    likes: 14,
    status: 'approved'
  },
  {
    id: 'com_2',
    articleId: 'act-1',
    articleTitle: 'Orpaillage illégal : dix dragues détruites sur le fleuve Bagoué',
    author: 'Nadine Koffi',
    email: 'nadine.k@exemple.ci',
    date: '27 octobre 2026 à 11:42',
    text: 'Les riverains attendent aussi un programme d’assainissement de l’eau potable dans les villages voisins.',
    likes: 7,
    status: 'approved'
  },
  {
    id: 'com_3',
    articleId: 'eco-1',
    articleTitle: 'Élevage : 700 millions de FCFA annoncés pour indemniser des éleveurs sinistrés',
    author: 'Seydou Ouattara',
    email: 'seydou.o@exemple.ci',
    date: '27 octobre 2026 à 12:30',
    text: 'La transparence sur le registre des bénéficiaires sera déterminante pour que l’aide arrive aux vrais éleveurs.',
    likes: 9,
    status: 'approved'
  },
  {
    id: 'com_4',
    articleId: 'act-1',
    articleTitle: 'Orpaillage illégal : dix dragues détruites sur le fleuve Bagoué',
    author: 'Jean-Luc Zadi',
    email: 'jl.zadi@exemple.ci',
    date: '27 octobre 2026 à 14:05',
    text: 'Est-ce qu’un suivi par satellite est prévu pour empêcher la réinstallation des dragues la nuit ?',
    likes: 0,
    status: 'pending'
  },
  {
    id: 'com_5',
    articleId: 'act-4',
    articleTitle: 'Infrastructures routières : mise en service du tronçon Toro-Kinkéné-Kong',
    author: 'Fatoumata Bamba',
    email: 'fatou.b@exemple.ci',
    date: '27 octobre 2026 à 14:48',
    text: 'Très bonne nouvelle pour le transport des produits vivriers entre Kong et Korhogo !',
    likes: 0,
    status: 'pending'
  },
  {
    id: 'com_6',
    articleId: 'soc-1',
    articleTitle: 'Santé mentale : briser les tabous et renforcer la prise en charge en Côte d’Ivoire',
    author: 'Dr. Brice Kouassi',
    email: 'b.kouassi@exemple.ci',
    date: '27 octobre 2026 à 15:20',
    text: 'Article nécessaire et documenté. La formation des médecins généralistes au dépistage précoce est essentielle.',
    likes: 0,
    status: 'pending'
  },
  {
    id: 'com_7',
    articleId: 'act-2',
    articleTitle: 'Éducation : 390 kits scolaires offerts à des élèves d’Abobo',
    author: 'Compte Promo',
    email: 'promo@spam.ci',
    date: '26 octobre 2026 à 18:10',
    text: 'Cliquez sur ce lien pour gagner un smartphone gratuit maintenant !!!',
    likes: 0,
    status: 'rejected'
  }
];

// Les 3 offres officielles : 1 200 FCFA (Hebdo) / 4 000 FCFA (Mensuel) / 10 000 FCFA (Trimestriel)
export const SEED_OFFERS: SubscriptionOffer[] = [
  {
    id: 'hebdo',
    level: 'Niveau 3 • Flexibilité',
    name: 'Abonnement Hebdomadaire',
    priceAmount: 1200,
    priceFormatted: '1 200',
    currency: 'FCFA',
    durationDays: 7,
    period: 'par semaine (7 jours)',
    description: 'Accès illimité aux articles réservés et au kiosque PDF pendant 7 jours.',
    badge: 'Flexibilité',
    popular: false,
    active: true,
    features: [
      'Accès illimité à tous les articles pendant 7 jours',
      'Zéro publicité pour un confort de lecture optimal',
      'Téléchargement quotidien de l’édition PDF',
      'Accès aux archives récentes du journal'
    ]
  },
  {
    id: 'mensuel',
    level: 'Niveau 3 • Standard',
    name: 'Abonnement Mensuel',
    priceAmount: 4000,
    priceFormatted: '4 000',
    currency: 'FCFA',
    durationDays: 30,
    period: 'par mois (30 jours)',
    description: 'La formule préférée de nos lecteurs : accès complet, éditions PDF et synthèses.',
    badge: 'Recommandé',
    popular: true,
    active: true,
    features: [
      'Accès illimité à l’intégralité des articles et enquêtes',
      'Zéro publicité sur l’ensemble de vos appareils',
      'Téléchargement quotidien de l’édition PDF dès 6h',
      'Accès complet aux archives du journal Le Temps',
      'Newsletter privée des abonnés avec synthèses exclusives'
    ]
  },
  {
    id: 'trimestriel',
    level: 'Niveau 3 • Trimestriel',
    name: 'Abonnement Trimestriel',
    priceAmount: 10000,
    priceFormatted: '10 000',
    currency: 'FCFA',
    durationDays: 90,
    period: 'pour 3 mois (90 jours)',
    description: 'Abonnement trimestriel à tarif préférentiel avec archives illimitées et accès prioritaire.',
    badge: 'Trimestriel',
    popular: false,
    active: true,
    features: [
      '3 mois d’accès illimité à tarif trimestriel avantageux',
      'Tous les avantages de la formule mensuelle inclus',
      'Zéro publicité & confort de lecture maximal',
      'Kiosque PDF complet et archives illimitées',
      'Accès prioritaire aux dossiers économiques et enquêtes'
    ]
  }
];

export function normalizeSubscriptionLabel(text: string): string {
  return text
    .replace(/\bAbonnements?\s+commercia(?:l|ux)\b/gi, match =>
      match.toLowerCase().startsWith('abonnements') ? 'Abonnements trimestriels' : 'Abonnement Trimestriel'
    )
    .replace(/Niveau 3\s*•\s*Offre\s+Commerciale/gi, 'Niveau 3 • Trimestriel')
    .replace(/\bOffre\s+Commerciale\b/gi, 'Trimestriel')
    .replace(/\bFormule\s+trimestrielle\s*&\s*commerciale\b/gi, 'Abonnement trimestriel')
    .replace(/\btarif\s+commercial\s+avantageux\b/gi, 'tarif trimestriel avantageux');
}

export function normalizeOfferCopy(offer: SubscriptionOffer): SubscriptionOffer {
  return {
    ...offer,
    level: normalizeSubscriptionLabel(offer.level),
    name:
      offer.id === 'trimestriel' && /commercial|trimestriel/i.test(offer.name)
        ? 'Abonnement Trimestriel'
        : normalizeSubscriptionLabel(offer.name),
    description: normalizeSubscriptionLabel(offer.description),
    badge: offer.badge ? normalizeSubscriptionLabel(offer.badge) : offer.badge,
    features: offer.features.map(normalizeSubscriptionLabel)
  };
}

export const SEED_TRANSACTIONS: Transaction[] = [];

export const SEED_ACTIVITIES: TeamActivity[] = [
  {
    id: 'actv_1',
    actor: 'Mamadou Sanogo',
    action: 'a soumis un article pour relecture',
    target: 'Port d’Abidjan : les nouveaux quais à conteneurs',
    timestamp: 'Il y a 10 min',
    type: 'article'
  },
  {
    id: 'actv_2',
    actor: 'Aminata Touré',
    action: 'a enregistré un brouillon',
    target: 'Numérique à l’école dans le District des Lacs',
    timestamp: 'Il y a 25 min',
    type: 'article'
  }
];
