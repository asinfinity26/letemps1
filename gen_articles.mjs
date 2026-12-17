import fs from 'fs';

const categories = [
  { name: "Actualité", slug: "actualite", color: "#0047FF", keywords: ["diplomatie", "institution", "palais", "sommet", "réforme", "gouvernement"] },
  { name: "Économie", slug: "economie", color: "#4A5320", keywords: ["cacao", "banque", "port", "finances", "pib", "industrie"] },
  { name: "Société", slug: "societe", color: "#0029C0", keywords: ["adjamé", "santé", "école", "transport", "jeunesse", "communes"] },
  { name: "Faits divers", slug: "faits-divers", color: "#0A3F29", keywords: ["secours", "incendie", "police", "sauvetage", "météo", "circulation"] },
  { name: "Flash info", slug: "flash-info", color: "#E51A1A", keywords: ["urgent", "alerte", "abidjan", "pont", "décision", "direct"] },
  { name: "Sport", slug: "sport", color: "#0029C0", keywords: ["éléphants", "can 2027", "stade", "athlétisme", "football", "ligue 1"] },
  { name: "Portraits", slug: "portraits", color: "#4B2354", keywords: ["peintre", "créateur", "chef", "entrepreneure", "écrivain", "pionnier"] },
  { name: "International", slug: "international", color: "#800020", keywords: ["ua", "ue", "afrique", "diplomatie", "onu", "monde"] }
];

const imagePool = [
  "https://media.base44.com/images/public/6ad350161b96842a13df8530/397ae5e84_generated_image.png",
  "https://media.base44.com/images/public/6ad350161b96842a13df8530/085c73095_generated_image.png",
  "https://media.base44.com/images/public/6ad350161b96842a13df8530/cdb22a89d_generated_image.png",
  "https://media.base44.com/images/public/6ad350161b96842a13df8530/8ea3a6ec4_generated_image.png",
  "https://media.base44.com/images/public/6ad350161b96842a13df8530/63122f5d0_generated_image.png",
  "https://media.base44.com/images/public/6ad350161b96842a13df8530/6200619c9_generated_image.png",
  "https://media.base44.com/images/public/6ad350161b96842a13df8530/d2877797d_generated_image.png",
  "https://media.base44.com/images/public/6ad350161b96842a13df8530/86175c5de_generated_image.png",
  "https://media.base44.com/images/public/6ad350161b96842a13df8530/d2d77e20d_generated_image.png",
  "https://media.base44.com/images/public/6ad350161b96842a13df8530/bf8172b96_generated_image.png",
  "https://media.base44.com/images/public/user_6ab1d576fc8f20281531c010/c3bc62392_CRRRR.png"
];

// Rich set of articles for each of the 8 categories
const articlesData = [];

