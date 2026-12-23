import { useStore } from './store';
import { PackCheckout, ProductOrderAction } from './cart';
import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { catalogItems, packFamily, brand, categories, categoryFor, priceLabel, type Product } from './data';
import { categoryUrl, PageMeta, WhatsApp } from './layout';
import { ProductGrid } from './home';

const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[’']/g, ' ').replace(/\s+/g, ' ').trim();

const sortOptions = [
  { value: '', label: 'Sélection COLORIA' },
  { value: 'prix-croissant', label: 'Prix croissant' },
  { value: 'prix-decroissant', label: 'Prix décroissant' },
  { value: 'nom-az', label: 'Nom de A à Z' },
  { value: 'nom-za', label: 'Nom de Z à A' },
];

export function Catalogue() {
  const { products } = useStore();
  const { category: categorySlug } = useParams();
  const category = categorySlug ? categoryFor(categorySlug) : undefined;
  const [params, setParams] = useSearchParams();
  if (categorySlug && !category) return <NotFound />;
  const packsOnly = categorySlug === 'packs-coloria';
  const search = packsOnly ? '' : params.get('q') ?? '';
  const selected = category?.slug ?? categoryFor(params.get('categorie') ?? '')?.slug ?? '';
  const sort = packsOnly ? '' : sortOptions.find(option => option.value === params.get('tri'))?.value ?? '';
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true, preventScrollReset: true });
  }
  const matching = catalogItems(products.filter(product => {
    const searchable = normalize([product.name, product.description, categoryFor(product.category)?.name, ...product.variations].join(' '));
    return (!selected || product.category === selected) && normalize(search).split(' ').every(term => searchable.includes(term));
  }));
  switch (sort) {
    case 'prix-croissant':
    case 'prix-decroissant': {
      const direction = sort === 'prix-croissant' ? 1 : -1;
      matching.sort((a, b) => {
        if (a.price === null || b.price === null) return Number(a.price === null) - Number(b.price === null);
        return direction * (a.price - b.price);
      });
      break;
    }
    case 'nom-az': matching.sort((a, b) => a.name.localeCompare(b.name, 'fr')); break;
    case 'nom-za': matching.sort((a, b) => b.name.localeCompare(a.name, 'fr')); break;
  }
  const title = category?.name ?? 'La boutique';
  const intro = category?.intro ?? 'Explorez notre sélection de matériel de dessin, de peinture et d’outils pour l’atelier.';
  return <div className="wrap shop-page">
    <PageMeta />
    <nav className="breadcrumbs" aria-label="Fil d’Ariane"><Link to="/">Accueil</Link><span>/</span>{category ? <><Link to="/boutique">Boutique</Link><span>/</span><span aria-current="page">{title}</span></> : <span aria-current="page">{title}</span>}</nav>
    {category
      ? <h1 className="category-title">{title}</h1>
      : <section className="shop-intro">
        <p className="small-label ruled">Le catalogue COLORIA</p>
        <h1>{title}<em>.</em></h1>
        <p>{intro}</p>
      </section>}
    <section className={packsOnly ? 'catalogue-results pack-results' : 'catalogue-results'} aria-label="Produits">
      {!packsOnly && <div className="filters">
        <label><span>Rechercher</span><div className="filter-search"><Search size={17} /><input type="search" placeholder="Nom ou technique" value={search} onChange={event => update('q', event.target.value)} /></div></label>
        {!category && <label><span>Catégorie</span><select value={selected} onChange={event => update('categorie', event.target.value)}><option value="">Toutes les catégories</option>{categories.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>}
        <label><span>Trier par</span><select value={sort} onChange={event => update('tri', event.target.value)}>{sortOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select></label>
        {(!category || params.size > 0) && <button className="text-link clear-button" type="button" onClick={() => setParams({}, { replace: true })} disabled={!params.size}>Effacer les filtres</button>}
      </div>}
      <div className="result-heading"><p aria-live="polite">{matching.length} produit{matching.length !== 1 && 's'}</p>{matching.some(product => product.demo) && <p className="demo-note">Certaines références et certains prix sont présentés à titre indicatif.</p>}</div>
      {matching.length ? <ProductGrid items={matching} /> : category && !search ? <div className="empty-state">
        <h2>Collection sur demande</h2>
        <p>Contactez-nous pour connaître les disponibilités ou explorez le reste de la boutique.</p>
        <WhatsApp product={category.name} />
        <p><Link className="text-link" to="/boutique">Tous les produits</Link></p>
      </div> : <div className="empty-state"><h2>Aucun produit trouvé.</h2><p>Essayez un autre mot-clé ou réinitialisez les filtres.</p><button className="button button-wine" type="button" onClick={() => setParams({}, { replace: true })}>Réinitialiser les filtres</button></div>}
    </section>
  </div>;
}

// Keep the original catalog paths and captions, including for saved packs.
const studioPhotos: Record<string, string> = {
  '/images/pack-dessin/bloc.jpg': '/images/pack-artiste-vue-1.webp',
  '/images/pack-dessin/crayons.jpg': '/images/pack-artiste-vue-2.webp',
  '/images/pack-dessin/estompes.jpg': '/images/pack-artiste-vue-3.webp',
  '/images/pack-dessin/gomme-electrique.jpg': '/images/pack-artiste-vue-4.webp',
  '/images/pack-dessin/stylo-blanc.jpg': '/images/pack-artiste-vue-6.webp',
  '/images/pack-dessin/gomme-precision.jpg': '/images/pack-artiste-vue-7.webp',
  '/images/pack-dessin/gomme-blanche.jpg': '/images/pack-artiste-vue-8.webp',
  '/images/pack-dessin/gomme-mie-de-pain.jpg': '/images/pack-artiste-vue-9.webp',
  '/images/pack-dessin/taille-crayon.jpg': '/images/pack-artiste-vue-10.webp',
  '/images/pack-dessin/crayon-noir.jpg': '/images/pack-artiste-vue-11.webp',
  '/images/pack-huile/gomme.jpg': '/images/pack-artiste-vue-8.webp',
  '/images/pack-huile/pinceaux.jpg': '/images/pack-andalous-vue-5.webp',
  '/images/peigne-texture.jpg': '/images/studio/peigne-texture.webp',
  '/images/poudre-structure.jpg': '/images/studio/poudre-structure.webp',
  '/images/pack-huile/palette.jpg': '/images/studio/palette.webp',
  '/images/pack-acrylique/couteau.jpg': '/images/studio/couteau.webp',
  '/images/pack-huile/couteau.jpg': '/images/studio/couteau.webp',
  '/images/pack-acrylique/fin.jpg': '/images/studio/fin.webp',
  '/images/pack-acrylique/detail.jpg': '/images/studio/detail.webp',
  '/images/pack-huile/essence-classique.jpg': '/images/studio/essence-classique.webp',
};

function ProductGallery({ product }: { product: Product }) {
  const [selected, setSelected] = useState(0);
  const thumbnails = useRef<HTMLDivElement>(null);
  const index = Math.min(selected, product.images.length - 1);
  const image = product.images[index];
  const multiple = product.images.length > 1;
  const isPack = product.category === 'packs-coloria';

  function galleryPhoto(view: number) {
    const item = product.images[view];
    if (!isPack || !view) return item.src;
    return studioPhotos[item.src] ?? item.src;
  }

  function studioClass(view: number) {
    return isPack && view > 0 && galleryPhoto(view).endsWith('.jpg') ? ' studio-paper' : '';
  }

  function select(next: number) {
    const target = (next + product.images.length) % product.images.length;
    setSelected(target);
    const rail = thumbnails.current;
    const button = rail?.children[target];
    if (rail && button) {
      const viewport = rail.getBoundingClientRect();
      const item = button.getBoundingClientRect();
      if (item.left < viewport.left) rail.scrollLeft += item.left - viewport.left;
      else if (item.right > viewport.right) rail.scrollLeft += item.right - viewport.right;
      if (item.top < viewport.top) rail.scrollTop += item.top - viewport.top;
      else if (item.bottom > viewport.bottom) rail.scrollTop += item.bottom - viewport.bottom;
    }
  }

  return <div className={isPack ? 'detail-gallery detail-gallery-pack' : 'detail-gallery'}>
    {isPack && <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <filter id="studio-shadow" colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -4 -4 -4 12 0" />
        <feGaussianBlur stdDeviation="5" />
        <feOffset dx="4" dy="7" result="shadow" />
        <feComponentTransfer in="shadow"><feFuncA type="linear" slope="0.17" /></feComponentTransfer>
        <feBlend in2="SourceGraphic" mode="multiply" />
      </filter>
    </svg>}
    <div className={`detail-gallery-image${studioClass(index)}`}>
      <img key={image.src} className={product.demo ? 'detail-main-image' : 'detail-main-image detail-poster'} src={galleryPhoto(index)} alt={image.alt} fetchPriority={index === 0 ? 'high' : 'auto'} />
      {multiple && <>
        <button type="button" className="icon-button gallery-prev" aria-label="Vue précédente" onClick={() => select(index - 1)}><ArrowLeft size={19} aria-hidden="true" /></button>
        <button type="button" className="icon-button gallery-next" aria-label="Vue suivante" onClick={() => select(index + 1)}><ArrowRight size={19} aria-hidden="true" /></button>
      </>}
    </div>
    {multiple && <>
      <p className="gallery-caption" aria-live="polite"><span>{index === 0 && isPack && "Visuel illustratif · "}{image.alt || `Vue ${index + 1}`}</span><span>{index + 1} / {product.images.length}</span></p>
      <div className="thumbnails" ref={thumbnails} role="group" aria-label="Vues du produit">{product.images.map((item, view) =>
        <button className={studioClass(view)} type="button" aria-pressed={view === index} aria-label={`Afficher la vue ${view + 1} : ${item.alt}`} title={item.alt} key={`${view}-${item.src}`} onClick={() => select(view)}>
          <img src={galleryPhoto(view)} alt="" loading="lazy" />
        </button>)}</div>
    </>}
    {!product.demo && <p className="demo-note">Visuels recréés à partir de la présentation COLORIA.</p>}
  </div>;
}

const packDescriptions: Record<string, { title: string; edition: string; content: React.ReactNode }> = {
  'pack-acrylique-premium': {
    title: 'Pack Peinture Acrylique', edition: 'Premium',
    content: <>
      <p>Le <strong>Pack Peinture Acrylique Premium de COLORIA</strong> réunit une sélection de matériaux et d’outils artistiques de qualité, spécialement conçue pour la pratique de la peinture acrylique académique, moderne et contemporaine.</p>
      <p>Explorez la richesse des couleurs, les harmonies chromatiques, les contrastes et les différentes techniques picturales pour réaliser des compositions originales et expressives.</p>
      <ul>
        <li><strong>Support de peinture</strong> avec le bloc Fabriano 1264 multitechnique A4 de 300 g/m², adapté à la peinture acrylique.</li>
        <li><strong>Création picturale</strong> avec les peintures Pébéo Studio Acrylics haute viscosité, comprenant cinq tubes de couleurs et un pot de blanc opaque pour réaliser une grande variété de mélanges et de nuances.</li>
        <li><strong>Application et maîtrise du geste</strong> avec les pinceaux synthétiques Pébéo de différentes formes et dimensions pour travailler les aplats, les dégradés et les volumes.</li>
        <li><strong>Précision et détails</strong> avec le pinceau fin pour réaliser des tracés délicats et des finitions soignées.</li>
        <li><strong>Mélange des couleurs et travail de la matière</strong> avec la palette et le couteau à peindre pour créer des harmonies chromatiques, des textures et des effets de relief.</li>
        <li><strong>Préparation du dessin</strong> avec le crayon graphite Staedtler Mars Lumograph 2B, la gomme Mars Plastic et la règle graduée pour construire les compositions et maîtriser les proportions.</li>
      </ul>
      <p>Un coffret complet et soigneusement sélectionné, destiné aux débutants, aux étudiants en beaux-arts et aux artistes confirmés souhaitant perfectionner leur maîtrise de la peinture acrylique et développer leur expression artistique.</p>
    </>,
  },
  'pack-acrylique-classique': {
    title: 'Pack Peinture Acrylique', edition: 'Classique',
    content: <>
      <p>Le <strong>Pack Peinture Acrylique Classique de COLORIA</strong> rassemble les matériaux et les outils essentiels pour découvrir et pratiquer la peinture acrylique académique et moderne.</p>
      <p>Explorez les mélanges de couleurs, les harmonies chromatiques, les contrastes et les différentes techniques d’application pour réaliser des compositions artistiques originales.</p>
      <ul>
        <li><strong>Support de peinture</strong> avec le bloc Fabriano 1264 multitechnique, adapté aux techniques de peinture acrylique.</li>
        <li><strong>Création picturale</strong> avec les six couleurs acryliques Mont Marte : jaune, bleu, rouge, violet, noir et blanc, permettant de réaliser une grande variété de mélanges et de nuances.</li>
        <li><strong>Application et maîtrise du geste</strong> avec les pinceaux Mont Marte de différentes formes et dimensions pour travailler les aplats, les dégradés et les détails.</li>
        <li><strong>Mélange des couleurs</strong> avec la palette transparente pour préparer les nuances et les harmonies chromatiques.</li>
        <li><strong>Travail de la matière</strong> avec le couteau à peindre pour réaliser des empâtements, des textures et des effets de relief.</li>
        <li><strong>Préparation du dessin</strong> avec le crayon graphite Staedtler Mars Lumograph 2B, la gomme Mars Plastic et la règle graduée pour construire les compositions et respecter les proportions.</li>
      </ul>
      <p>Un pack soigneusement sélectionné, idéal pour les débutants, les étudiants en beaux-arts et les passionnés souhaitant acquérir les bases de la peinture acrylique, développer leur créativité et perfectionner leur technique artistique.</p>
    </>,
  },
  'pack-huile-classique': {
    title: 'Pack Peinture à l’Huile', edition: 'Classique',
    content: <>
      <p>Le <strong>Pack Peinture à l’Huile Classique de COLORIA</strong> rassemble les matériaux et les outils essentiels pour découvrir et pratiquer la peinture à l’huile académique et traditionnelle.</p>
      <p>Explorez les mélanges de couleurs, les nuances chromatiques, les jeux d’ombre et de lumière ainsi que les techniques fondamentales de la peinture à l’huile.</p>
      <ul>
        <li><strong>Support de peinture</strong> avec le bloc Fabriano 1264 multitechnique de 300 g/m², à préparer avec un apprêt adapté à la peinture à l’huile.</li>
        <li><strong>Création picturale</strong> avec les 7 tubes de peinture à l’huile fine Pébéo Studio XL, permettant de réaliser une grande variété de mélanges et d’harmonies chromatiques.</li>
        <li><strong>Fluidité et maîtrise de la peinture</strong> avec l’huile de lin raffinée et l’essence minérale inodore Pébéo de 75 ml pour ajuster la consistance des couleurs et travailler les différentes couches picturales.</li>
        <li><strong>Application et précision</strong> avec les pinceaux Pébéo de différentes dimensions pour réaliser les aplats, les dégradés et les détails.</li>
        <li><strong>Mélange des couleurs et travail de la matière</strong> avec la palette et le couteau à peindre pour créer des mélanges et des effets de texture.</li>
        <li><strong>Préparation du dessin</strong> avec le crayon graphite HB, la gomme Staedtler Mars Plastic et la règle graduée pour construire les compositions et respecter les proportions.</li>
      </ul>
      <p>Un pack soigneusement sélectionné, idéal pour les débutants, les étudiants en beaux-arts et les passionnés souhaitant acquérir les bases de la peinture à l’huile et développer leur savoir-faire artistique.</p>
    </>,
  },
  'pack-huile-premium': {
    title: 'Pack Peinture à l’Huile', edition: 'Premium',
    content: <>
      <p>Le <strong>Pack Peinture à l’Huile Premium de COLORIA</strong> réunit une sélection de matériaux et d’outils artistiques de qualité, spécialement conçue pour la pratique de la peinture à l’huile académique, classique et contemporaine.</p>
      <p>Explorez la richesse des couleurs, maîtrisez les mélanges chromatiques, les jeux d’ombre et de lumière ainsi que les différentes techniques picturales pour réaliser des œuvres raffinées et expressives.</p>
      <ul>
        <li><strong>Support de peinture</strong> avec le bloc Fabriano 1264 multitechnique, à préparer si nécessaire pour la peinture à l’huile.</li>
        <li><strong>Création picturale</strong> avec les 10 tubes de peinture à l’huile fine Pébéo Studio XL, offrant une palette variée pour travailler les nuances, les contrastes et les harmonies chromatiques.</li>
        <li><strong>Fluidité et maîtrise de la matière</strong> avec l’huile de lin raffinée et l’essence minérale inodore Pébéo pour ajuster la consistance de la peinture et explorer les techniques de superposition et de glacis.</li>
        <li><strong>Application et précision</strong> avec les pinceaux de différentes formes et dimensions pour travailler les détails, les volumes et les fondus.</li>
        <li><strong>Mélange des couleurs et effets de matière</strong> avec la palette et le couteau à peindre pour réaliser des mélanges chromatiques et des empâtements.</li>
        <li><strong>Préparation du dessin</strong> avec le crayon graphite HB, la gomme Staedtler Mars Plastic et la règle graduée pour construire les compositions et maîtriser les proportions.</li>
      </ul>
      <p>Un coffret complet et soigneusement sélectionné, destiné aux débutants, aux étudiants en beaux-arts et aux artistes confirmés souhaitant approfondir leur maîtrise de la peinture à l’huile et développer leur expression artistique.</p>
    </>,
  },
  'pack-dessin-premium': {
    title: 'Pack de Dessin', edition: 'Premium',
    content: <>
      <p>Le <strong>Pack de Dessin Premium de COLORIA</strong> réunit une sélection de matériel artistique de qualité, spécialement conçue pour la pratique du dessin au graphite, du dessin académique et du dessin réaliste.</p>
      <p>Explorez les nuances de gris, maîtrisez les jeux d’ombre et de lumière et réalisez des dessins d’une grande finesse grâce à des outils de précision.</p>
      <ul>
        <li><strong>Support de dessin</strong> avec le bloc Fabriano Accademia A4 de 120 g/m², adapté aux techniques sèches.</li>
        <li><strong>Dessin et ombrage</strong> avec les crayons graphite Staedtler Mars Lumograph de différentes duretés, permettant de travailler les nuances, les contrastes et les dégradés.</li>
        <li><strong>Estompage et modelé</strong> avec les estompes et le pinceau pour obtenir des transitions douces et harmonieuses.</li>
        <li><strong>Précision et détails</strong> avec la gomme électrique Deli, la gomme de précision Tombow MONO Zero et le stylo gel blanc Uni-ball Signo pour travailler les détails et les rehauts lumineux.</li>
        <li><strong>Correction et ajustement</strong> avec la gomme Staedtler Mars Plastic, la gomme mie de pain et le taille-crayon Faber-Castell.</li>
        <li><strong>Renforcement des contrastes</strong> avec le crayon noir Faber-Castell Polychromos pour accentuer les ombres profondes.</li>
        <li><strong>Protection et conservation</strong> avec le fixatif Pébéo pour limiter les risques de frottement et préserver les dessins.</li>
      </ul>
      <p>Un coffret complet et soigneusement sélectionné, destiné aux débutants, aux étudiants en beaux-arts et aux artistes confirmés souhaitant perfectionner leur technique de dessin académique, réaliste et hyperréaliste.</p>
    </>,
  },
  'pack-dessin-classique': {
    title: 'Pack de Dessin', edition: 'Classique',
    content: <>
      <p>Le <strong>Pack de Dessin Classique de COLORIA</strong> rassemble les outils essentiels pour découvrir et pratiquer le dessin au graphite, le dessin académique et le dessin réaliste.</p>
      <p>Développez votre maîtrise du trait, explorez les nuances de gris et apprenez à travailler les ombres, les lumières et les volumes avec précision.</p>
      <ul>
        <li><strong>Support de dessin</strong> avec le bloc Fabriano Accademia A4 de 120 g/m², spécialement adapté aux techniques sèches.</li>
        <li><strong>Dessin et ombrage</strong> avec les 12 crayons graphite Staedtler Mars Lumograph de différentes duretés pour réaliser des tracés précis et des dégradés variés.</li>
        <li><strong>Estompage et modelé</strong> avec les estompes et le pinceau pour créer des transitions douces et harmonieuses.</li>
        <li><strong>Précision et rehauts lumineux</strong> avec la gomme Tombow MONO Zero et le stylo gel blanc Uni-ball Signo pour affiner les détails et travailler les effets de lumière.</li>
        <li><strong>Correction et entretien</strong> avec la gomme Staedtler Mars Plastic, la gomme mie de pain et le taille-crayon Faber-Castell.</li>
        <li><strong>Renforcement des contrastes</strong> avec le crayon noir Faber-Castell Polychromos pour intensifier les ombres et donner davantage de profondeur aux dessins.</li>
      </ul>
      <p>Un pack soigneusement sélectionné, idéal pour les débutants, les étudiants en beaux-arts et les passionnés souhaitant acquérir les bases du dessin académique et perfectionner leur technique artistique.</p>
    </>,
  },
  'pack-pouring-classique': {
    title: 'Pack Pouring', edition: 'Classique',
    content: <>
      <p>Le <strong>Pack Pouring Classique de COLORIA</strong> réunit les matériaux essentiels pour découvrir et pratiquer l’art du pouring acrylique, de la préparation du support jusqu’aux finitions artistiques.</p>
      <p>Explorez la fluidité des couleurs, réalisez des effets marbrés, créez des cellules et enrichissez vos compositions avec des textures en relief et des nuances métalliques.</p>
      <ul>
        <li><strong>Préparation du support</strong> avec le gesso acrylique pour obtenir une surface uniforme et adaptée à la peinture.</li>
        <li><strong>Création des effets de coulée</strong> avec les peintures acryliques et le médium de pouring pour obtenir des compositions fluides et harmonieuses.</li>
        <li><strong>Formation des cellules</strong> grâce à l’huile de silicone, permettant de réaliser des effets visuels organiques.</li>
        <li><strong>Travail de la matière et du relief</strong> avec la poudre de structure, le sable et les pinceaux.</li>
        <li><strong>Effets métalliques</strong> avec les pigments en poudre de bronze et la peinture métallisée.</li>
        <li><strong>Protection et finitions</strong> avec un vernis acrylique brillant pour préserver et valoriser vos créations après séchage.</li>
      </ul>
      <p>Un pack soigneusement sélectionné, idéal pour les débutants et les passionnés d’art abstrait souhaitant explorer les techniques du pouring et développer leur créativité.</p>
    </>,
  },
  'pack-abstrait-premium': {
    title: 'Pack Abstrait', edition: 'Premium',
    content: <>
      <p>Le <strong>Pack Abstrait Premium de COLORIA</strong> réunit une sélection de matériaux et d’outils artistiques pour explorer les techniques de l’art abstrait moderne et contemporain, de la préparation du support aux finitions décoratives.</p>
      <p>Libérez votre créativité en associant couleurs, textures, reliefs et effets métalliques pour réaliser des compositions abstraites élégantes et raffinées.</p>
      <ul>
        <li><strong>Préparation du support</strong> avec le gesso acrylique pour obtenir une surface uniforme et adaptée au travail pictural.</li>
        <li><strong>Création des compositions abstraites</strong> avec les peintures acryliques, permettant d’explorer les contrastes, les harmonies chromatiques et les différentes techniques picturales.</li>
        <li><strong>Travail de la matière et du relief</strong> avec la poudre de structure lisse et le sable de silice pour créer des textures variées.</li>
        <li><strong>Techniques d’application et de structuration</strong> avec les couteaux à peindre, les pinceaux et la spatule crantée pour réaliser des effets de matière et des motifs texturés.</li>
        <li><strong>Effets métalliques et dorure</strong> avec la peinture métallisée dorée, les feuilles dorées et la mixtion, pour apporter luminosité, élégance et raffinement aux compositions.</li>
      </ul>
      <p>Un coffret complet, conçu pour les artistes débutants et confirmés souhaitant approfondir leur pratique de l’art abstrait et réaliser des œuvres contemporaines associant matière, couleur et relief.</p>
    </>,
  },
  'pack-abstrait-classique': {
    title: 'Pack Abstrait', edition: 'Classique',
    content: <>
      <p>Le <strong>Pack Abstrait Classique de COLORIA</strong> rassemble les matériaux et les outils essentiels pour découvrir et pratiquer l’art abstrait moderne et contemporain.</p>
      <p>Explorez les harmonies de couleurs, les jeux de matière et les effets de relief pour réaliser des compositions artistiques originales et élégantes.</p>
      <ul>
        <li><strong>Préparation du support</strong> avec le gesso acrylique pour obtenir une surface uniforme et adaptée à la peinture.</li>
        <li><strong>Création des compositions abstraites</strong> avec les peintures acryliques pour explorer les contrastes, les nuances et les harmonies chromatiques.</li>
        <li><strong>Travail de la matière et du relief</strong> avec la poudre de structure lisse et le sable de silice pour créer différentes textures artistiques.</li>
        <li><strong>Techniques d’application et de structuration</strong> avec les couteaux à peindre, les pinceaux et la spatule crantée pour réaliser des motifs et des effets de matière.</li>
        <li><strong>Finitions décoratives</strong> avec la peinture métallisée dorée pour apporter luminosité et raffinement aux compositions.</li>
      </ul>
      <p>Un pack soigneusement sélectionné, idéal pour s’initier à l’art abstrait, développer sa créativité et maîtriser les techniques fondamentales de la peinture texturée et décorative.</p>
    </>,
  },
  'pack-andalous': {
    title: 'Pack Pouring', edition: 'Premium',
    content: <>
      <p>Le <strong>Pack Pouring Premium de COLORIA</strong> réunit le matériel pour réaliser vos tableaux en pouring acrylique, de la préparation du support aux finitions. Jouez avec les coulées de couleur pour créer des effets marbrés, donnez du relief à vos compositions et soulignez certains motifs d’une touche dorée.</p>
      <ul>
        <li><strong>Préparation du support</strong> avec le gesso pour obtenir une surface uniforme.</li>
        <li><strong>Création des effets de coulée</strong> avec les peintures acryliques pour composer des marbrures et des contrastes.</li>
        <li><strong>Travail de la matière</strong> avec la poudre de structure lisse, les couteaux à peindre et les pinceaux.</li>
        <li><strong>Finitions</strong> avec des accents dorés et un vernis pour protéger l’œuvre après séchage.</li>
      </ul>
      <p>Un coffret complet pour découvrir le pouring art ou enrichir votre pratique en associant couleur, texture et relief.</p>
    </>,
  },
};

function PackDescription({ product }: { product: Product }) {
  const description = packDescriptions[product.slug];
  if (!description) return null;
  const { price } = product;
  const priceText = price === null ? priceLabel(price) : `${new Intl.NumberFormat('fr-FR').format(price)} MAD`;
  return <section className="pack-description" aria-labelledby="pack-description-title">
    <h2 id="pack-description-title">{description.title} <em>(Pack {description.edition})</em></h2>
    {description.content}
    <p className="pouring-price"><strong>{priceText} · Livraison gratuite</strong></p>
  </section>;
}

function ProductPresentation({ product: initial }: { product: Product }) {
  const { products } = useStore();
  const [edition, setEdition] = useState(initial.slug);
  const family = packFamily(initial);
  const options = family ? products.filter(item => packFamily(item) === family) : [];
  const product = options.find(item => item.slug === edition) ?? initial;
  const [selectedVariation, setVariation] = useState('');
  const variation = product.variations.includes(selectedVariation) ? selectedVariation : product.variations[0] ?? '';
  const category = categoryFor(product.category)!;
  const isPack = product.category === "packs-coloria";
  const related = catalogItems(products.filter(item => item.id !== product.id && !options.includes(item))).sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category)).slice(0, 4);
  const specs = <dl>{Object.entries(product.specifications).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>;
  return <div className={isPack ? 'wrap detail-page drawing-pack' : 'wrap detail-page'}>
    <PageMeta product={product} />
    <nav className="breadcrumbs" aria-label="Fil d’Ariane"><Link to="/boutique">Boutique</Link><span>/</span><Link to={categoryUrl(category.slug)}>{category.name}</Link><span>/</span><span aria-current="page">{product.name}</span></nav>
    <section className="product-detail">
      <ProductGallery key={product.slug} product={product} />
      <div className="detail-copy">
        <Link className="small-label ruled" to={categoryUrl(category.slug)}>{category.name}</Link>
        <h1 className={product.slug === 'pack-andalous' ? 'compact-pack-title' : undefined}>{family?.name ?? product.name}</h1>
        {options.length > 0 && <fieldset className="edition-picker">
          <legend>Choisissez votre édition</legend>
          <div className="variants drawing-editions">{options.map(item =>
            <label key={item.slug}>
              <input type="radio" name="edition" checked={item.slug === product.slug} onChange={() => setEdition(item.slug)} />
              <span>{item.slug === family?.premium ? 'Premium' : 'Classique'} <strong>{priceLabel(item.price)}</strong></span>
            </label>
          )}</div>
        </fieldset>}
        <p className="detail-price">{priceLabel(product.price, product.priceUnit)}{isPack && <span className="pack-shipping">Livraison gratuite</span>}</p>
        {!isPack && <p>{product.description}</p>}
        {product.variations.length > 0 && <fieldset><legend>Variantes</legend><div className="variants">{product.variations.map(option => <label key={option}><input type="radio" name="variation" value={option} checked={variation === option} onChange={() => setVariation(option)} /><span>{option}</span></label>)}</div></fieldset>}
        {!isPack && <div className="detail-actions"><ProductOrderAction product={product} variation={variation} /><WhatsApp product={product.name} variation={variation} /></div>}
        {product.demo && <p className="demo-note">Référence, visuels et tarif de démonstration.</p>}
        {isPack
          ? <section className="pack-specs"><h2>Informations sur le produit</h2>{specs}</section>
          : <details open><summary>Informations sur le produit</summary>{specs}</details>}
      </div>
      {isPack && <PackCheckout key={`checkout-${product.slug}`} product={product} variation={variation} />}
    </section>
    {isPack && <PackDescription product={product} />}
    <section className="section related"><div className="section-header"><h2>À explorer <em>aussi.</em></h2><Link className="text-link" to="/boutique">Retour au catalogue <ArrowRight size={16} /></Link></div><ProductGrid items={related} /></section>
  </div>;
}

