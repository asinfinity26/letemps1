/**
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
  status: 'published' | 'draft' | 'pending_review' | 'unpublished' | 'archived';
  is_featured: boolean;
  published_at: string;
  views: number;
  content: string;
  sourcePlatform?: 'facebook';
  sourceExternalId?: string;
  sourceUrl?: string;
  gallery_images?: string[];
}

export interface Rubric {
  slug: string;
  name: string;
  section: 'Le Temps 18h' | 'Émission' | 'Week-end' | 'FYI';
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
  uneDuJour: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.07__2__672fd472.jpeg",
  bannerOfficial: "/assets/aistudio/eee_ec1e55e0.png",
  featuredVideoId: "MfhiKVQy0no",
  contactEmail: "redaction@letemps.ci",
  phone: "+225 05 06 33 65 10",
  address: "06 BP 1441 Abidjan 06 — Côte d'Ivoire",
  whatsappChannelUrl: "https://whatsapp.com/channel/0029VaN3dF46RGJ9f6w4Wb1A"
};

export const RUBRICS: Rubric[] = [
  { slug: "actualite", name: "Actualité", section: "Le Temps 18h", color: "#0047FF" },
  { slug: "economie", name: "Économie", section: "Le Temps 18h", color: "#4A5320" },
  { slug: "societe", name: "Société", section: "Le Temps 18h", color: "#0029C0" },
  { slug: "faits-divers", name: "Faits divers", section: "Le Temps 18h", color: "#0A3F29" },
  { slug: "flash-info", name: "Flash info", section: "Le Temps 18h", color: "#E51A1A" },
  { slug: "sport", name: "Sport", section: "Le Temps 18h", color: "#0029C0" },
  { slug: "portraits", name: "Portraits", section: "Le Temps 18h", color: "#4B2354" },
  { slug: "international", name: "International", section: "Le Temps 18h", color: "#800020" },
  { slug: "sante", name: "Santé", section: "Le Temps 18h", color: "#D6336C" },
  { slug: "revue-de-presse", name: "Revue de presse", section: "Le Temps 18h", color: "#277898" },
  { slug: "le-grand-format", name: "Le Grand Moment", section: "Émission", color: "#0047FF", videoFormat: true },
  { slug: "cmon-crush", name: "C'mon Crush", section: "Émission", color: "#E51A1A", videoFormat: true },
  { slug: "tranche-de-vie", name: "Tranches de vie", section: "Émission", color: "#277898", videoFormat: true },
  { slug: "le-temps-de-lemploi", name: "Le Temps de l'Emploi", section: "Émission", color: "#4A5320", videoFormat: true },
  { slug: "le-temps-weekend", name: "Le Temps Week-end", section: "Week-end", color: "#0047FF", videoFormat: true },
  { slug: "enquetes-de-la-semaine", name: "Enquêtes de la Semaine", section: "Week-end", color: "#800020", videoFormat: true },
  { slug: "le-temps-des-archives", name: "Le Temps des Archives", section: "Week-end", color: "#4B2354", videoFormat: true },
  { slug: "fyi", name: "FYI", section: "FYI", color: "#00A896" }
];

export const INITIAL_ARTICLES: Article[] = [
  // ================= ACTUALITÉ =================
  {
    id: "act-fb-3",
    title: "Le Temps, toujours plus proche de vous : découvrez notre nouveau site internet le 17 décembre 2026",
    excerpt: "Du papier à l’écran, l’information reste notre priorité. Le Temps franchit une nouvelle étape et se rapproche encore plus de vous.",
    category: "Actualité",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.03__2__c20d80e1.jpeg",
    is_premium: false,
    status: "published",
    is_featured: true,
    published_at: "2026-12-18T11:30:00",
    views: 5840,
    content: "<p>Du papier à l’écran, l’information reste notre priorité.</p><p><em>Le Temps</em> franchit une nouvelle étape et se rapproche encore plus de vous avec le lancement de son nouveau site internet le 17 décembre 2026.</p>"
  },
  {
    id: "act-dec-2",
    title: "Bingerville : une caravane de solidarité au profit des enfants vulnérables",
    excerpt: "Une caravane de solidarité a été organisée à Bingerville au profit des enfants vulnérables.",
    category: "Actualité",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.08__3__516a8f2c.jpeg",
    is_premium: false,
    status: "published",
    is_featured: true,
    published_at: "2026-12-16T10:00:00",
    views: 4920,
    content: "<p>À Bingerville, une caravane de solidarité s’est mobilisée au profit des enfants vulnérables.</p><p>Retrouvez l’ensemble des détails dans <em>Le Temps 18H</em>.</p>"
  },
  {
    id: "act-dec-3",
    title: "Hommage à Laurent Gbagbo : Mme Nadiany Bamba Gbagbo marraine de l’événement au siège du PPA-CI",
    excerpt: "La Ligue des Femmes du PPA-CI organise une journée d’hommage au Président Laurent Gbagbo, sous le parrainage de Mme Nadiany Bamba Gbagbo au siège du PPA-CI à la Riviera 3.",
    category: "Actualité",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.17_6eeee07e.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-12T10:00:00",
    views: 5310,
    content: "<p>La Ligue des Femmes du PPA-CI a dédié une journée d’hommage au Président Laurent Gbagbo au siège du parti à la Riviera 3, avec Mme Nadiany Bamba Gbagbo comme marraine de l’événement.</p>"
  },
  {
    id: "act-1",
    title: "Orpaillage illégal : dix dragues détruites sur le fleuve Bagoué",
    excerpt: "Une opération conjointe des forces de sécurité et de la brigade fluviale a permis de neutraliser dix installations clandestines qui polluaient gravement les eaux.",
    category: "Actualité",
    author: "Rédaction Le Temps",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.09_7a5e07ea.jpeg",
    youtube_url: "https://www.youtube.com/watch?v=ePYghfDPMIw",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-27T08:30:00",
    views: 6420,
    content: "<p>Les autorités ivoiriennes intensifient la lutte contre l'orpaillage clandestin dans les bassins fluviaux du Nord. Sur le fleuve Bagoué, une vaste intervention coordonnée a abouti à la destruction immédiate de dix dragues artisanales opérant en totale infraction.</p><p>Ce coup de filet s'inscrit dans un plan national de préservation des ressources hydriques et de restauration des écosystèmes menacés par l'utilisation abusive de produits chimiques dans les zones d'extraction.</p>"
  },
  {
    id: "act-2",
    title: "Éducation : 390 kits scolaires offerts à des élèves d'Abobo",
    excerpt: "Une distribution solidaire de fournitures scolaires complètes a redonné le sourire à des centaines d'enfants et soulagé les familles vulnérables d'Abobo.",
    category: "Actualité",
    author: "Aminata Touré",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.10__1__4f5b94c6.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-26T14:00:00",
    views: 3890,
    content: "<p>À l'initiative d'une organisation caritative en partenariat avec la commune d'Abobo, 390 écoliers méritants ont reçu des cartables équipés de manuels, cahiers et matériel géométrique.</p><p>Les responsables éducatifs ont salué ce geste concret favorisant l'égalité des chances et la poursuite des études primaires dans d'excellentes conditions d'apprentissage.</p>"
  },
  {
    id: "act-3",
    title: "Agriculture vivrière : nouvel élan pour la souveraineté alimentaire nationale",
    excerpt: "Des investissements ciblés dans les cultures maraîchères et le manioc visent à sécuriser les approvisionnements des grands marchés ivoiriens.",
    category: "Actualité",
    author: "Konan Yao",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.14_32eb42ea.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-25T11:20:00",
    views: 4120,
    content: "<p>Le secteur vivrier ivoirien bénéficie d'une nouvelle dynamique de financement destinée à moderniser le stockage, la chaîne du froid et la distribution vers Abidjan et Bouaké.</p><p>Les coopératives de productrices jouent un rôle pivot dans ce programme stratégique pour contenir les prix des denrées de base.</p>"
  },
  {
    id: "act-4",
    title: "Infrastructures routières : mise en service du tronçon Toro-Kinkéné-Kong",
    excerpt: "Le désenclavement des localités frontalières s'accélère avec l'ouverture d'un nouvel axe bitumé facilitant les échanges agricoles et le transport des passagers.",
    category: "Actualité",
    author: "Bakary Cissé",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.13_05393360.jpeg",
    is_premium: true,
    status: "published",
    is_featured: false,
    published_at: "2026-10-24T16:15:00",
    views: 2950,
    content: "<p>Le tronçon routier Toro-Kinkéné-Kong constitue un jalon décisif pour la connectivité interrégionale. Les usagers témoignent d'un gain de temps substantiel et d'un confort de circulation inédit.</p>"
  },
  {
    id: "act-5",
    title: "Politique nationale : débat sur le renforcement du cadre électoral",
    excerpt: "Les différentes formations politiques poursuivent leurs échanges institutionnels autour des mécanismes de transparence et du recensement biométrique.",
    category: "Actualité",
    author: "Jean-Marc Bamba",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.31.17_80c86cfa.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-23T10:00:00",
    views: 3410,
    content: "<p>Les acteurs de la vie démocratique ivoirienne multiplient les propositions relatives au fichier électoral et à la composition des commissions locales de supervision.</p>"
  },
  {
    id: "act-6",
    title: "Préservation environnementale : surveillance accrue des cours d'eau du Nord",
    excerpt: "Des patrouilles régulières protègent les affluents de la Bagoué contre les rejets toxiques et l'érosion des berges.",
    category: "Actualité",
    author: "Rédaction Le Temps",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.09_7a5e07ea.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-22T09:45:00",
    views: 2190,
    content: "<p>Les agents des Eaux et Forêts ont renforcé leur dispositif de veille environnementale afin de préserver la biodiversité aquatique et garantir l'accès à une eau saine pour les populations riveraines.</p>"
  },

  // ================= ÉCONOMIE =================
  {
    id: "eco-1",
    title: "Élevage : 700 millions de FCFA annoncés pour indemniser des éleveurs sinistrés",
    excerpt: "Une enveloppe budgétaire spéciale débloquée par l'État pour soutenir les exploitations pastorales frappées par les aléas climatiques et relancer le cheptel.",
    category: "Économie",
    author: "Mamadou Sanogo",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.09__1__f23abd1e.jpeg",
    is_premium: true,
    status: "published",
    is_featured: false,
    published_at: "2026-10-27T07:15:00",
    views: 5230,
    content: "<p>Le ministère des Ressources animales et halieutiques a officialisé ce matin le déblocage de 700 millions de francs CFA au bénéfice des coopératives d'éleveurs affectées par les récentes sécheresses dans le septentrion ivoirien.</p><p>Ce plan d'urgence comprend des indemnisations directes, l'accès à des aliments pour bétail subventionnés et un accompagnement vétérinaire renforcé.</p>"
  },
  {
    id: "eco-2",
    title: "Filière cacao : nouvelles lignes de financement pour les coopératives certifiées",
    excerpt: "Des banques partenaires et le Conseil Café-Cacao unissent leurs forces pour faciliter l'octroi de crédits de campagne aux producteurs engagés dans la durabilité.",
    category: "Économie",
    author: "Kouamé N'Guessan",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.31.139_abdac5e0.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-25T11:31:00",
    views: 4890,
    content: "<p>Une nouvelle convention de refinancement a été signée pour garantir aux coopératives cacaoyères des liquidités suffisantes à l'ouverture de la traite principale, sécurisant ainsi la rémunération des planteurs.</p>"
  },
  {
    id: "eco-3",
    title: "Énergie solaire : la centrale géante de 50 MWc de Katiola opérationnelle",
    excerpt: "Le réseau électrique national accueille une production verte majeure qui renforce l'autonomie énergétique du pays et accélère la transition écologique.",
    category: "Économie",
    author: "Serge Kouassi",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.10_85724794.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-25T11:20:00",
    views: 3980,
    content: "<p>D'une capacité installée de 50 mégawatts-crête, la centrale photovoltaïque de Katiola alimentera l'équivalent de 70 000 foyers tout en évitant des milliers de tonnes d'émissions de carbone chaque année.</p>"
  },
  {
    id: "eco-4",
    title: "Mobilité urbaine : investissements majeurs dans les transports en commun à Abidjan",
    excerpt: "Le déploiement d'autobus modernes et de corridors prioritaires restructure la circulation quotidienne entre le Plateau, Yopougon et Cocody.",
    category: "Économie",
    author: "Aminata Touré",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.31.20_b455f0ba.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-24T09:10:00",
    views: 3120,
    content: "<p>La modernisation du parc de la SOTRA apporte une réponse concrète aux encombrements de la métropole lagunaire, avec un accent fort sur l'électrification et l'intermodalité.</p>"
  },
  {
    id: "eco-5",
    title: "Modernisation pastorale : développement des fermes modèles de bovins en Côte d'Ivoire",
    excerpt: "L'amélioration génétique et la structuration des marchés à bétail renforcent la production nationale de lait et de viande.",
    category: "Économie",
    author: "Mamadou Sanogo",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.09__1__f23abd1e.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-23T14:30:00",
    views: 2750,
    content: "<p>Les experts agronomes ivoiriens promeuvent des méthodes d'élevage semi-intensif adaptées aux exigences écologiques et économiques des zones de savane.</p>"
  },
  {
    id: "eco-6",
    title: "Agro-industrie du cacao : accélération des unités de broyage à San Pedro",
    excerpt: "L'objectif d'atteindre 50 % de fèves transformées sur le sol national mobilise d'importants investissements industriels.",
    category: "Économie",
    author: "Kouamé N'Guessan",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.31.139_abdac5e0.jpeg",
    is_premium: true,
    status: "published",
    is_featured: false,
    published_at: "2026-10-21T18:00:00",
    views: 3310,
    content: "<p>Le port de San Pedro conforte sa position de hub stratégique avec l'implantation de nouvelles usines de beurre et de pâte de cacao de rang mondial.</p>"
  },

  // ================= SOCIÉTÉ =================
  {
    id: "soc-1",
    title: "Santé mentale : briser les tabous et renforcer la prise en charge en Côte d'Ivoire",
    excerpt: "Des professionnels de santé, associations et familles se mobilisent pour sensibiliser le grand public et démystifier les troubles psychologiques.",
    category: "Société",
    author: "Dr. Aïssata Koné",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.10_8a261ab6.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-27T09:00:00",
    views: 4720,
    content: "<p>Trop longtemps reléguée au second plan, la santé mentale fait l'objet d'une vaste campagne nationale de sensibilisation à Abidjan et dans les capitales régionales.</p><p>Les praticiens insistent sur l'écoute précoce, la formation du personnel de santé communautaire et l'élimination des préjugés qui entravent la consultation médicale.</p>"
  },
  {
    id: "soc-2",
    title: "Yopougon Gesco : point de situation sur le relogement et l'accompagnement des familles",
    excerpt: "Les opérations de viabilisation des nouveaux sites d'accueil et les allocations d'aide au logement soulagent les résidents impactés.",
    category: "Société",
    author: "Konan Yao",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.31.18_bb07d185.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-25T11:31:00",
    views: 5120,
    content: "<p>Sur le terrain à Gesco, les équipes municipales et sociales supervisent la mise à disposition des terrains réaménagés et le suivi scolarité des enfants réinstallés.</p>"
  },
  {
    id: "soc-3",
    title: "État civil et modernisation : l'ONECI déploie la plateforme CNI numérique pour tous",
    excerpt: "Une avancée technologique majeure permettant d'obtenir ou renouveler sa pièce d'identité en quelques clics via smartphone.",
    category: "Société",
    author: "Rédaction Le Temps",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.09__2__c038ab66.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-26T12:00:00",
    views: 6180,
    content: "<p>La nouvelle application MyONECI simplifie les démarches administratives pour des millions d'Ivoiriens, réduisant considérablement les délais d'attente en agence.</p>"
  },
  {
    id: "soc-4",
    title: "Solidarité éducative : une rentrée inclusive pour les élèves méritants d'Abobo",
    excerpt: "Grâce aux dons de fournitures, les enfants des quartiers populaires abordent l'année scolaire avec enthousiasme et confiance.",
    category: "Société",
    author: "Aminata Touré",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.10__1__4f5b94c6.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-24T15:20:00",
    views: 2840,
    content: "<p>L'engagement des enseignants et des comités de quartier permet de créer un environnement bienveillant pour chaque écolier soutenu par l'opération kits scolaires.</p>"
  },
  {
    id: "soc-5",
    title: "Écoute et bien-être : les centres d'accompagnement psychologique de proximité à Abidjan",
    excerpt: "Des cellules d'écoute gratuites ouvrent dans les communes pour offrir un soutien bienveillant aux étudiants et jeunes actifs.",
    category: "Société",
    author: "Dr. Aïssata Koné",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.10_8a261ab6.jpeg",
    is_premium: true,
    status: "published",
    is_featured: false,
    published_at: "2026-10-23T11:45:00",
    views: 2610,
    content: "<p>Face aux pressions du quotidien et du monde du travail, ces nouveaux espaces d'écoute permettent de prévenir le burn-out et la détresse psychologique précoce.</p>"
  },
  {
    id: "soc-6",
    title: "Urbanisme inclusif : aménagement durable et amélioration du cadre de vie",
    excerpt: "La réhabilitation concertée des espaces publics renforce la cohésion sociale et la sécurité dans les faubourgs abidjanais.",
    category: "Société",
    author: "Konan Yao",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.31.18_bb07d185.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-22T17:00:00",
    views: 2340,
    content: "<p>Des trottoirs éclairés, des aires de jeux et des zones d'assainissement modernes transforment progressivement les quartiers périphériques.</p>"
  },

  // ================= FAITS DIVERS =================
  {
    id: "fd-dec-1",
    title: "Adjamé : il vole 7,26 millions FCFA et perd tout aux paris sportifs en quelques heures",
    excerpt: "À Adjamé, un individu interpellé après avoir dérobé 7,26 millions FCFA qu’il a intégralement perdus aux paris sportifs en quelques heures.",
    category: "Faits divers",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.06__3__7762794e.jpeg",
    is_premium: false,
    status: "published",
    is_featured: true,
    published_at: "2026-12-18T11:10:00",
    views: 7890,
    content: "<p>Faits divers à Adjamé : un individu a dérobé la somme de 7,26 millions FCFA avant de tout perdre aux paris sportifs en l’espace de quelques heures.</p>"
  },
  {
    id: "fd-fb-4",
    title: "Cocody : le restaurant de Yvidero ravagé par un incendie",
    excerpt: "Le restaurant La Terracota, propriété de l’animatrice ivoirienne Yvidero, a été ravagé par un incendie à Cocody.",
    category: "Faits divers",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.03__3__7122bf88.jpeg",
    is_premium: false,
    status: "published",
    is_featured: true,
    published_at: "2026-12-17T15:00:00",
    views: 7450,
    content: "<p>Le restaurant La Terracota, propriété de l’animatrice ivoirienne Yvidero, a été ravagé par un incendie le dimanche 13 décembre 2026 à Cocody, alors que l’établissement accueillait des clients à l’occasion de son traditionnel brunch dominical.</p><p>Des clients, des riverains et des passants se sont mobilisés spontanément avant l’arrivée des sapeurs-pompiers pour contenir les flammes. Aucune perte en vie humaine ni aucun blessé n’est à déplorer, mais les dégâts matériels sont importants.</p>"
  },
  {
    id: "fd-dec-3",
    title: "Un policier poursuivi pour détournement de plus d’un milliard de francs",
    excerpt: "Un policier est poursuivi pour détournement de plus d’un milliard de francs CFA.",
    category: "Faits divers",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.12__1__196a3523.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-16T14:00:00",
    views: 6810,
    content: "<p>Un policier fait l’objet de poursuites pour le détournement présumé de plus d’un milliard de francs CFA. Retrouvez l’enquête complète dans <em>Le Temps Week-end N° 24</em>.</p>"
  },
  {
    id: "fd-dec-4",
    title: "Angré : un livreur écrasé par un camion après un contrôle de police à Abidjan",
    excerpt: "Drame routier à Angré où un livreur a été écrasé par un camion à la suite d’un contrôle de police à Abidjan.",
    category: "Faits divers",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.17__3__dc739e39.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-15T12:00:00",
    views: 6120,
    content: "<p>Un accident mortel est survenu à Angré, à Abidjan : un livreur a été écrasé par un camion à la suite d’un contrôle de police.</p>"
  },
  {
    id: "fd-dec-5",
    title: "Abobo : un Ivoirien interpellé avec l’appui du FBI",
    excerpt: "À Abobo, un ressortissant ivoirien a été interpellé dans le cadre d’une opération menée avec l’appui du FBI.",
    category: "Faits divers",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.18__1__11d089f7.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-14T11:00:00",
    views: 5790,
    content: "<p>Un Ivoirien a été interpellé dans la commune d’Abobo au terme d’une coopération policière menée avec l’appui du FBI.</p>"
  },
  {
    id: "fd-dec-6",
    title: "Abidjan : plus de 300 accidents en trois jours",
    excerpt: "Alerte sécurité routière à Abidjan avec un bilan préoccupant de plus de 300 accidents recensés en trois jours.",
    category: "Faits divers",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.18__3__3078d4b4.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-13T11:00:00",
    views: 5340,
    content: "<p>Plus de 300 accidents de la circulation ont été enregistrés en trois jours dans le district d’Abidjan, appelant à une vigilance accrue sur les axes routiers.</p>"
  },
  {
    id: "fd-dec-7",
    title: "Tanda : un homme retrouvé mort après un incendie dans son studio",
    excerpt: "À Tanda, un homme a été retrouvé sans vie après un incendie survenu dans son studio.",
    category: "Faits divers",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.20__1__63c50dab.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-11T10:00:00",
    views: 4680,
    content: "<p>Un drame s’est produit à Tanda où un homme a été retrouvé mort à la suite d’un incendie qui s’est déclaré dans son studio.</p>"
  },
  {
    id: "fd-dec-8",
    title: "Yopougon : un gbaka fait deux morts, le conducteur interpellé",
    excerpt: "Un grave accident impliquant un minicar de transport « gbaka » a fait deux morts à Yopougon ; le conducteur a été interpellé.",
    category: "Faits divers",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.21__1__ff393309.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-10T10:00:00",
    views: 5110,
    content: "<p>Un accident impliquant un gbaka à Yopougon a coûté la vie à deux personnes. Le conducteur du véhicule a été interpellé par les forces de l’ordre.</p>"
  },
  {
    id: "fd-1",
    title: "Lutte contre l'orpaillage clandestin : opération spéciale de démantèlement dans le Nord",
    excerpt: "Les unités spécialisées ont appréhendé plusieurs exploitants clandestins et confisqué du matériel lourd utilisé illégalement.",
    category: "Faits divers",
    author: "Koffi Brou",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.11_ec9fcce6.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-27T10:15:00",
    views: 4590,
    content: "<p>Une mission nocturne a permis de surprendre un réseau d'orpaillage clandestin dissimulé dans une zone forestière protégée. Tout le matériel a été saisi et remis au parquet compétent.</p>"
  },
  {
    id: "fd-2",
    title: "Fleuve Bagoué : dix dragues illégales détruites par les forces de l'ordre",
    excerpt: "L'intervention a mis un terme à des semaines de pollution des eaux fluviales qui inquiétaient fortement les pêcheurs et riverains.",
    category: "Faits divers",
    author: "Rédaction Le Temps",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.09_7a5e07ea.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-26T16:00:00",
    views: 3990,
    content: "<p>Les agents engagés sur l'eau ont fait preuve d'une grande rigueur opérationnelle pour démanteler les installations flottantes sans incident.</p>"
  },
  {
    id: "fd-3",
    title: "Trafic de matériel minier illégal : saisie d'engins de pompage le long du fleuve",
    excerpt: "Des motopompes haute pression et des kilomètres de tuyaux d'aspiration ont été saisis lors d'une inspection inopinée.",
    category: "Faits divers",
    author: "Koffi Brou",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.11_ec9fcce6.jpeg",
    is_premium: true,
    status: "published",
    is_featured: false,
    published_at: "2026-10-25T14:40:00",
    views: 3200,
    content: "<p>Les enquêteurs remontent la filière d'approvisionnement des pièces mécaniques destinées à ces sites non répertoriés.</p>"
  },
  {
    id: "fd-4",
    title: "Sécurité routière : contrôles stricts de surcharge sur l'axe Toro-Kong",
    excerpt: "La gendarmerie nationale multiplie les postes de contrôle pour préserver la qualité de la nouvelle chaussée et éviter les accidents graves.",
    category: "Faits divers",
    author: "Bakary Cissé",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.13_05393360.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-24T18:25:00",
    views: 2780,
    content: "<p>Plusieurs camions en surcharge ont été verbalisés et immobilisés pour assurer le strict respect des normes de charge à l'essieu.</p>"
  },
  {
    id: "fd-5",
    title: "Protection environnementale : dénonciation citoyenne menant à l'arrêt d'un chantier sauvage",
    excerpt: "L'alerte donnée par les villageois voisins a permis aux autorités de réagir promptement pour préserver une zone humide sensible.",
    category: "Faits divers",
    author: "Rédaction Le Temps",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.09_7a5e07ea.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-23T16:10:00",
    views: 2430,
    content: "<p>La collaboration entre les comités villageois de surveillance et les services préfectoraux porte ses fruits sur l'ensemble du corridor fluvial.</p>"
  },
  {
    id: "fd-6",
    title: "Surveillance renforcée : patrouilles mixtes le long des rivières aurifères",
    excerpt: "Les brigades mixtes sillonnent les pistes isolées pour dissuader toute réimplantation de campements de fortune.",
    category: "Faits divers",
    author: "Koffi Brou",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.11_ec9fcce6.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-22T19:30:00",
    views: 2110,
    content: "<p>La vigilance demeure totale pour garantir la sécurité et la tranquillité publique dans les hameaux riverains.</p>"
  },

  // ================= FLASH INFO =================
  {
    id: "fl-dec-1",
    title: "Xénophobie et préférence nationale : le gouvernement mis en garde",
    excerpt: "Xénophobie et préférence nationale : le gouvernement mis en garde. On vous explique dans Le Temps 18H.",
    category: "Flash info",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.06__1__478e39e9.jpeg",
    is_premium: false,
    status: "published",
    is_featured: true,
    published_at: "2026-12-18T11:20:00",
    views: 8420,
    content: "<p><strong>Flash infos — Le Temps 18H :</strong> Xénophobie et préférence nationale : le gouvernement mis en garde.</p><p>Retrouvez l’analyse et les explications complètes dans l’édition <em>Le Temps 18H</em>.</p>"
  },
  {
    id: "fl-dec-2",
    title: "Du plomb dans des produits de consommation : enfants et femmes enceintes exposés",
    excerpt: "Présence de plomb dans des produits de consommation : les enfants et les femmes enceintes exposés. On vous explique dans Le Temps 18H.",
    category: "Flash info",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.06_c474e748.jpeg",
    is_premium: false,
    status: "published",
    is_featured: true,
    published_at: "2026-12-18T10:45:00",
    views: 7680,
    content: "<p><strong>Flash infos — Le Temps 18H :</strong> Du plomb détecté dans des produits de consommation, exposant particulièrement les enfants et les femmes enceintes.</p><p>Retrouvez le dossier explicatif complet dans <em>Le Temps 18H</em>.</p>"
  },
  {
    id: "fl-fb-1",
    title: "Hommage : les mots de Marie Odette Lorougnon pour Gbagbo",
    excerpt: "À lire dans Le Temps 18H : l’hommage de Marie Odette Lorougnon pour Gbagbo, le cri de détresse des victimes de Koumassi-Campement, la stratégie du CSP au PPA-CI et l’intérêt de l’AC Milan pour Amad Diallo.",
    category: "Flash info",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.03_26873bfc.jpeg",
    is_premium: false,
    status: "published",
    is_featured: true,
    published_at: "2026-12-17T18:00:00",
    views: 7940,
    content: "<p><strong>À lire dans Le Temps 18H :</strong> Hommage, les mots de Marie Odette Lorougnon pour Gbagbo.</p><h3>Également à la Une :</h3><ul><li><strong>Alerte / 7 mois après le déguerpissement :</strong> Le cri de détresse des victimes de Koumassi-Campement</li><li>« Nous sommes livrés à nous-mêmes »</li><li>« Nos familles sont dispersées »</li><li><strong>Fonctionnement du PPA-CI :</strong> Le CSP affine sa stratégie</li><li><strong>Football :</strong> L’AC Milan veut Amad Diallo</li></ul><p><strong>À acheter à 200 FCFA</strong> par Wave ou Orange Money : <strong>0778406536</strong>.</p>"
  },
  {
    id: "fl-fb-2",
    title: "Côte d’Ivoire : le gouvernement annonce la dissolution du Centre de promotion des investissements (CEPICI)",
    excerpt: "Réuni en Conseil des ministres, le gouvernement ivoirien a annoncé la dissolution du Centre de promotion des investissements en Côte d’Ivoire (CEPICI) dans sa forme actuelle.",
    category: "Flash info",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.03__1__b2eaa916.jpeg",
    is_premium: false,
    status: "published",
    is_featured: true,
    published_at: "2026-12-16T18:00:00",
    views: 7590,
    content: "<p>Réuni en Conseil des ministres, le gouvernement ivoirien a adopté un décret portant dissolution du Centre de promotion des investissements en Côte d’Ivoire (CEPICI) dans sa forme actuelle.</p><p>La nouvelle entité conservera la dénomination CEPICI, ainsi que les missions, les activités et le patrimoine de l’établissement dissous, tout en évoluant vers un établissement public de type particulier doté d’une autonomie de gestion renforcée.</p>"
  },
  {
    id: "fl-dec-5",
    title: "Taekwondo : Jean-Marc Yacé réélu pour 4 ans",
    excerpt: "Taekwondo : Jean-Marc Yacé a été réélu pour un nouveau mandat de 4 ans.",
    category: "Flash info",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.08_75d2ae5a.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-15T18:00:00",
    views: 5420,
    content: "<p><strong>Flash info :</strong> Jean-Marc Yacé a été réélu pour un nouveau mandat de 4 ans à la tête du taekwondo ivoirien.</p>"
  },
  {
    id: "fl-dec-6",
    title: "Transit maritime en Côte d’Ivoire : rien ne va plus dans le secteur portuaire",
    excerpt: "Transit maritime en Côte d’Ivoire : rien ne va plus dans le secteur portuaire. On vous explique dans Le Temps 18H.",
    category: "Flash info",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.19__2__56def036.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-14T18:00:00",
    views: 5890,
    content: "<p><strong>Flash infos — Le Temps 18H :</strong> Tensions et difficultés majeures dans le transit maritime et le secteur portuaire en Côte d’Ivoire.</p><p>Retrouvez l’intégralité du dossier dans <em>Le Temps 18H</em>.</p>"
  },
  {
    id: "fl-dec-7",
    title: "À 3 ans de la présidentielle en CI : comment Ouattara veut positionner son petit frère",
    excerpt: "À 3 ans de la présidentielle en Côte d’Ivoire : comment Ouattara veut positionner son petit frère. On vous explique dans Le Temps 18H.",
    category: "Flash info",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.19_dc28701c.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-13T18:00:00",
    views: 6910,
    content: "<p><strong>Flash infos — Le Temps 18H :</strong> À trois ans de l’élection présidentielle en Côte d’Ivoire, décryptage des équilibres politiques et du positionnement au sommet de l’État.</p>"
  },
  {
    id: "fl-dec-8",
    title: "Chantage sexuel en CI et au Nigeria : comment le FBI traque les criminels",
    excerpt: "Chantage sexuel en Côte d’Ivoire et au Nigeria : comment le FBI traque les criminels. On vous explique dans Le Temps 18H.",
    category: "Flash info",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.20__2__13b8cbf9.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-11T18:00:00",
    views: 6150,
    content: "<p><strong>Flash infos — Le Temps 18H :</strong> Enquête sur les réseaux de chantage sexuel en ligne opérant en Côte d’Ivoire et au Nigeria et les méthodes de traque déployées par le FBI.</p>"
  },
  {
    id: "fl-1",
    title: "État civil : l'ONECI présente une plateforme numérique accessible depuis smartphone",
    excerpt: "L'application MyONECI permet désormais de suivre et gérer sa demande de CNI digitale sans se déplacer en agence.",
    category: "Flash info",
    author: "Rédaction Le Temps",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.09__2__c038ab66.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-27T11:00:00",
    views: 7100,
    content: "<p>L'Office National de l'État Civil et de l'Identification a dévoilé ce matin sa nouvelle application mobile grand public. Objectif : dématérialiser les demandes et fluidifier la délivrance des pièces officielles.</p>"
  },
  {
    id: "fl-2",
    title: "Dialogue politique : l'opposition formule des propositions sur l'organe électoral",
    excerpt: "Une déclaration commune propose des ajustements pour conforter l'indépendance et l'inclusivité du dispositif électoral.",
    category: "Flash info",
    author: "Jean-Marc Bamba",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.31.17_80c86cfa.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-25T11:31:00",
    views: 4650,
    content: "<p>Les signataires appellent à une concertation approfondie pour consolider le consensus républicain avant les prochaines échéances démocratiques.</p>"
  },
  {
    id: "fl-3",
    title: "Transports abidjanais : la SOTRA renforce ses lignes régulières avec des bus modernes",
    excerpt: "De nouvelles rames confortables sont affectées aux lignes à fort trafic pour réduire le temps d'attente aux arrêts.",
    category: "Flash info",
    author: "Aminata Touré",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.31.20_b455f0ba.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-25T11:30:00",
    views: 3820,
    content: "<p>Les usagers saluent l'arrivée de véhicules climatisés et connectés reliant Treichville, Cocody et Yopougon.</p>"
  },
  {
    id: "fl-4",
    title: "Yopougon Gesco : versement des premières indemnités d'aide au recasement",
    excerpt: "Le guichet unique installé sur place traite rapidement les dossiers des ménages éligibles avec un suivi personnalisé.",
    category: "Flash info",
    author: "Konan Yao",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.31.18_bb07d185.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-25T11:31:00",
    views: 3420,
    content: "<p>Les comités de suivi veillent à ce que chaque famille reçoive son appui financier pour assurer son emménagement sans rupture scolaire.</p>"
  },
  {
    id: "fl-5",
    title: "Inauguration : le bitumage de l'axe Toro-Kinkéné-Kong officiellement ouvert",
    excerpt: "Les liaisons commerciales entre le bassin cotonnier et les marchés du Sud gagnent en rapidité et en sécurité.",
    category: "Flash info",
    author: "Bakary Cissé",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.13_05393360.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-25T11:20:00",
    views: 2980,
    content: "<p>Les transporteurs routiers expriment leur soulagement après la finalisation des travaux de cet axe vital pour le nord-est du pays.</p>"
  },
  {
    id: "fl-6",
    title: "Digitalisation administrative : plus de 100 000 téléchargements pour MyONECI en 48 heures",
    excerpt: "L'engouement des citoyens confirme l'attente forte pour des services publics accessibles en ligne.",
    category: "Flash info",
    author: "Rédaction Le Temps",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.09__2__c038ab66.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-24T18:00:00",
    views: 4500,
    content: "<p>L'ONECI annonce le renforcement de ses serveurs pour absorber l'afflux d'utilisateurs et garantir un fonctionnement optimal 24h/24.</p>"
  },

  // ================= SPORT =================
  {
    id: "sp-1",
    title: "Ballon d'or masculin : le palmarès et les favoris de l'année sous les projecteurs",
    excerpt: "Analyse technique des performances individuelles et collectives qui ont marqué la saison du football mondial.",
    category: "Sport",
    author: "Didier Zokora",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.11_3cfe6931.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-27T12:00:00",
    views: 8200,
    content: "<p>La prestigieuse distinction individuelle suscite un engouement planétaire. Notre rédaction décortique les statistiques des meilleurs buteurs et créateurs de jeu en lice pour le sacre ultime.</p>"
  },
  {
    id: "sp-2",
    title: "Lionel Messi : le génie argentin évoque sereinement sa retraite internationale",
    excerpt: "L'octuple Ballon d'or s'est confié sur son parcours extraordinaire et la transmission du témoin à la jeune génération de l'Albiceleste.",
    category: "Sport",
    author: "Éric Bailly",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.35.09__1__828452eb.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-27T10:35:00",
    views: 7450,
    content: "<p>Dans un entretien exclusif, Lionel Messi revient avec émotion sur ses plus grands triomphes et livre ses réflexions sur son avenir dans le monde du ballon rond.</p>"
  },
  {
    id: "sp-3",
    title: "Ligue 1 Lonaci : une journée record avec plus de 20 buts marqués sur les pelouses",
    excerpt: "Un festival offensif inédit lors de la dernière journée du championnat ivoirien, pour le plus grand plaisir des supporters.",
    category: "Sport",
    author: "Didier Zokora",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.35.09__2__36b0cbf6.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-27T10:35:00",
    views: 5310,
    content: "<p>De Yamoussoukro à San Pedro, les attaquants ont brillé par leur efficacité chirurgicale. Les entraîneurs saluent l'audace tactique et le spectacle proposé aux amoureux du football ivoirien.</p>"
  },
  {
    id: "sp-4",
    title: "Coupes africaines : quatre clubs ivoiriens engagés pour la gloire continentale",
    excerpt: "L'ASEC Mimosas, le Stade d'Abidjan et leurs homologues affûtent leurs armes pour briller en Ligue des Champions et en Coupe de la Confédération CAF.",
    category: "Sport",
    author: "Koffi Brou",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.35.09_2afba8df.jpeg",
    is_premium: true,
    status: "published",
    is_featured: false,
    published_at: "2026-10-27T10:35:00",
    views: 4920,
    content: "<p>Le contingent ivoirien affiche de solides ambitions pour hisser haut les couleurs nationales face aux géants d'Afrique du Nord et d'Afrique australe.</p>"
  },
  {
    id: "sp-5",
    title: "Hommage à Laurent Pokou : la mémoire de l'homme d'Asmara toujours vivante",
    excerpt: "Retour sur la trajectoire légendaire d'un attaquant hors normes qui a marqué les coupes d'Afrique des nations et le football ivoirien.",
    category: "Sport",
    author: "Didier Zokora",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.10__2__6b637d03.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-25T16:00:00",
    views: 3950,
    content: "<p>Laurent Pokou demeure une source d'inspiration intarissable pour les jeunes footballeurs des centres de formation d'Abidjan et de l'intérieur.</p>"
  },
  {
    id: "sp-6",
    title: "Élite ivoirienne : la course au titre s'intensifie au sommet du classement",
    excerpt: "Les prétendants au sacre de champion de Côte d'Ivoire se tiennent dans un mouchoir de poche à l'approche de la trêve.",
    category: "Sport",
    author: "Éric Bailly",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.35.09__2__36b0cbf6.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-24T20:15:00",
    views: 3100,
    content: "<p>L'intensité physique et la qualité tactique des rencontres démontrent la montée en puissance continue du championnat professionnel local.</p>"
  },

  // ================= PORTRAITS =================
  {
    id: "por-dec-1",
    title: "Charlette N’Guessan : l’Ivoirienne qui met l’intelligence artificielle au service de l’Afrique",
    excerpt: "Portrait de Charlette N’Guessan, l’ingénieure ivoirienne qui met l’intelligence artificielle au service de l’Afrique.",
    category: "Portraits",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.06__2__228ebbd1.jpeg",
    is_premium: false,
    status: "published",
    is_featured: true,
    published_at: "2026-12-18T11:00:00",
    views: 7140,
    content: "<p>Portrait consacré à Charlette N’Guessan, pionnière ivoirienne reconnue pour ses travaux mettant l’intelligence artificielle au service du continent africain.</p>"
  },
  {
    id: "por-dec-2",
    title: "Fally Ipupa, l’aigle de la musique africaine",
    excerpt: "Portrait de Fally Ipupa, figure majeure de la scène musicale africaine et internationale.",
    category: "Portraits",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.08__1__9597fd63.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-16T16:00:00",
    views: 6820,
    content: "<p>Portrait de Fally Ipupa, surnommé « l’aigle de la musique africaine », dont le parcours rayonne bien au-delà des frontières du continent.</p>"
  },
  {
    id: "por-dec-3",
    title: "Dobet Gnahoré : la voix ivoirienne qui fait rayonner l’Afrique à l’international",
    excerpt: "Portrait de Dobet Gnahoré, la voix ivoirienne qui porte la musique et la culture africaines sur les scènes internationales.",
    category: "Portraits",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.17__2__e2ab8aba.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-14T16:00:00",
    views: 5490,
    content: "<p>Portrait de Dobet Gnahoré, artiste ivoirienne engagée et récompensée à l’international, qui fait rayonner les sonorités africaines à travers le monde.</p>"
  },
  {
    id: "por-dec-4",
    title: "Marie-Josée Ta Lou-Smith, la sprinteuse ivoirienne qui défie les limites",
    excerpt: "Portrait de Marie-Josée Ta Lou-Smith, la sprinteuse ivoirienne devenue une référence de l’athlétisme mondial.",
    category: "Portraits",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.19__3__9c3970e7.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-12T16:00:00",
    views: 5930,
    content: "<p>Portrait de Marie-Josée Ta Lou-Smith, la sprinteuse ivoirienne qui défie les limites sur les pistes internationales et porte haut les couleurs de la Côte d’Ivoire.</p>"
  },
  {
    id: "por-dec-5",
    title: "Gabriel Tiacoh, le premier héros olympique de la Côte d’Ivoire",
    excerpt: "Portrait de Gabriel Tiacoh, premier médaillé olympique de l’histoire de la Côte d’Ivoire.",
    category: "Portraits",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.21__3__00ea820f.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-10T16:00:00",
    views: 5210,
    content: "<p>Retour sur la trajectoire inoubliable de Gabriel Tiacoh, premier héros olympique de la Côte d’Ivoire, qui a marqué l’histoire du sport national.</p>"
  },
  {
    id: "por-1",
    title: "Laurent Pokou, le talent qui a marqué l'histoire du football ivoirien",
    excerpt: "Génie du ballon rond, buteur d'exception et icône populaire : portrait d'une légende éternelle qui continue d'inspirer les générations.",
    category: "Portraits",
    author: "Rédaction Le Temps",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.10__2__6b637d03.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-27T08:00:00",
    views: 6300,
    content: "<p>Laurent Pokou n'était pas seulement un attaquant foudroyant ; il incarnait la fierté sportive de tout un peuple. Surnommé « l'homme d'Asmara » après son record historique de 14 buts en phase finale de Coupe d'Afrique, il a ouvert la voie aux générations Drogba et Yaya Touré.</p><p>Son passage remarqué en France, notamment au Stade Rennais, a gravé son nom dans l'histoire universelle du football.</p>"
  },
  {
    id: "por-2",
    title: "Kofi Annan : l'homme de paix et le diplomate universel",
    excerpt: "Secrétaire général de l'ONU et prix Nobel de la paix, le diplomate ghanéen a incarné l'élévation morale et le dialogue infatigable entre les nations.",
    category: "Portraits",
    author: "Jean-Marc Bamba",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.11__1__ba20f585.jpeg",
    is_premium: true,
    status: "published",
    is_featured: false,
    published_at: "2026-10-27T10:24:00",
    views: 5120,
    content: "<p>Kofi Annan a profondément marqué les relations internationales à l'aube du XXIe siècle. Promoteur des Objectifs du millénaire et du concept de responsabilité de protéger, il a toujours mis l'humain au cœur de l'action diplomatique.</p>"
  },
  {
    id: "por-3",
    title: "Jeanne Gervais : la pionnière du gouvernement ivoirien",
    excerpt: "Première femme à siéger au Conseil des ministres en Côte d'Ivoire, elle a consacré sa vie à l'émancipation des femmes et à la justice sociale.",
    category: "Portraits",
    author: "Aminata Touré",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.31.16_794a88c4.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-25T11:31:00",
    views: 4780,
    content: "<p>Nommée ministre de la Condition féminine en 1976 sous Félix Houphouët-Boigny, Jeanne Gervais a ouvert les portes du pouvoir politique aux femmes de notre pays avec détermination et élégance.</p>"
  },
  {
    id: "por-4",
    title: "Desmond Tutu : l'archevêque qui a vaincu l'apartheid par le courage moral",
    excerpt: "Voix infatigable de la vérité et de la réconciliation, Desmond Tutu a guidé l'Afrique du Sud vers la démocratie et la nation arc-en-ciel.",
    category: "Portraits",
    author: "Jean-Marc Bamba",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.15_cd66436f.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-25T11:20:00",
    views: 4210,
    content: "<p>Sa force de conviction et sa foi inébranlable dans la justice humaine ont fait de Monseigneur Tutu une boussole morale pour le continent tout entier.</p>"
  },
  {
    id: "por-5",
    title: "Les pionnières de la République : l'héritage d'action de Jeanne Gervais",
    excerpt: "Comment son combat pour la scolarisation des jeunes filles et l'autonomie financière des mères résonne encore aujourd'hui.",
    category: "Portraits",
    author: "Aminata Touré",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.31.16_794a88c4.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-24T14:10:00",
    views: 3120,
    content: "<p>Les associations féminines contemporaines continuent de puiser dans son parcours la force de promouvoir le leadership féminin en Côte d'Ivoire.</p>"
  },
  {
    id: "por-6",
    title: "Mémoire vivante : Kofi Annan et l'Afrique face aux défis du siècle",
    excerpt: "Relecture de ses discours majeurs plaidant pour la jeunesse africaine, la bonne gouvernance et l'innovation technologique.",
    category: "Portraits",
    author: "Jean-Marc Bamba",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.11__1__ba20f585.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-22T15:00:00",
    views: 2890,
    content: "<p>La fondation Kofi Annan perpétue son message d'alerte et d'espoir en formant les jeunes leaders démocratiques du continent.</p>"
  },

  // ================= INTERNATIONAL =================
  {
    id: "int-dec-1",
    title: "Brésil : Raoni Metuktire, icône de la défense de l’Amazonie, est mort à 94 ans",
    excerpt: "Le chef autochtone brésilien Raoni Metuktire, figure emblématique de la défense de la forêt amazonienne, s’est éteint à l’âge de 94 ans.",
    category: "International",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.05_1ff515d4.jpeg",
    is_premium: false,
    status: "published",
    is_featured: true,
    published_at: "2026-12-18T11:40:00",
    views: 8950,
    content: "<p>Brésil : Raoni Metuktire, icône mondiale de la défense de l’Amazonie et des peuples autochtones, est mort à l’âge de 94 ans.</p>"
  },
  {
    id: "int-1",
    title: "Brésil : une élection présidentielle aux enjeux planétaires",
    excerpt: "Entre transition écologique de l'Amazonie et relance économique, le géant sud-américain se prépare à un scrutin historique sous haute tension.",
    category: "International",
    author: "Jean-Marc Bamba",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.1_fd97d3a5.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-25T11:20:00",
    views: 5890,
    content: "<p>Le Brésil aborde son rendez-vous électoral dans un climat de forte mobilisation populaire. L'avenir du poumon vert de la planète et les accords commerciaux avec le reste du monde dépendront largement de l'issue du scrutin.</p>"
  },
  {
    id: "int-2",
    title: "Mémoire et justice : les leçons universelles de Desmond Tutu pour le monde contemporain",
    excerpt: "Face aux résurgences des tensions identitaires mondiales, la démarche sud-africaine de réconciliation offre une boussole précieuse.",
    category: "International",
    author: "Jean-Marc Bamba",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.15_cd66436f.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-25T11:20:00",
    views: 4120,
    content: "<p>Les diplomates et historiens internationaux analysent la pérennité des commissions vérité et réconciliation initiées par Mgr Tutu.</p>"
  },
  {
    id: "int-3",
    title: "Diplomatie multilatérale : comment l'héritage de Kofi Annan guide la résolution des crises",
    excerpt: "Les principes de médiation pacifique et de dialogue inconditionnel défendus par l'ancien Secrétaire général restent plus que jamais d'actualité.",
    category: "International",
    author: "Jean-Marc Bamba",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.11__1__ba20f585.jpeg",
    is_premium: true,
    status: "published",
    is_featured: false,
    published_at: "2026-10-26T17:40:00",
    views: 3670,
    content: "<p>À Genève comme à New York, les diplomates rendent hommage à la méthodologie de négociation patiente instaurée par Kofi Annan.</p>"
  },
  {
    id: "int-4",
    title: "Amérique latine : décryptage des équilibres géopolitiques après le scrutin brésilien",
    excerpt: "Les capitales sud-américaines et les partenaires économiques suivent avec attention la reconfiguration des alliances régionales.",
    category: "International",
    author: "Jean-Marc Bamba",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.1_fd97d3a5.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-24T13:00:00",
    views: 2950,
    content: "<p>L'intégration économique du Mercosur et les accords bilatéraux avec les pays émergents se trouvent à la croisée des chemins.</p>"
  },
  {
    id: "int-5",
    title: "Transition énergétique mondiale : les projets solaires africains cités en exemple",
    excerpt: "De la centrale de Katiola aux parcs solaires du Sahel, l'Afrique démontre son potentiel de leadership dans les énergies renouvelables.",
    category: "International",
    author: "Serge Kouassi",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.10_85724794.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-23T18:20:00",
    views: 3240,
    content: "<p>Les bailleurs de fonds internationaux augmentent leurs concours financiers pour multiplier les centrales photovoltaïques sur le continent.</p>"
  },
  {
    id: "int-6",
    title: "Coopération Sud-Sud : renforcement des partenariats agricoles et technologiques",
    excerpt: "Les échanges directs d'expertise entre pays africains et d'Amérique du Sud s'intensifient dans la filière vivrière et maraîchère.",
    category: "International",
    author: "Konan Yao",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.14_32eb42ea.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-22T11:15:00",
    views: 2610,
    content: "<p>Des délégations d'ingénieurs agronomes partagent leurs meilleures pratiques de semences résistantes et de gestion de l'eau d'irrigation.</p>"
  },

  // ================= SANTÉ =================
  {
    id: "san-dec-1",
    title: "Lutte contre le sida : la Côte d’Ivoire maintient le cap vers 2030",
    excerpt: "Dépistage, prévention et mobilisation communautaire : la Côte d’Ivoire maintient le cap vers 2030 dans la lutte contre le sida.",
    category: "Santé",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.07__1__4011a9c3.jpeg",
    is_premium: false,
    status: "published",
    is_featured: true,
    published_at: "2026-12-18T10:30:00",
    views: 6240,
    content: "<p>Santé : la Côte d’Ivoire poursuit sa mobilisation nationale et maintient le cap vers les objectifs 2030 dans la lutte contre le VIH/sida.</p>"
  },

  // ================= REVUE DE PRESSE =================
  {
    id: "rp-dec-1",
    title: "Le Canard Déchaîné N°409 — Hommage au président du PPA-CI : Nady Gbagbo tout feu tout flamme : « Gbagbo n’est pas fini, Gbagbo n’a pas encore fini sa mission »",
    excerpt: "À la Une de Le Canard Déchaîné N°409 du lundi 14 décembre 2026 : l’hommage au président du PPA-CI et les déclarations de Nady Gbagbo.",
    category: "Revue de presse",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.08__2__3f0b307e.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-14T08:00:00",
    views: 4320,
    content: "<p>Revue de presse du lundi 14 décembre 2026 — <strong>Le Canard Déchaîné N°409</strong> consacre sa Une à l’hommage au président du PPA-CI : « Nady Gbagbo tout feu tout flamme : Gbagbo n’est pas fini, Gbagbo n’a pas encore fini sa mission ».</p>"
  },
  {
    id: "rp-dec-2",
    title: "Dernière Heure Monde N°1660 — PDCI-RDA / Séminaire des SGS à Yopougon : Gnamien Yao préconise une nouvelle gestion des structures de base",
    excerpt: "À la Une de Dernière Heure Monde N°1660 du lundi 14 décembre 2026 : le séminaire des SGS du PDCI-RDA à Yopougon avec Gnamien Yao.",
    category: "Revue de presse",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.09__1__da883421.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-14T07:55:00",
    views: 3890,
    content: "<p>Revue de presse du lundi 14 décembre 2026 — <strong>Dernière Heure Monde N°1660</strong> : PDCI-RDA / Séminaire des SGS à Yopougon, où Gnamien Yao préconise une nouvelle gestion des structures de base.</p>"
  },
  {
    id: "rp-dec-3",
    title: "Le Nouveau Réveil N°7251 — Gilbert Bleu-Lainé, VP du PDCI-RDA : « 2030 ne se gagnera pas en 2030… »",
    excerpt: "À la Une de Le Nouveau Réveil N°7251 du lundi 14 décembre 2026 : Gilbert Bleu-Lainé, vice-président du PDCI-RDA, évoque l’horizon 2030.",
    category: "Revue de presse",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.09_707af4d0.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-14T07:50:00",
    views: 3740,
    content: "<p>Revue de presse du lundi 14 décembre 2026 — <strong>Le Nouveau Réveil N°7251</strong> titre sur l’intervention de Gilbert Bleu-Lainé, vice-président du PDCI-RDA : « 2030 ne se gagnera pas en 2030… ».</p>"
  },
  {
    id: "rp-dec-4",
    title: "Le Quotidien d’Abidjan N°5242 — Nady Gbagbo rassure : « Gbagbo n’a pas encore fini sa mission »",
    excerpt: "À la Une de Le Quotidien d’Abidjan N°5242 du lundi 14 décembre 2026 : « Nady Gbagbo rassure : Gbagbo n’a pas encore fini sa mission ».",
    category: "Revue de presse",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.10__1__dc6fa50a.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-14T07:45:00",
    views: 4110,
    content: "<p>Revue de presse du lundi 14 décembre 2026 — <strong>Le Quotidien d’Abidjan N°5242</strong> ouvre sur les propos de Nady Gbagbo : « Gbagbo n’a pas encore fini sa mission ».</p>"
  },
  {
    id: "rp-dec-5",
    title: "La Voie Originale N°1620 — Cérémonie hommage au président du PPA-CI : Nady Gbagbo : « Gbagbo n’est pas fini, il n’a pas fini, et ce n’est pas fini… »",
    excerpt: "À la Une de La Voie Originale N°1620 du lundi 14 décembre 2026 : la cérémonie hommage au président du PPA-CI.",
    category: "Revue de presse",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.10_1609a09d.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-14T07:40:00",
    views: 3980,
    content: "<p>Revue de presse du lundi 14 décembre 2026 — <strong>La Voie Originale N°1620</strong> revient sur la cérémonie hommage au président du PPA-CI et la déclaration de Nady Gbagbo.</p>"
  },
  {
    id: "rp-dec-6",
    title: "Soir Info N°9628 — Yopougon / La fête entre collègues autour du « koutoukou » tourne au drame : Un jeune homme de 23 ans meurt d’overdose",
    excerpt: "À la Une de Soir Info N°9628 du lundi 14 décembre 2026 : un drame à Yopougon lors d’une fête entre collègues autour du koutoukou.",
    category: "Revue de presse",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.11__1__9dcfa846.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-14T07:35:00",
    views: 4450,
    content: "<p>Revue de presse du lundi 14 décembre 2026 — <strong>Soir Info N°9628</strong> rapporte un fait divers dramatique à Yopougon où un jeune homme de 23 ans est décédé d’overdose lors d’une fête entre collègues autour du « koutoukou ».</p>"
  },
  {
    id: "rp-dec-7",
    title: "Le Sursaut N°2462 — Développement agricole : Ce que la Côte d’Ivoire gagne de la visite du DG de la FAO",
    excerpt: "À la Une de Le Sursaut N°2462 du lundi 14 décembre 2026 : les retombées de la visite du directeur général de la FAO pour le développement agricole en Côte d’Ivoire.",
    category: "Revue de presse",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.11_a4509379.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-14T07:30:00",
    views: 3520,
    content: "<p>Revue de presse du lundi 14 décembre 2026 — <strong>Le Sursaut N°2462</strong> analyse ce que la Côte d’Ivoire gagne de la visite du directeur général de la FAO dans le domaine du développement agricole.</p>"
  },
  {
    id: "rp-dec-8",
    title: "L’Inter N°8530 — Face aux menaces asymétriques — Gal Lassina Doumbia (Cemga) : « Nous avons les moyens de réagir… »",
    excerpt: "À la Une de L’Inter N°8530 du lundi 14 décembre 2026 : le Général Lassina Doumbia (Cemga) s’exprime face aux menaces asymétriques.",
    category: "Revue de presse",
    author: "",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.12_fb2988d8.jpeg",
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-12-14T07:25:00",
    views: 3690,
    content: "<p>Revue de presse du lundi 14 décembre 2026 — <strong>L’Inter N°8530</strong> met en avant les propos du Général Lassina Doumbia (Cemga) face aux menaces asymétriques : « Nous avons les moyens de réagir… ».</p>"
  }
];

export const INITIAL_EDITIONS: Edition[] = [
  {
    id: "ed-2026-12-14",
    number: 6560,
    date: "2026-12-14",
    title: "Le Temps 18H N° 6560",
    cover_image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.07__2__672fd472.jpeg",
    page_count: 16,
    summary: "Le retour de Gbagbo en CI le 17 juin 2021 : Toute la vérité sur ce qui s’est passé à l’aéroport — Nady Gbagbo fait des révélations. L’Édito de Yacouba Gbané : L’histoire vous enregistre, et Allah vous jugera."
  },
  {
    id: "ed-2026-12-12-we24",
    number: 24,
    date: "2026-12-12",
    title: "Le Temps Week-end N° 24",
    cover_image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.17__1__7766deb7.jpeg",
    page_count: 24,
    summary: "Samedi 12 au vendredi 18 décembre 2026 — PPEF / Projet immobilier : Un policier poursuivi pour le détournement de plus d’un milliard de francs CFA — Des magistrats dans le désarroi total."
  },
  {
    id: "ed-2026-12-10",
    number: 6558,
    date: "2026-12-10",
    title: "Le Temps 18H N° 6558",
    cover_image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.19__1__8adc9a99.jpeg",
    page_count: 16,
    summary: "Crise dans la filière cacao : Bilé Bilé charge et fait de graves révélations — Les six exigences des producteurs."
  },
  {
    id: "ed-2026-12-09",
    number: 6557,
    date: "2026-12-09",
    title: "Le Temps 18H N° 6557",
    cover_image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.18__2__47e41c09.jpeg",
    page_count: 16,
    summary: "Agriculture : Les 5 déficits de la filière cacao — Gouvernement, institutions, partenaires, producteurs interpellés."
  },
  {
    id: "ed-2026-12-08",
    number: 6556,
    date: "2026-12-08",
    title: "Le Temps 18H N° 6556",
    cover_image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.20__3__67f20fce.jpeg",
    page_count: 16,
    summary: "Affaire « La prison ne tue pas » : Le Professeur Toutou Toussaint répond au ministre de la Justice."
  },
  {
    id: "ed-2026-10-27",
    number: 5842,
    date: "2026-10-27",
    title: "Édition Quotidienne N° 5842",
    cover_image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.09_7a5e07ea.jpeg",
    page_count: 24,
    summary: "À la une : Orpaillage illégal sur le fleuve Bagoué, soutien financier aux éleveurs et palmarès du Ballon d'or."
  },
  {
    id: "ed-2026-10-26",
    number: 5841,
    date: "2026-10-26",
    title: "Édition Quotidienne N° 5841",
    cover_image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.09__1__f23abd1e.jpeg",
    page_count: 20,
    summary: "Bilan économique : 700 millions FCFA d'indemnisations pour les éleveurs sinistrés et réformes agricoles."
  },
  {
    id: "ed-2026-10-24",
    number: 5840,
    date: "2026-10-24",
    title: "Le Temps Week-End N° 5840",
    cover_image_url: "/assets/aistudio/WhatsApp_Image_2026-10-27_at_10.24.10__2__6b637d03.jpeg",
    page_count: 32,
    summary: "Cahier spécial Histoire : Laurent Pokou, la légende qui a marqué pour toujours le football ivoirien."
  },
  {
    id: "ed-2026-10-23",
    number: 5839,
    date: "2026-10-23",
    title: "Édition Quotidienne N° 5839",
    cover_image_url: "/assets/aistudio/WhatsApp_Image_2026-10-25_at_11.20.14_32eb42ea.jpeg",
    page_count: 20,
    summary: "Agriculture vivrière : L'investissement au cœur de la souveraineté alimentaire nationale."
  }
];

export interface PressReviewCover {
  id: string;
  articleId: string;
  newspaper: string;
  issue: string;
  date: string;
  headline: string;
  image_url: string;
}

export const REVUE_DE_PRESSE_COVERS: PressReviewCover[] = [
  {
    id: "rp-cover-1",
    articleId: "rp-dec-1",
    newspaper: "Le Canard Déchaîné",
    issue: "N° 409",
    date: "2026-12-14",
    headline: "Hommage au président du PPA-CI : Nady Gbagbo tout feu tout flamme : « Gbagbo n’est pas fini, Gbagbo n’a pas encore fini sa mission »",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.08__2__3f0b307e.jpeg"
  },
  {
    id: "rp-cover-2",
    articleId: "rp-dec-2",
    newspaper: "Dernière Heure Monde",
    issue: "N° 1660",
    date: "2026-12-14",
    headline: "PDCI-RDA / Séminaire des SGS à Yopougon : Gnamien Yao préconise une nouvelle gestion des structures de base",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.09__1__da883421.jpeg"
  },
  {
    id: "rp-cover-3",
    articleId: "rp-dec-3",
    newspaper: "Le Nouveau Réveil",
    issue: "N° 7251",
    date: "2026-12-14",
    headline: "Gilbert Bleu-Lainé, VP du PDCI-RDA : « 2030 ne se gagnera pas en 2030… »",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.09_707af4d0.jpeg"
  },
  {
    id: "rp-cover-4",
    articleId: "rp-dec-4",
    newspaper: "Le Quotidien d’Abidjan",
    issue: "N° 5242",
    date: "2026-12-14",
    headline: "Nady Gbagbo rassure : « Gbagbo n’a pas encore fini sa mission »",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.10__1__dc6fa50a.jpeg"
  },
  {
    id: "rp-cover-5",
    articleId: "rp-dec-5",
    newspaper: "La Voie Originale",
    issue: "N° 1620",
    date: "2026-12-14",
    headline: "Cérémonie hommage au président du PPA-CI : Nady Gbagbo : « Gbagbo n’est pas fini, il n’a pas fini, et ce n’est pas fini… »",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.10_1609a09d.jpeg"
  },
  {
    id: "rp-cover-6",
    articleId: "rp-dec-6",
    newspaper: "Soir Info",
    issue: "N° 9628",
    date: "2026-12-14",
    headline: "Yopougon / La fête entre collègues autour du « koutoukou » tourne au drame : Un jeune homme de 23 ans meurt d’overdose",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.11__1__9dcfa846.jpeg"
  },
  {
    id: "rp-cover-7",
    articleId: "rp-dec-7",
    newspaper: "Le Sursaut",
    issue: "N° 2462",
    date: "2026-12-14",
    headline: "Développement agricole : Ce que la Côte d’Ivoire gagne de la visite du DG de la FAO",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.11_a4509379.jpeg"
  },
  {
    id: "rp-cover-8",
    articleId: "rp-dec-8",
    newspaper: "L’Inter",
    issue: "N° 8530",
    date: "2026-12-14",
    headline: "Face aux menaces asymétriques — Gal Lassina Doumbia (Cemga) : « Nous avons les moyens de réagir… »",
    image_url: "/assets/aistudio/WhatsApp_Image_2026-12-18_at_11.54.12_fb2988d8.jpeg"
  }
];

export const FYI_STORIES = [
  {
    id: "fyi-short-1",
    youtube_id: "q0Fcf5qbdjM",
    title: "Shane Baba : Les coulisses et secrets de la musique urbaine à Abidjan",
    author: "Résiste Média",
    duration: "0:58",
    tag: "#CmonCrush",
    likes: 3420
  },
  {
    id: "fyi-short-2",
    youtube_id: "4hAGCZm6rAM",
    title: "François Kency : Le courage de résister et de créer",
    author: "Résiste Média",
    duration: "0:52",
    tag: "#Culture",
    likes: 2890
  },
  {
    id: "fyi-short-3",
    youtube_id: "4X6yGW66_OQ",
    title: "Flambée des prix des denrées : Le cri d'alarme des consommateurs",
    author: "Résiste Média",
    duration: "0:59",
    tag: "#Société",
    likes: 5120
  },
  {
    id: "fyi-short-4",
    youtube_id: "nynU9o_ubI8",
    title: "Séhi Gaspard : Pourquoi le devoir de mémoire est vital pour la jeunesse",
    author: "Résiste Média",
    duration: "0:45",
    tag: "#Mémoire",
    likes: 1980
  },
  {
    id: "fyi-short-5",
    youtube_id: "06qKNmwD9N0",
    title: "Amani N'Guessan : Les grandes leçons de la réconciliation nationale",
    author: "Résiste Média",
    duration: "0:56",
    tag: "#Politique",
    likes: 4210
  },
  {
    id: "fyi-short-6",
    youtube_id: "M_7oe33chMo",
    title: "« Je ne ressens aucune haine » : Un témoignage bouleversant",
    author: "Résiste Média",
    duration: "0:59",
    tag: "#TrancheDeVie",
    likes: 6340
  },
  {
    id: "fyi-short-7",
    youtube_id: "iwwYzheBN5I",
    title: "Bessé Antoinette : La dignité et la force face aux épreuves de la vie",
    author: "Résiste Média",
    duration: "0:48",
    tag: "#TrancheDeVie",
    likes: 3150
  },
  {
    id: "fyi-short-8",
    youtube_id: "R9_c8rcXGBg",
    title: "Georgette Dogbo Blé : Paroles fortes, résilience et engagement",
    author: "Résiste Média",
    duration: "0:54",
    tag: "#TrancheDeVie",
    likes: 4890
  },
  {
    id: "fyi-short-9",
    youtube_id: "1e6RQOgHeoY",
    title: "Mamadou Ben Soumahoro : Les vérités marquantes d'un tribun",
    author: "Résiste Média",
    duration: "0:50",
    tag: "#Archives",
    likes: 3760
  },
  {
    id: "fyi-short-10",
    youtube_id: "ePYghfDPMIw",
    title: "Orpaillage clandestin sur la Bagoué : L'intervention coup de poing",
    author: "Résiste Média",
    duration: "0:55",
    tag: "#Enquête",
    likes: 5670
  }
];

export const FLASH_NEWS = [
  { id: "f1", time: "16:04", title: "Abidjan : fluidification du trafic sur le 5e pont ce mardi soir.", category: "Société" },
  { id: "f2", time: "15:20", title: "Cacao : la Côte d'Ivoire et le Ghana harmonisent leur barème de prime différentielle.", category: "Économie" },
  { id: "f3", time: "14:45", title: "Éléphants : publication de la liste des 25 joueurs convoqués pour le stage de Yamoussoukro.", category: "Sport" },
  { id: "f4", time: "13:30", title: "Conseil des ministres : nomination de nouveaux préfets de région.", category: "Politique" },
  { id: "f5", time: "11:15", title: "Marché de gros de Bouaké : nouvelle halle de conservation frigorifique inaugurée.", category: "Société" }
];