// 1. Actualité
articlesData.push(
  {
    id: "act-1",
    title: "Conseil des ministres : un plan de relance pour l'industrie nationale",
    excerpt: "Le gouvernement a dévoilé à Abidjan une série de mesures destinées à porter la part de l'industrie manufacturière à 25 % du PIB d'ici 2030.",
    category: "Actualité",
    author: "Rédaction Le Temps",
    image_url: imagePool[0],
    is_premium: false,
    status: "published",
    is_featured: true,
    published_at: "2026-10-17T08:30:00",
    views: 4821,
    content: "<p>Le conseil des ministres a adopté jeudi une ordonnance portant création d'un fonds national d'industrialisation, doté de 150 milliards de francs CFA sur cinq ans. L'objectif affiché : doubler, en dix ans, la contribution du secteur manufacturier à l'économie nationale.</p><p>Trois priorités structurent la feuille de route : la transformation locale du cacao, la mécanisation agricole, et la construction d'au moins quatre zones industrielles dans les régions de l'intérieur.</p>"
  },
  {
    id: "act-2",
    title: "« Nouvelles vigueurs » : la jeune peinture ivoirienne s'impose au Plateau",
    excerpt: "Une dizaine de peintres de moins de 35 ans investissent une galerie du Plateau pour la plus grande exposition collective de l'année.",
    category: "Actualité",
    author: "Aminata Touré",
    image_url: imagePool[5],
    is_premium: true,
    status: "published",
    is_featured: false,
    published_at: "2026-10-15T14:00:00",
    views: 1985,
    content: "<p>Des toiles épaisses, des couleurs qui flambent, des visages d'Abidjan. L'exposition « Nouvelles vigueurs » rassemble douze artistes prometteurs au cœur du Plateau d'Abidjan.</p>"
  },
  {
    id: "act-3",
    title: "Presse ivoirienne : entre précarité et idéal professionnel — le documentaire",
    excerpt: "Salaires impayés, presses fragiles et convictions intactes : notre rédaction a suivi pendant plusieurs mois celles et ceux qui font l'info.",
    category: "Actualité",
    author: "Rédaction Le Temps",
    image_url: imagePool[7],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-12T17:00:00",
    views: 3045,
    content: "<p>Faire le journal chaque matin avec peu de moyens : c'est le quotidien de dizaines de rédactions ivoiriennes. Notre équipe a voulu montrer l'envers du décor avec passion et vérité.</p>"
  },
  {
    id: "act-4",
    title: "Décentralisation : il est temps de financer les régions, pas seulement les discours",
    excerpt: "Trente régions, des compétences élargies, mais des budgets qui peinent à suivre. Notre chroniqueur plaide pour un vrai saut budgétaire.",
    category: "Actualité",
    author: "Konan Yao",
    image_url: imagePool[1],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-13T06:40:00",
    views: 1540,
    content: "<p>Chaque discours officiel célèbre les régions moteurs du développement. Mais entre les promesses et la mise en œuvre, le chemin reste exigeant.</p>"
  },
  {
    id: "act-5",
    title: "Assemblée nationale : ouverture solennelle de la session budgétaire d'automne",
    excerpt: "Les députés reprennent le chemin de l'hémicycle avec un calendrier législatif chargé axé sur les réformes sociales et fiscales.",
    category: "Actualité",
    author: "Ange Kouassi",
    image_url: imagePool[0],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-11T10:00:00",
    views: 2100,
    content: "<p>Les parlementaires examinent dès cette semaine les orientations budgétaires prioritaires pour consolider les investissements d'infrastructures.</p>"
  },
  {
    id: "act-6",
    title: "Infrastructures : visite d'inspection des chantiers de voirie dans le Grand Abidjan",
    excerpt: "Le ministre des Travaux publics a fait le point sur l'avancement des échangeurs et voies de désengorgement urbain.",
    category: "Actualité",
    author: "Serge Gbagbo",
    image_url: imagePool[3],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-10T11:20:00",
    views: 1890,
    content: "<p>Fluidifier la circulation à Abidjan demeure un enjeu économique majeur pour la productivité nationale.</p>"
  }
);