export function ProductPage() {
  const { products, loading } = useStore();
  const { slug } = useParams();
  const product = products.find(item => item.slug === slug);
  if (!product && loading) return <section className="wrap information-page" role="status">Chargement de l’article…</section>;
  return product ? <ProductPresentation key={product.slug} product={product} /> : <NotFound />;
}

export function NotFound() {
  return <section className="wrap information-page"><PageMeta /><h1>Page introuvable.</h1><p>Retrouvez nos collections et produits dans la boutique.</p><Link className="button button-wine" to="/boutique"><ArrowLeft size={17} /> Aller à la boutique</Link></section>;
}

export function LegalPage({ privacy = false }: { privacy?: boolean }) {
  const { settings } = useStore();
  const title = privacy ? 'Confidentialité' : 'Mentions légales';
  return <section className="wrap information-page">
    <PageMeta />
    <h1>{title}</h1>
    {privacy ? <><p>La recherche et les filtres s’exécutent dans votre navigateur. Seuls les articles, les variantes et les quantités du panier sont conservés dans le navigateur. Lorsque vous cliquez sur « Confirmer la commande », COLORIA enregistre la demande et vos coordonnées pour traiter la commande. Si vous continuez sur WhatsApp, ces informations sont ajoutées au message que vous pouvez envoyer à COLORIA. WhatsApp et Instagram appliquent leurs propres politiques.</p><p>Si vous laissez un avis, COLORIA conserve votre prénom, votre note et votre commentaire. Ces informations sont visibles sur le site après modération.</p><p>Pour demander l’accès, la rectification ou la suppression de vos données, contactez COLORIA via le lien ci-dessous.</p></> : <><p>COLORIA · {settings.location}. Vente de matériel de beaux-arts. Les prix sont indiqués en dirhams marocains.</p><p>Hébergement du site et des données de commande par Cloudflare, Inc.</p></>}
    <p><WhatsApp /></p>
    <Link className="text-link" to="/"><ArrowLeft size={17} /> Retour à l’accueil</Link>
  </section>;
}
