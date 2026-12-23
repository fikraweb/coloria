export const brand = {
  announcement: 'Découvrez l’excellence des Beaux-Arts au Maroc',
  whatsapp: '212663819189',
  instagram: 'https://www.instagram.com/coloria.studio.ma/',
  location: 'Tanger, Maroc',
};

export function whatsappLink(phone: string, product?: string, variation?: string) {
  const message = product
    ? `Bonjour COLORIA, je souhaite en savoir plus sur ${product}${variation ? ` (${variation})` : ''}. Merci !`
    : 'Bonjour COLORIA, je souhaite en savoir plus sur votre boutique. Merci !';
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export const categories = [
  { slug: 'packs-coloria', name: 'Packs COLORIA', intro: 'Des assortiments pour découvrir une technique, composer son atelier ou offrir le plaisir de créer.' },
  { slug: 'dessin-au-crayon', name: 'Dessin au crayon', intro: 'Du premier croquis au trait le plus fin, explorez les nuances du graphite.' },
  { slug: 'dessin-au-fusain', name: 'Dessin au fusain', intro: 'Des noirs profonds et des gris veloutés pour travailler l’ombre, le geste et la lumière.' },
  { slug: 'peinture-acrylique', name: 'Peinture acrylique', intro: 'Des couleurs et des textures pour travailler en couches, en aplats ou en matière.' },
  { slug: 'peinture-a-lhuile', name: 'Peinture à l’huile', intro: 'Une matière généreuse à travailler au pinceau ou au couteau, à votre rythme.' },
  { slug: 'gouache', name: 'Gouache', intro: 'Des couleurs mates et opaques pour l’illustration, les études et les mélanges.' },
  { slug: 'aquarelle', name: 'Aquarelle', intro: 'Des pigments à diluer et à superposer, du lavis le plus léger aux couleurs les plus intenses.' },
  { slug: 'pinceaux', name: 'Pinceaux', intro: 'Des formes et des fibres pour accompagner chaque geste, du détail au grand aplat.' },
] as const;

export type Category = typeof categories[number];
export const categoryImage = (slug: Category['slug']) => {
  if (slug === 'packs-coloria') return '/images/packs-coloria-surprise.webp';
  if (slug === 'dessin-au-crayon') return '/images/dessin-au-crayon-castell.webp';
  if (slug === 'pinceaux') return '/images/pinceaux-couverture.webp';
  return `/images/${slug}.webp`;
};
export const categoryFor = (slug: string) => categories.find(category => category.slug === slug);
export const priceLabel = (price: number | null, unit?: string) =>
  price === null ? 'Prix sur demande' : `${new Intl.NumberFormat('fr-MA').format(price)} MAD${unit ? ` / ${unit}` : ''}`;

export type Product = {
  id: number;
  slug: string;
  name: string;
  category: Category['slug'];
  price: number | null;
  priceUnit?: string;
  description: string;
  images: { src: string; alt: string }[];
  featured: boolean;
  demo?: boolean;
  badge?: string;
  variations: string[];
  specifications: Record<string, string>;
};

// Catalogue de démonstration. Remplacer cet export par le catalogue validé.
const samples = [
  { name: 'Gouaches Couleurs mates', slug: 'gouaches-couleurs-mates', category: 'gouache', price: 190, description: 'Une palette opaque à diluer à l’eau pour les études de couleur, les illustrations et les aplats mats.', variations: [], format: '8 pots de 20 ml', featured: false },
  { name: 'Palette Aquarelle Nomade', slug: 'palette-aquarelle-nomade', category: 'aquarelle', price: 295, description: 'Une palette compacte à emporter avec un carnet pour saisir un paysage, une lumière ou un détail.', badge: 'Nouveau', variations: ['12 demi-godets', '24 demi-godets'], format: 'Boîtier métallique', featured: true },
  { name: 'Pinceaux Gestes fins', slug: 'pinceaux-gestes-fins', category: 'pinceaux', price: 155, description: 'Un jeu de pinceaux souples pour les lavis, les contours et les détails. Rincer à l’eau après usage avec les peintures à l’eau.', variations: ['Pointes rondes', 'Assortiment'], format: 'Set de 5 pinceaux', featured: false },
] satisfies ({
  name: string; slug: string; category: Category['slug']; price: number; description: string;
  badge?: string; variations: string[]; format: string; featured: boolean;
})[];

export const sampleProducts: Product[] = samples.map((sample, index) => ({
  id: index + 2,
  demo: true,
  slug: sample.slug,
  name: sample.name,
  category: sample.category,
  price: sample.price,
  description: sample.description,
  images: [
    { src: `/images/${sample.category}.webp`, alt: sample.name },
    { src: `/images/${sample.category}-detail.webp`, alt: `Détail du matériel de ${sample.name}` },
  ],
  featured: sample.featured,
  badge: sample.badge,
  variations: sample.variations,
  specifications: { Format: sample.format, Univers: categoryFor(sample.category)!.name },
}));

// The pack overview stays first. Detail captions are in the same order as the studio assets.
function packGallery(slug: string, details: string[]): Product['images'] {
  return [
    { src: `/images/${slug}.webp`, alt: 'Vue d’ensemble du coffret' },
    ...details.map((alt, index) => ({ src: `/images/${slug}-vue-${index + 1}.webp`, alt })),
  ];
}

function drawingPack(edition: 'Classique' | 'Premium'): Product {
  const premium = edition === 'Premium';
  const contents = {
    crayons: '12 crayons graphite Staedtler Mars Lumograph',
    bloc: 'Bloc à dessin Fabriano Accademia Schizzi',
    'crayon-noir': 'Crayon noir Faber-Castell Polychromos',
    estompes: 'Estompes Staedtler',
    pinceau: 'Pinceau',
    'stylo-blanc': 'Stylo gel blanc',
    'taille-crayon': 'Taille-crayon triple Faber-Castell',
    'gomme-blanche': 'Gomme blanche Staedtler Mars plastic',
    'gomme-mie-de-pain': 'Gomme mie de pain Faber-Castell',
    'gomme-precision': 'Gomme de précision Tombow MONO zero',
    ...(premium && {
      'gomme-electrique': 'Gomme électrique Deli et recharges',
      fixatif: 'Fixatif en spray Pébéo',
    }),
  };

  return {
    id: premium ? 20 : 19,
    slug: `pack-dessin-${edition.toLowerCase()}`,
    name: `Pack de Dessin — ${edition}`,
    category: 'packs-coloria',
    price: premium ? 800 : 600,
    badge: edition,
    description: premium
      ? 'Tout le matériel du pack Classique, avec une gomme électrique Deli pour les détails fins et un fixatif Pébéo pour protéger vos dessins.'
      : 'Du premier trait aux ombres fondues, dessinez sur papier Fabriano avec 12 crayons graphite Staedtler, des estompes et trois types de gommes.',
    images: [
      { src: `/images/pack-dessin/${edition.toLowerCase()}.webp`, alt: `Pack de Dessin ${edition} · Vue d’ensemble` },
      ...Object.entries(contents).map(([file, alt]) => ({ src: `/images/pack-dessin/${file}.jpg`, alt })),
    ],
    featured: false,
    variations: [],
    specifications: {
      Édition: edition,
      Dessin: [contents.bloc, contents.crayons, contents['crayon-noir']].join(', '),
      Accessoires: [contents.estompes, contents.pinceau, contents['taille-crayon']].join(', '),
      Gommes: [contents['gomme-blanche'], contents['gomme-mie-de-pain'], contents['gomme-precision']].join(', '),
      Finition: premium ? 'Stylo gel blanc, gomme électrique Deli et recharges, fixatif Pébéo 400 ml' : contents['stylo-blanc'],
    },
  };
}

const oilFamily = {
  name: 'Pack Peinture à l’huile',
  classique: 'pack-huile-classique',
  premium: 'pack-huile-premium',
};

const palette = 'Ovale transparente · 40 × 30 cm';
const acrylicPencil = 'Staedtler Mars Lumograph · graphite 2B';
const oilPencil = 'Staedtler Mars Lumograph · graphite HB';
const ruler = 'Graduée · 30 cm';
const photo = (file: string, alt: string) => ({ src: `/images/pack-huile/${file}.jpg`, alt });
const paintingTools = [
  photo('bloc', 'Bloc à spirale Fabriano 1264 Mix Media'),
  photo('palette', `Palette · ${palette}`), photo('pinceaux', 'Set de pinceaux'),
  photo('regle', `Règle · ${ruler}`), photo('gomme', 'Gomme Staedtler Mars plastic'),
];

const acrylicFamily = {
  name: 'Pack Acrylique',
  classique: 'pack-acrylique-classique',
  premium: 'pack-acrylique-premium',
};

const studioAcrylics = 'Pébéo Studio Acrylics · Haute viscosité';
const opaqueWhite = `${studioAcrylics} · Blanc opaque · Pot de 500 ml`;
const acrylicFormats = 'Pébéo Studio Acrylics · Tubes de 100 ml par couleur et pot de blanc opaque de 500 ml';

function acrylicPack(edition: 'classique' | 'premium'): Product {
  const premium = edition === 'premium';
  const label = premium ? 'Premium' : 'Classique';
  const name = `${acrylicFamily.name} — ${label}`;
  const photo = (file: string, alt: string) => ({ src: `/images/pack-acrylique/${file}.jpg`, alt });
  const colors = premium ? {
    jaune: 'Jaune primaire opaque', rouge: 'Magenta primaire n° 50 · Transparent',
    bleu: 'Cyan primaire n° 49', violet: 'Violet d’Orient n° 21 · Transparent', noir: 'Noir de Mars n° 26 · Opaque',
  } : {
    jaune: 'Jaune moyen', rouge: 'Rouge brillant', bleu: 'Cyan profond', violet: 'Violet', noir: 'Noir de fumée',
  };
  return {
    id: premium ? 27 : 26,
    slug: acrylicFamily[edition], name, category: 'packs-coloria', price: premium ? 800 : 600,
    featured: false, variations: [],
    description: premium
      ? 'Mélangez les couleurs Pébéo Studio Acrylics sur la palette transparente. Posez les aplats avec les pinceaux du coffret, puis utilisez le pinceau fin pour les contours et les détails.'
      : 'Explorez les mélanges avec six couleurs Mont Marte. Alternez les touches au pinceau et les reliefs au couteau sur le bloc Fabriano 1264.',
    images: [
      { src: `/images/pack-acrylique/${edition}.webp`, alt: `${name} · Vue d’ensemble` },
      ...Object.entries(colors).map(([file, color]) => photo(`${edition}-${file}`, premium
        ? `${studioAcrylics} · ${color} · Tube de 100 ml`
        : `Mont Marte · ${color} · Pot de 100 ml`)),
      photo(`${edition}-blanc`, premium ? opaqueWhite : 'Mont Marte · Blanc de titane · Pot de 300 ml'),
      ...paintingTools,
      photo('crayon', `Crayon · ${acrylicPencil}`),
      photo('couteau', 'Couteau à peindre'),
      ...(premium
        ? [photo('fin', 'Pinceau fin'), photo('detail', 'Pinceau fin · Détail de la pointe')]
        : []),
    ],
    specifications: {
      Édition: label,
      Couleurs: premium ? 'Pébéo Studio Acrylics · 5 tubes de 100 ml et un pot de blanc opaque de 500 ml' : 'Mont Marte · 5 pots de 100 ml et un blanc de titane de 300 ml',
      Palette: palette, Crayon: acrylicPencil, Règle: ruler,
      'Autre matériel': `Bloc Fabriano 1264, set de pinceaux, gomme et couteau à peindre${premium ? ', avec pinceau fin' : ''}`,
    },
  };
}

function oilPack(edition: 'classique' | 'premium'): Product {
  const premium = edition === 'premium';
  const label = premium ? 'Premium' : 'Classique';
  const name = `${oilFamily.name} — ${label}`;
  const colors = {
    jaune: 'Jaune cadmium primaire imitation', blanc: 'Blanc de titane',
    bleu: 'Bleu phtalo primaire', magenta: 'Magenta', noir: 'Noir d’ivoire imitation',
    rouge: 'Rouge cadmium foncé imitation', sienne: 'Sienne naturelle',
    ...(premium && { ocre: 'Ocre jaune', violet: 'Violet cobalt clair', ombre: 'Ombre brûlée' }),
  };
  return {
    id: premium ? 25 : 24,
    slug: oilFamily[edition], name, category: 'packs-coloria', price: premium ? 1000 : 700,
    featured: false, variations: [],
    description: premium
      ? 'Explorez les nuances de lumière et les ombres avec dix couleurs à l’huile Pébéo XL. L’ocre jaune, le violet cobalt clair et l’ombre brûlée complètent la palette Classique.'
      : 'Préparez vos mélanges sur la palette transparente avec sept couleurs à l’huile Pébéo XL. Alternez les touches au pinceau et les empâtements au couteau.',
    images: [
      { src: `/images/pack-huile/${edition}.webp`, alt: `${name} · Vue d’ensemble` },
      ...Object.entries(colors).map(([file, color]) => photo(file, `Pébéo XL · ${color}`)),
      photo(`huile-${edition}`, 'Pébéo · Huile de lin raffinée'),
      photo(`essence-${edition}`, 'Pébéo · Essence minérale inodore'),
      ...paintingTools,
      photo('couteau', 'Couteau à peindre'), photo('crayon', `Crayon · ${oilPencil}`),
    ],
    specifications: {
      Édition: label, Couleurs: `${Object.keys(colors).length} tubes de peinture à l’huile Pébéo XL`,
      Auxiliaires: 'Huile de lin raffinée et essence minérale inodore Pébéo',
      Palette: palette, Crayon: oilPencil, Règle: ruler,
      'Autre matériel': 'Bloc Fabriano 1264, pinceaux, couteau à peindre et gomme',
    },
  };
}

const families = [
  acrylicFamily,
  oilFamily,
  { name: 'Pack de Dessin', classique: 'pack-dessin-classique', premium: 'pack-dessin-premium' },
  { name: 'Pack Pouring', classique: 'pack-pouring-classique', premium: 'pack-andalous' },
  { name: 'Pack Abstrait', classique: 'pack-abstrait-classique', premium: 'pack-abstrait-premium' },
];

export function packFamily(item: Product) {
  return families.find(group => group.classique === item.slug || group.premium === item.slug);
}

export function catalogItems(items: Product[]) {
  const seen = new Set<string>();
  return items.filter(item => {
    const family = packFamily(item);
    if (!family) return true;
    if (seen.has(family.name)) return false;
    seen.add(family.name);
    return true;
  });
}

const powder = { src: '/images/poudre-structure.jpg', alt: 'Poudre de Structure Lisse · pâte blanche' };
const pouringPremium: Product = {
  id: 9,
  slug: 'pack-andalous',
  name: 'PACK POURING (PACK PREMIUM)',
  category: 'packs-coloria',
  price: 1500,
  description: 'Un ensemble pour peindre et travailler la matière. Il réunit notamment des couleurs acryliques, du gesso, de la poudre de structure lisse, des pinceaux et des couteaux à peindre.',
  images: [...packGallery('pack-andalous', [
    'Bombe de peinture dorée', 'Vernis à tableau', 'Gesso acrylique', opaqueWhite,
    'Keep Smiling Artist Brush A7001 · 7 pinceaux', 'Pinceau plat', `${studioAcrylics} · 100 ml par tube, toutes teintes`, 'Ensemble de couteaux à peindre',
    'Pébéo Gédéo Mixtion · préparation à l’eau pour feuilles et copeaux à dorer', 'Mont Marte Premium · huile de silicone transparente, 60 ml', 'Schmincke Aqua Bronze TRO-COL · or pâle riche, réf. 15 812', 'Prémiro Déco · sable silice pour pâte décorative, 2,5 kg',
    'La Pajarita Pouring Medium · médium pour coulage acrylique', 'Eurotex Acuatex · peinture métallisée à l’eau, 100 ml', 'Feuilles dorées',
  ]), powder],
  featured: false,
  variations: [],
  specifications: { Univers: 'Peinture et techniques mixtes', Couleurs: acrylicFormats, Texture: powder.alt },
};

function paintPack(id: number, slug: string, price: number, description: string, details: Product['images']): Product {
  const edition = slug.endsWith('premium') ? 'Premium' : 'Classique';
  const name = `${slug.includes('abstrait') ? 'Pack Abstrait' : 'Pack Pouring'} — ${edition}`;
  return {
    id, slug, name, price, description, category: 'packs-coloria', featured: false, variations: [],
    images: [{ src: `/images/${slug}.webp`, alt: `${name} · Vue d’ensemble` }, ...details],
    specifications: { Édition: edition, Couleurs: acrylicFormats, Texture: powder.alt, Univers: 'Peinture acrylique et techniques mixtes' },
  };
}

// Reuse the studio photos for supplies shared with Pouring Premium.
const supplies = (...indices: number[]) => indices.map(index => pouringPremium.images[index]);
export const mixtion = pouringPremium.images[9];
const abstractTools = [
  { src: '/images/peigne-texture.jpg', alt: 'Peigne de texture à 4 côtés' },
  powder,
  ...supplies(3, 7, 4, 5, 12, 14, 8),
];

export const packProducts: Product[] = [
  acrylicPack('classique'),
  acrylicPack('premium'),
  oilPack('classique'),
  oilPack('premium'),
  drawingPack('Classique'),
  drawingPack('Premium'),
  paintPack(21, 'pack-pouring-classique', 1300,
    'Créez des coulées acryliques avec le médium La Pajarita et l’huile de silicone. Le gesso prépare le support, la poudre de structure lisse et le sable apportent du relief et les pigments métallisés accrochent la lumière.',
    [powder, ...supplies(13, 10, 7, 3, 4, 5, 11, 12, 14, 2)]),
  { ...pouringPremium, images: pouringPremium.images.filter(image => image !== mixtion) },
  paintPack(22, 'pack-abstrait-classique', 1300,
    'Modelez la pâte de structure aux couteaux et tracez des sillons avec le peigne de texture à 4 côtés. Associez le sable de silice aux acryliques pour varier les textures.',
    abstractTools),
  paintPack(23, 'pack-abstrait-premium', 1500,
    'Travaillez la poudre de structure aux couteaux et au peigne de texture à 4 côtés. Appliquez la Mixtion Pébéo Gédéo au pinceau plat pour fixer les feuilles dorées sur les reliefs.',
    [...abstractTools, ...supplies(6, 15), mixtion]),
];

const oilProducts: Product[] = [
  {
    id: 11,
    slug: 'pebeo-huile-de-lin-raffinee',
    name: 'Pébéo Huile de lin raffinée',
    category: 'peinture-a-lhuile',
    price: 75,
    description: 'Une huile de lin raffinée Pébéo pour accompagner le travail des couleurs à l’huile. Présentée en flacon de 75 ml.',
    images: [{ src: '/images/pebeo-huile-de-lin-raffinee.webp', alt: 'Flacon Pébéo d’huile de lin raffinée, 75 ml' }],
    featured: false,
    variations: [],
    specifications: { Marque: 'Pébéo', Type: 'Auxiliaire pour peinture à l’huile', Contenance: '75 ml' },
  },
  {
    id: 12,
    slug: 'pebeo-xl-studio-huile',
    name: 'Pébéo XL Studio Huile',
    category: 'peinture-a-lhuile',
    price: 30,
    priceUnit: 'tube',
    description: 'Les couleurs à l’huile Pébéo XL Studio se présentent en tubes de 37 ml vendus à l’unité. Indiquez la teinte souhaitée lors de votre demande.',
    images: [{ src: '/images/pebeo-xl-studio-huile.webp', alt: 'Tubes de peinture Pébéo XL Studio Huile, 37 ml' }],
    featured: false,
    variations: [],
    specifications: { Marque: 'Pébéo', Gamme: 'XL Studio Huile', Contenance: '37 ml', Vente: 'À l’unité' },
  },
];

const acrylicProducts: Product[] = [
  {
    id: 13,
    slug: 'pebeo-studio-acrylics',
    name: 'Pébéo Studio Acrylics',
    category: 'peinture-acrylique',
    price: 45,
    priceUnit: 'tube',
    description: 'Peinture acrylique haute viscosité Pébéo Studio Acrylics en tube de 100 ml, pour travailler la couleur et le relief. Vendue à l’unité. Indiquez la teinte souhaitée lors de votre demande.',
    images: [{ src: '/images/pebeo-studio-acrylics.webp', alt: 'Tubes de peinture Pébéo Studio Acrylics haute viscosité, 100 ml' }],
    featured: true,
    variations: [],
    specifications: { Marque: 'Pébéo', Gamme: 'Studio Acrylics', Contenance: '100 ml', Vente: 'À l’unité' },
  },
  {
    id: 14,
    slug: 'mont-marte-palette-en-bois',
    name: 'Palette transparente Mont Marte',
    category: 'peinture-acrylique',
    price: 45,
    description: 'Cette palette ovale en plastique transparent de 40 × 30 cm possède un trou pour le pouce. Posez-la sur le fond de votre choix pour comparer vos mélanges de couleurs.',
    images: [{ src: '/images/studio/palette.webp', alt: 'Palette ovale Mont Marte en plastique transparent avec trou pour le pouce' }],
    featured: false,
    variations: [],
    specifications: { Marque: 'Mont Marte', Matériau: 'Plastique transparent', Dimensions: '40 × 30 cm', Type: 'Palette ovale avec trou pour le pouce' },
  },
];

const charcoalProducts: Product[] = [
  {
    id: 15,
    slug: 'staedtler-mars-lumograph-12-crayons-graphite',
    name: 'Staedtler Mars Lumograph',
    category: 'dessin-au-fusain',
    price: 120,
    description: 'Un coffret de 12 crayons graphite, de 8B à 2H, pour l’esquisse, les ombres et les détails.',
    images: [{ src: '/images/staedtler-mars-lumograph-12-crayons-graphite.webp', alt: 'Coffret Staedtler Mars Lumograph de 12 crayons graphite' }],
    featured: false,
    variations: [],
    specifications: { Marque: 'Staedtler', Médium: 'Graphite', Format: '12 crayons', Graduations: 'De 8B à 2H' },
  },
  {
    id: 16,
    slug: 'staedtler-design-journey-estompes',
    name: 'Estompes Staedtler Design Journey',
    category: 'dessin-au-fusain',
    price: null,
    description: 'Un assortiment de quatre estompes pour travailler les dégradés et les ombres dans les dessins au graphite et au fusain.',
    images: [{ src: '/images/staedtler-design-journey-estompes.webp', alt: 'Quatre estompes Staedtler Design Journey sous blister' }],
    featured: false,
    variations: [],
    specifications: { Marque: 'Staedtler', Gamme: 'Design Journey', Format: '4 estompes', Tailles: '1, 4, 6 et 8' },
  },
];

const pencilProducts: Product[] = [
  {
    id: 17,
    slug: 'tombow-mono-zero-gomme-de-precision',
    name: 'Gomme de précision Tombow MONO zero',
    category: 'dessin-au-crayon',
    price: 80,
    priceUnit: 'pièce',
    description: 'Une gomme de précision en format stylo pour effacer de petites zones, affiner les détails et raviver les points de lumière dans un dessin au crayon. Vendue à l’unité.',
    images: [{ src: '/images/tombow-mono-zero-gomme-de-precision.webp', alt: 'Gommes de précision Tombow MONO zero en format stylo' }],
    featured: true,
    variations: [],
    specifications: { Marque: 'Tombow', Gamme: 'MONO zero', Format: 'Gomme stylo', Vente: 'À l’unité' },
  },
  {
    id: 18,
    slug: 'deli-macaron-gomme-electrique',
    name: 'Gomme électrique Deli Macaron',
    category: 'dessin-au-crayon',
    price: 100,
    description: 'Une gomme électrique de précision vert menthe pour atténuer le graphite et dégager des détails lumineux. Recharges de gomme incluses.',
    images: [{ src: '/images/deli-macaron-gomme-electrique.webp', alt: 'Gomme électrique Deli Macaron vert menthe et ses recharges' }],
    featured: false,
    variations: [],
    specifications: { Marque: 'Deli', Gamme: 'Macaron', Couleur: 'Vert menthe', Accessoires: 'Recharges de gomme incluses' },
  },
];

export const products = [...packProducts, ...oilProducts, ...acrylicProducts, ...charcoalProducts, ...pencilProducts];