// 2. Économie
articlesData.push(
  {
    id: "eco-1",
    title: "Budget 2027 : ce qui change pour les ménages et les entreprises",
    excerpt: "Présenté cette semaine devant l'Assemblée nationale, le projet de loi de finances revoit la fiscalité des petites entreprises et consacre une enveloppe record.",
    category: "Économie",
    author: "Ange Kouassi",
    image_url: imagePool[3],
    is_premium: true,
    status: "published",
    is_featured: false,
    published_at: "2026-10-17T07:15:00",
    views: 3120,
    content: "<p>Le projet de loi de finances consacre des allègements fiscaux pour les PME et soutient l'entrepreneuriat local face aux défis mondiaux.</p>"
  },
  {
    id: "eco-2",
    title: "Cacao : la Côte d'Ivoire et le Ghana harmonisent leur barème de prime différentielle",
    excerpt: "Une avancée stratégique pour protéger les cours mondiaux et garantir une rémunération plus juste aux petits producteurs agricoles.",
    category: "Économie",
    author: "Ange Kouassi",
    image_url: imagePool[0],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-16T09:30:00",
    views: 4230,
    content: "<p>Les deux premiers producteurs mondiaux parlent désormais d'une seule voix face aux multinationales du chocolat.</p>"
  },
  {
    id: "eco-3",
    title: "Port Autonome de San Pedro : nouveau record de trafic de conteneurs enregistré",
    excerpt: "Le deuxième port du pays accélère sa modernisation et s'affirme comme le poumon d'exportation de l'ouest ivoirien et du Sahel.",
    category: "Économie",
    author: "Rédaction Le Temps",
    image_url: imagePool[3],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-14T14:15:00",
    views: 2780,
    content: "<p>Grâce aux investissements récents, le tirant d'eau permet désormais d'accueillir les plus grands navires porte-conteneurs océaniques.</p>"
  },
  {
    id: "eco-4",
    title: "Banque et FinTech : la progression spectaculaire de l'inclusion financière en Côte d'Ivoire",
    excerpt: "Le taux d'accès aux services financiers dépasse 80% grâce à l'interopérabilité des comptes Mobile Money et des cartes bancaires.",
    category: "Économie",
    author: "Fatou Diarra",
    image_url: imagePool[1],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-13T16:00:00",
    views: 3450,
    content: "<p>Wave, Orange Money et les banques locales transforment le quotidien de millions de commerçants et particuliers.</p>"
  },
  {
    id: "eco-5",
    title: "Énergie solaire : pose de la première pierre de la centrale photovoltaïque de Boundiali 2",
    excerpt: "Avec 35 MW supplémentaires, le réseau national augmente la part des énergies renouvelables dans son mix électrique.",
    category: "Économie",
    author: "Konan Yao",
    image_url: imagePool[8],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-12T11:45:00",
    views: 1950,
    content: "<p>La transition énergétique s'accélère au bénéfice des ménages du nord et des industries régionales.</p>"
  },
  {
    id: "eco-6",
    title: "Agroalimentaire : une usine de transformation de mangues et d'anacarde ouvre à Korhogo",
    excerpt: "Plus de 500 emplois directs créés pour valoriser la production fruitière locale et limiter les pertes post-récolte.",
    category: "Économie",
    author: "Aminata Touré",
    image_url: imagePool[2],
    is_premium: true,
    status: "published",
    is_featured: false,
    published_at: "2026-10-10T08:15:00",
    views: 2210,
    content: "<p>Ce nouveau complexe agro-industriel ambitionne d'exporter des jus et des amandes séchées certifiées bio vers l'Europe et l'Afrique centrale.</p>"
  }
);

