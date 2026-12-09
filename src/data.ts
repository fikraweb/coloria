export const brand = {
  announcement: 'Découvrez l’excellence des Beaux-Arts au Maroc',
  whatsapp: '212600000000',
  instagram: 'https://www.instagram.com/',
  location: 'Tanger, Maroc',
  contactPlaceholder: true,
};

export function whatsappLink(product?: string, variation?: string) {
  const message = product
    ? `Bonjour COLORIA, je souhaite en savoir plus sur ${product}${variation ? ` (${variation})` : ''}. Merci !`
    : 'Bonjour COLORIA, je souhaite en savoir plus sur votre boutique. Merci !';
  return `https://wa.me/${brand.whatsapp}?text=${encodeURIComponent(message)}`;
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
export const categoryImage = (slug: Category['slug']) => `/images/${slug}.webp`;
export const categoryFor = (slug: string) => categories.find(category => category.slug === slug);
export const priceLabel = (price: number) => `${new Intl.NumberFormat('fr-MA').format(price)} MAD`;

export type Product = {
  id: number;
  slug: string;
  name: string;
  category: Category['slug'];
  price: number;
  description: string;
  images: { src: string; alt: string }[];
  featured: boolean;
  badge?: string;
  variations: string[];
  specifications: Record<string, string>;
};

// Catalogue de démonstration. Remplacer cet export par le catalogue validé.
const samples = [
  { name: 'Coffret L’Atelier', slug: 'coffret-latelier', category: 'packs-coloria', price: 490, description: 'Un coffret pour passer du dessin à la couleur. Graphite, pigments et pinceaux se retrouvent dans une sélection pensée pour expérimenter plusieurs gestes.', badge: 'Sélection COLORIA', variations: ['Découverte', 'Atelier'], format: 'Coffret multi-technique', featured: true },
  { name: 'Crayons graphite Studio', slug: 'crayons-graphite-studio', category: 'dessin-au-crayon', price: 95, description: 'Un assortiment de mines pour varier la pression, modeler les volumes et travailler les hachures.', variations: ['6 crayons', '12 crayons'], format: 'HB à 8B', featured: true },
  { name: 'Fusains Noir Velours', slug: 'fusains-noir-velours', category: 'dessin-au-fusain', price: 75, description: 'Des fusains à estomper, à superposer ou à utiliser sur la tranche pour construire des ombres généreuses.', variations: ['Tendre', 'Moyen'], format: 'Boîte de 6', featured: false },
  { name: 'Acryliques Terre & Ocre', slug: 'acryliques-terre-ocre', category: 'peinture-acrylique', price: 240, description: 'Un assortiment de tons chauds pour composer des aplats et travailler la texture sur toile ou papier épais.', variations: [], format: '6 tubes de 22 ml', featured: true },
  { name: 'Huiles Nuances d’Atelier', slug: 'huiles-nuances-atelier', category: 'peinture-a-lhuile', price: 320, description: 'Des couleurs à mélanger sur la palette et à travailler en couches fines ou au couteau.', variations: [], format: '6 tubes de 37 ml', featured: false },
  { name: 'Gouaches Couleurs mates', slug: 'gouaches-couleurs-mates', category: 'gouache', price: 190, description: 'Une palette opaque à diluer à l’eau pour les études de couleur, les illustrations et les aplats mats.', variations: [], format: '8 pots de 20 ml', featured: false },
  { name: 'Palette Aquarelle Nomade', slug: 'palette-aquarelle-nomade', category: 'aquarelle', price: 295, description: 'Une palette compacte à emporter avec un carnet pour saisir un paysage, une lumière ou un détail.', badge: 'Nouveau', variations: ['12 demi-godets', '24 demi-godets'], format: 'Boîtier métallique', featured: true },
  { name: 'Pinceaux Gestes fins', slug: 'pinceaux-gestes-fins', category: 'pinceaux', price: 155, description: 'Un jeu de pinceaux souples pour les lavis, les contours et les détails. Rincer à l’eau après usage avec les peintures à l’eau.', variations: ['Pointes rondes', 'Assortiment'], format: 'Set de 5 pinceaux', featured: false },
] satisfies ({
  name: string; slug: string; category: Category['slug']; price: number; description: string;
  badge?: string; variations: string[]; format: string; featured: boolean;
})[];

export const products: Product[] = samples.map((sample, index) => ({
  id: index + 1,
  slug: sample.slug,
  name: sample.name,
  category: sample.category,
  price: sample.price,
  description: sample.description,
  images: [
    { src: categoryImage(sample.category), alt: sample.name },
    { src: `/images/${sample.category}-detail.webp`, alt: `Détail du matériel de ${sample.name}` },
  ],
  featured: sample.featured,
  badge: sample.badge,
  variations: sample.variations,
  specifications: { Format: sample.format, Univers: categoryFor(sample.category)!.name },
}));