// 3. Société
articlesData.push(
  {
    id: "soc-1",
    title: "Adjamé, la cité du commerce : dans les coulisses du plus grand marché d'Abidjan",
    excerpt: "Avant l'aube, des dizaines de milliers de commerçants font vivre le plus grand marché de la capitale économique. Reportage au cœur d'une ruche humaine.",
    category: "Société",
    author: "Fatou Diarra",
    image_url: imagePool[2],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-16T18:45:00",
    views: 5210,
    content: "<p>Quatre heures du matin. Sous les lampadaires d'Adjamé, les premiers camions de marchandises patientent déjà devant les portes du marché.</p>"
  },
  {
    id: "soc-2",
    title: "Rentrée scolaire : le numérique au chevet de l'école ivoirienne",
    excerpt: "Tablettes, classes connectées, manuels numériques : plusieurs centaines d'établissements expérimentent cette année des outils digitaux.",
    category: "Société",
    author: "Fatou Diarra",
    image_url: imagePool[8],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-15T09:20:00",
    views: 2670,
    content: "<p>À l'heure où la sonnerie retentit, les élèves de ce collège pilote de Cocody découvrent un enseignement modernisé.</p>"
  },
  {
    id: "soc-3",
    title: "Au Montingué, le chef de village qui défend la forêt nourricière",
    excerpt: "Depuis vingt ans, le chef coutumier d'un village du centre du pays veille sur une forêt classée qui nourrit dix mille personnes.",
    category: "Société",
    author: "Fatou Diarra",
    image_url: imagePool[6],
    is_premium: true,
    status: "published",
    is_featured: false,
    published_at: "2026-10-13T11:00:00",
    views: 1420,
    content: "<p>Il reçoit sous l'arbre à palabres avec simplicité. Dans le centre du pays, le respect de la nature demeure un impératif de survie collective.</p>"
  },
  {
    id: "soc-4",
    title: "Santé maternelle : le déploiement des cliniques mobiles réduit la mortalité dans le Zanzan",
    excerpt: "Des équipes médicales itinérantes permettent désormais d'assurer des suivis prénataux complets dans les campements isolés.",
    category: "Société",
    author: "Aminata Touré",
    image_url: imagePool[8],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-12T15:30:00",
    views: 3110,
    content: "<p>Cette initiative conjointe de l'État et d'ONG locales transforme la prise en charge sanitaire des mères et des nouveau-nés.</p>"
  },
  {
    id: "soc-5",
    title: "Mobilité urbaine : les nouveaux bateaux-bus lagunaires plébiscités entre Yopougon et Treichville",
    excerpt: "En évitant les embouteillages des ponts aux heures de pointe, les usagers gagnent plus d'une heure de trajet quotidien.",
    category: "Société",
    author: "Jean-Marc Bamba",
    image_url: imagePool[3],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-11T08:00:00",
    views: 4500,
    content: "<p>La lagune Ébrié s'impose comme l'axe d'avenir pour désengorger la métropole abidjanaise.</p>"
  },
  {
    id: "soc-6",
    title: "Jeunesse et engagement : à Bouaké, un collectif d'étudiants reboise les berges de la rivière",
    excerpt: "Plus de 5 000 arbres plantés en un week-end pour lutter contre l'érosion des sols et sensibiliser les riverains au climat.",
    category: "Société",
    author: "Konan Yao",
    image_url: imagePool[6],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-09T17:15:00",
    views: 2890,
    content: "<p>Une mobilisation citoyenne exemplaire qui inspire d'autres villes de l'intérieur de la Côte d'Ivoire.</p>"
  }
);

// 4. Faits divers
articlesData.push(
  {
    id: "fd-1",
    title: "Abidjan : violent incendie maîtrisé dans un entrepôt de stockage à Koumassi",
    excerpt: "Les sapeurs-pompiers militaires ont lutté plusieurs heures pour circonscrire le sinistre sans faire de victime humaine.",
    category: "Faits divers",
    author: "Serge Gbagbo",
    image_url: imagePool[0],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-16T22:15:00",
    views: 5890,
    content: "<p>L'alerte a été donnée vers 21 heures. Grâce à la rapidité d'intervention des soldats du feu, les habitations voisines ont été épargnées.</p>"
  },
  {
    id: "fd-2",
    title: "Autoroute du Nord : carambolage impressionnant au PK 45, la circulation rouverte",
    excerpt: "Trois camions et un car de transport sont entrés en collision suite à un freinage d'urgence sous une forte pluie matinale.",
    category: "Faits divers",
    author: "Rédaction Le Temps",
    image_url: imagePool[1],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-15T07:45:00",
    views: 6420,
    content: "<p>Les blessés légers ont été évacués vers l'hôpital général de Tiassalé. La gendarmerie nationale appelle à la prudence.</p>"
  },
  {
    id: "fd-3",
    title: "San Pedro : un sauvetage héroïque de trois pêcheurs pris dans la tempête en haute mer",
    excerpt: "La marine nationale et les pêcheurs artisans ont coordonné leurs efforts pour ramener l'embarcation saine et sauve au quai.",
    category: "Faits divers",
    author: "Jean-Marc Bamba",
    image_url: imagePool[3],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-14T19:20:00",
    views: 3950,
    content: "<p>Après 14 heures de dérive, les rescapés ont été accueillis avec émotion par leurs familles au port de pêche.</p>"
  },
  {
    id: "fd-4",
    title: "Yopougon : démantèlement d'un réseau clandestin de fabrication de faux documents administratifs",
    excerpt: "La police judiciaire a saisi des dizaines de faux passeports, cachets officiels et permis de conduire lors d'une perquisition ciblée.",
    category: "Faits divers",
    author: "Serge Gbagbo",
    image_url: imagePool[7],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-13T13:10:00",
    views: 4720,
    content: "<p>Quatre individus ont été déférés devant le parquet près le tribunal de première instance de Yopougon.</p>"
  },
  {
    id: "fd-5",
    title: "Cocody Riviera : un boa constricteur de 3 mètres capturé dans un jardin résidentiel",
    excerpt: "Le reptile a été capturé sans encombre par les agents des Eaux et Forêts avant d'être relâché dans le parc national du Banco.",
    category: "Faits divers",
    author: "Aminata Touré",
    image_url: imagePool[6],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-12T16:40:00",
    views: 7120,
    content: "<p>Plus de peur que de mal pour les riverains qui ont salué la promptitude des agents forestiers spécialisés.</p>"
  },
  {
    id: "fd-6",
    title: "Plateau : coupure de courant temporaire suite à un incident technique souterrain",
    excerpt: "La Compagnie Ivoirienne d'Électricité a rétabli l'alimentation après deux heures de travaux d'urgence sur le réseau haute tension.",
    category: "Faits divers",
    author: "Konan Yao",
    image_url: imagePool[1],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-11T12:00:00",
    views: 3340,
    content: "<p>Les immeubles ministériels et bancaires avaient basculé sur groupes électrogènes sans rupture des services publics.</p>"
  }
);

// 5. Flash info
articlesData.push(
  {
    id: "fl-1",
    title: "Trafic en direct : fluidification du trafic sur le 5e pont ce mardi soir à Abidjan",
    excerpt: "Les services de circulation de la préfecture de police signalent une nette amélioration de la circulation sur les ponts d'Abidjan.",
    category: "Flash info",
    author: "Flash Le Temps",
    image_url: imagePool[1],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-17T16:04:00",
    views: 8900,
    content: "<p>Le centre de coordination des transports confirme que les principaux échangeurs fonctionnent de manière optimale en cette fin d'après-midi.</p>"
  },
  {
    id: "fl-2",
    title: "Météo Abidjan : avis de fortes averses orageuses prévu pour la nuit prochaine",
    excerpt: "La Sodexam appelle les usagers des zones inondables à la vigilance face à une perturbation atmosphérique côtière.",
    category: "Flash info",
    author: "Flash Le Temps",
    image_url: imagePool[0],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-17T14:30:00",
    views: 6540,
    content: "<p>Des rafales de vent et des pluies modérées à fortes toucheront le littoral d'Abidjan à Grand-Bassam jusqu'à l'aube.</p>"
  },
  {
    id: "fl-3",
    title: "Conseil des ministres : nomination de nouveaux préfets et secrétaires généraux de région",
    excerpt: "Le communiqué officiel du porte-parole du gouvernement détaille les nominations administratives arrêtées ce matin.",
    category: "Flash info",
    author: "Flash Le Temps",
    image_url: imagePool[7],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-17T12:15:00",
    views: 5410,
    content: "<p>Ces nominations visent à renforcer l'encadrement des projets de développement décentralisés dans l'intérieur du pays.</p>"
  },
  {
    id: "fl-4",
    title: "Marché de gros de Bouaké : nouvelle halle de conservation frigorifique inaugurée",
    excerpt: "Les grossistes en vivriers disposent désormais de 2 000 m³ d'entrepôts frigorifiques solaires pour préserver leurs stocks.",
    category: "Flash info",
    author: "Flash Le Temps",
    image_url: imagePool[2],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-16T15:00:00",
    views: 3200,
    content: "<p>Cette installation réduira drastiquement les pertes de tomates, oignons et légumes frais en transit vers Abidjan.</p>"
  },
  {
    id: "fl-5",
    title: "Bourse BRVM : l'indice composite clôture en hausse de +0,42% portée par les valeurs bancaires",
    excerpt: "Belle séance financière à Abidjan avec un volume global des transactions dépassant les 600 millions de FCFA.",
    category: "Flash info",
    author: "Flash Le Temps",
    image_url: imagePool[3],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-16T17:45:00",
    views: 2980,
    content: "<p>Les titres bancaires ivoiriens et sénégalais confirment leur attractivité auprès des investisseurs institutionnels régionaux.</p>"
  },
  {
    id: "fl-6",
    title: "Baccalauréat et examens nationaux : le ministère publie le calendrier officiel des sessions 2027",
    excerpt: "Les épreuves orales et écrites se tiendront du 15 au 26 juin sur l'ensemble du territoire national.",
    category: "Flash info",
    author: "Flash Le Temps",
    image_url: imagePool[8],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-15T18:10:00",
    views: 7890,
    content: "<p>Les inscriptions en ligne pour les candidats scolaires et libres débutent dès le 15 novembre prochain.</p>"
  }
);

// 6. Sport
articlesData.push(
  {
    id: "sp-1",
    title: "CAN 2027 : les Éléphants ouvrent leur préparation à Yamoussoukro",
    excerpt: "La fédération a dévoilé le programme de préparation de la sélection nationale à dix mois de la compétition continentale.",
    category: "Sport",
    author: "Serge Gbagbo",
    image_url: imagePool[4],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-16T16:10:00",
    views: 7402,
    content: "<p>Dix mois avant le coup d'envoi de la CAN, la fédération ivoirienne de football a présenté sa feuille de route rigoureuse.</p>"
  },
  {
    id: "sp-2",
    title: "Ligue 1 ivoirienne : l'ASEC Mimosas et l'Africa Sports se neutralisent au Félicia (1-1)",
    excerpt: "Dans un grand derby d'Abidjan plein d'intensité devant 30 000 spectateurs, les deux rivaux historiques se quittent dos à dos.",
    category: "Sport",
    author: "Serge Gbagbo",
    image_url: imagePool[4],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-15T20:30:00",
    views: 8920,
    content: "<p>Un match spectaculaire marqué par l'ouverture du score précoce de l'Africa Sports et l'égalisation de l'ASEC sur penalty.</p>"
  },
  {
    id: "sp-3",
    title: "Athlétisme : Marie-Josée Ta Lou-Smith triomphe au 100m du meeting de Doha",
    excerpt: "La sprinteuse ivoirienne signe une performance étincelante en 10s 84 et confirme son statut au plus haut niveau mondial.",
    category: "Sport",
    author: "Serge Gbagbo",
    image_url: imagePool[4],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-14T21:15:00",
    views: 6150,
    content: "<p>Une course magistrale qui suscite la fierté des supporters ivoiriens à travers le pays et dans la diaspora.</p>"
  },
  {
    id: "sp-4",
    title: "Basketball ivoirien : les Éléphants basketteurs qualifiés pour la phase finale de l'AfroBasket",
    excerpt: "Trois victoires consécutives lors de la fenêtre éliminatoire disputée au Palais des Sports de Treichville.",
    category: "Sport",
    author: "Jean-Marc Bamba",
    image_url: imagePool[4],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-13T19:00:00",
    views: 4120,
    content: "<p>Une prestation collective dominatrice avec un public en feu venu pousser la sélection nationale vers les sommets.</p>"
  },
  {
    id: "sp-5",
    title: "Tennis de table : Abidjan accueille l'Open international ouest-africain ce week-end",
    excerpt: "Plus de 120 athlètes venus de 10 nations s'affrontent au complexe Jesse Jackson de Yopougon.",
    category: "Sport",
    author: "Fatou Diarra",
    image_url: imagePool[4],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-12T14:40:00",
    views: 2310,
    content: "<p>La Côte d'Ivoire aligne une délégation de 18 jeunes espoirs très attendus sur les podiums en simples et doubles.</p>"
  },
  {
    id: "sp-6",
    title: "Infrastructures sportives : le nouveau complexe omnisports de San Pedro prêt pour homologation",
    excerpt: "Piste d'athlétisme synthétique, terrain de football en herbe hybride et tribunes de 15 000 places.",
    category: "Sport",
    author: "Serge Gbagbo",
    image_url: imagePool[4],
    is_premium: true,
    status: "published",
    is_featured: false,
    published_at: "2026-10-10T15:20:00",
    views: 3490,
    content: "<p>Ce joyau architectural permettra à la jeunesse du Bas-Sassandra de pratiquer de nombreuses disciplines aux normes internationales.</p>"
  }
);

// 7. Portraits
articlesData.push(
  {
    id: "por-1",
    title: "Portrait. Aminata Bamba, la jeune créatrice qui réinvente le tissage baoulé à Abidjan",
    excerpt: "À 29 ans, cette styliste diplômée d'Abidjan revisite les motifs traditionnels du pagne baoulé pour la haute couture internationale.",
    category: "Portraits",
    author: "Aminata Touré",
    image_url: imagePool[5],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-16T11:00:00",
    views: 5420,
    content: "<p>Dans son atelier lumineux de Cocody, Aminata Bamba marie respect des métiers à tisser manuels et coupes avant-gardistes.</p>"
  },
  {
    id: "por-2",
    title: "Portrait. Dr. Koffi N'Dri, le chercheur ivoirien qui protège les cacaoyers du réchauffement",
    excerpt: "Depuis son laboratoire de Bingerville, ce généticien agronome a mis au point des plants résistants aux sécheresses prolongées.",
    category: "Portraits",
    author: "Fatou Diarra",
    image_url: imagePool[6],
    is_premium: true,
    status: "published",
    is_featured: false,
    published_at: "2026-10-15T15:30:00",
    views: 4190,
    content: "<p>Pionnier discret, il parcourt les plantations pour tester en conditions réelles ses variétés résilientes avec les planteurs.</p>"
  },
  {
    id: "por-3",
    title: "Portrait. Maître Traoré, 40 ans de plaidoiries pour la défense des libertés civiles",
    excerpt: "Doyen du barreau d'Abidjan, cet avocat a marqué l'histoire judiciaire ivoirienne par ses combats pour l'État de droit.",
    category: "Portraits",
    author: "Ange Kouassi",
    image_url: imagePool[7],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-14T10:15:00",
    views: 3650,
    content: "<p>Une voix calme, un regard aiguisé et une mémoire vivante des grandes réformes constitutionnelles de la Côte d'Ivoire.</p>"
  },
  {
    id: "por-4",
    title: "Portrait. DJ Arafat Forever : comment la jeunesse abidjanaise perpétue l'héritage du coupé-décalé",
    excerpt: "Cinq ans après, les maquis et les sound systems de Yopougon continuent de célébrer l'icône de la musique urbaine ivoirienne.",
    category: "Portraits",
    author: "Jean-Marc Bamba",
    image_url: imagePool[9],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-13T18:00:00",
    views: 9200,
    content: "<p>Rencontre avec les danseurs et producteurs qui font évoluer le coupé-décalé vers de nouveaux métissages afro-électro.</p>"
  },
  {
    id: "por-5",
    title: "Portrait. Mme Bakayoko, présidente d'une coopérative de femmes maraîchères à Tiébissou",
    excerpt: "Partie de rien avec 15 femmes, sa coopérative approvisionne aujourd'hui les cantines scolaires de toute la sous-préfecture.",
    category: "Portraits",
    author: "Fatou Diarra",
    image_url: imagePool[2],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-12T09:40:00",
    views: 3870,
    content: "<p>Un exemple d'autonomisation économique des femmes rurales à travers le travail collectif et la solidarité villageoise.</p>"
  },
  {
    id: "por-6",
    title: "Portrait. Marcelle Gnakpa, la développeuse qui code l'avenir de l'intelligence artificielle à Abidjan",
    excerpt: "À la tête d'une startup primée au salon VivaTech, elle forme chaque mois des dizaines de jeunes filles aux métiers du code.",
    category: "Portraits",
    author: "Aminata Touré",
    image_url: imagePool[8],
    is_premium: true,
    status: "published",
    is_featured: false,
    published_at: "2026-10-11T16:20:00",
    views: 4560,
    content: "<p>Pour elle, l'intelligence artificielle doit être conçue par des ingénieurs africains pour résoudre les défis concrets du continent.</p>"
  }
);

// 8. International
articlesData.push(
  {
    id: "int-1",
    title: "Sommet Union européenne–Union africaine : cinq enjeux capitaux pour Abidjan",
    excerpt: "Commerce, migration, climat, financement : la Côte d'Ivoire aborde le sommet avec des dossiers précis et une voix influente.",
    category: "International",
    author: "Ange Kouassi",
    image_url: imagePool[1],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-11T15:25:00",
    views: 1730,
    content: "<p>La rencontre UE–UA arrivera à point nommé pour Abidjan, qui cherche à équilibrer ses partenariats commerciaux mondiaux.</p>"
  },
  {
    id: "int-2",
    title: "CEDEAO : réunion extraordinaire des ministres des Affaires étrangères à Abuja",
    excerpt: "Les chefs de la diplomatie régionale examinent les mécanismes de coopération sécuritaire et la libre circulation des biens.",
    category: "International",
    author: "Ange Kouassi",
    image_url: imagePool[0],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-15T16:40:00",
    views: 3820,
    content: "<p>La Côte d'Ivoire plaide pour une relance rapide des corridors commerciaux inter-États pour soutenir la croissance commune.</p>"
  },
  {
    id: "int-3",
    title: "Zone de libre-échange continentale (ZLECAf) : les exportateurs ivoiriens renforcent leurs flux vers l'Afrique de l'Est",
    excerpt: "Café, caoutchouc, chocolat et cosmétiques 'Made in Côte d'Ivoire' rencontrent un vif succès sur les marchés kenyan et tanzanien.",
    category: "International",
    author: "Rédaction Le Temps",
    image_url: imagePool[3],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-14T11:30:00",
    views: 2940,
    content: "<p>La baisse des droits de douane intra-africains ouvre des débouchés majeurs pour l'industrie de transformation ivoirienne.</p>"
  },
  {
    id: "int-4",
    title: "Climat : à la COP, les pays d'Afrique de l'Ouest exigent le déblocage effectif du fonds pour pertes et préjudices",
    excerpt: "Les délégations africaines dénoncent la lenteur des financements promis pour faire face aux catastrophes climatiques.",
    category: "International",
    author: "Fatou Diarra",
    image_url: imagePool[6],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-13T14:50:00",
    views: 3150,
    content: "<p>L'érosion côtière sur le golfe de Guinée menace directement plusieurs agglomérations côtières et nécessite des fonds d'urgence.</p>"
  },
  {
    id: "int-5",
    title: "Relations bilatérales : signature de trois nouveaux accords de coopération économique entre la Côte d'Ivoire et le Brésil",
    excerpt: "Partage d'expertise agricole tropicale, énergies renouvelables et bourses d'études universitaires d'excellence.",
    category: "International",
    author: "Konan Yao",
    image_url: imagePool[7],
    is_premium: true,
    status: "published",
    is_featured: false,
    published_at: "2026-10-12T17:10:00",
    views: 2680,
    content: "<p>Ces accords bilatéraux renforcent la diversification des partenariats Sud-Sud engagée par la diplomatie ivoirienne.</p>"
  },
  {
    id: "int-6",
    title: "Diaspora ivoirienne : grand forum économique à Paris pour investir dans les PME du pays",
    excerpt: "Plus de 1 200 participants réunis pour financer des projets immobiliers, technologiques et agricoles en Côte d'Ivoire.",
    category: "International",
    author: "Jean-Marc Bamba",
    image_url: imagePool[1],
    is_premium: false,
    status: "published",
    is_featured: false,
    published_at: "2026-10-10T19:30:00",
    views: 5120,
    content: "<p>La diaspora ivoirienne confirme son rôle clé de levier d'investissement direct dans l'économie productive nationale.</p>"
  }
);

console.log("Total generated articles:", articlesData.length);
fs.writeFileSync('/tmp_articles.json', JSON.stringify(articlesData, null, 2));
