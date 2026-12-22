import { useStore } from './store';
import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Diamond, Heart, Layers3, Palette, Pause, PencilRuler, Play, Sparkles, Star, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { catalogItems, packFamily, categories, categoryFor, categoryImage, priceLabel, type Product } from './data';
import { categoryUrl, PageMeta, productUrl } from './layout';
import { ProductOrderAction } from './cart';
import { CustomerReviews } from './reviews';

export function ProductGrid({ items }: { items: Product[] }) {
  const { products } = useStore();
  return <ul className="product-grid">{catalogItems(items).map(item => {
    const family = packFamily(item);
    const editions = family ? products.filter(option => packFamily(option) === family) : [];
    const product = editions.find(option => option.slug === family?.premium) ?? item;
    return <li key={product.id} className={family ? "product-card drawing-card" : "product-card"}>
    <Link className="product-card-link" to={productUrl(product.slug)}>
      <div className={product.demo ? "product-visual" : "product-visual product-poster"}><img src={product.images[0].src} alt={product.images[0].alt} loading="lazy" />{family ? <span className="product-badge">{editions.length} édition{editions.length > 1 && "s"}</span> : product.badge && <span className="product-badge">{product.badge}</span>}</div>
      <div className="product-info">
        <span className="small-label">{categoryFor(product.category)?.name}</span>
        <h3 className={product.slug === 'pack-andalous' ? 'compact-pack-title' : undefined}>{family?.name ?? product.name}</h3>
        {product.category === 'packs-coloria'
          ? <span className="pack-shipping"><Truck size={16} aria-hidden="true" /> Livraison gratuite</span>
          : <span className="product-price">{priceLabel(product.price, product.priceUnit)}</span>}
        <ArrowUpRight size={17} aria-hidden="true" />
      </div>
    </Link>
    {family
      ? <Link className="button button-wine add-cart" to={productUrl(product.slug)}>Choisir mon pack</Link>
      : <ProductOrderAction product={product} variation={product.variations[0]} />}
  </li>;
  })}</ul>;
}

const slides = [
  { id: 'huile', name: 'Peinture à l’huile', image: '/images/hero-oil.webp', alt: 'Nature morte marocaine peinte à l’huile, avec tubes, palette, couteau et pinceau' },
  { id: 'graphite', name: 'Portrait au graphite', image: '/images/hero-graphite.webp', alt: 'Portrait de profil au graphite dans un carnet, avec crayons, gomme et taille-crayon' },
  { id: 'aquarelle', name: 'Paysage à l’aquarelle', image: '/images/hero-watercolor.webp', alt: 'Paysage de l’Atlas à l’aquarelle, avec palette, pinceaux et verre d’eau' },
  { id: 'fusain', name: 'Portrait hyperréaliste au fusain', image: '/images/hero-charcoal.webp', alt: 'Portrait hyperréaliste au fusain, avec bâtons de fusain, estompe et gomme' },
] as const;

function Hero() {
  const [{ active, previous }, setFrame] = useState({ active: 0, previous: null as number | null });
  const [playing, setPlaying] = useState(true);
  const slide = slides[active];

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setPlaying(!motion.matches);
    syncMotion();
    motion.addEventListener('change', syncMotion);
    for (const item of slides.slice(1)) {
      const image = new Image();
      image.src = item.image;
    }
    return () => motion.removeEventListener('change', syncMotion);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setFrame({ active: (active + 1) % slides.length, previous: active }), 2000);
    return () => window.clearTimeout(timer);
  }, [active, playing]);

  return <section className="hero" aria-labelledby="hero-title" data-slide={slide.id}>
    <div className="hero-art">
      {previous !== null && <div key={`previous-${previous}`} className="hero-frame hero-frame-out" aria-hidden="true">
        <img src={slides[previous].image} alt="" />
      </div>}
      <div key={slide.id} className={`hero-frame${previous === null ? '' : ' hero-frame-in'}`}>
        <img src={slide.image} alt={slide.alt} fetchPriority={previous === null ? 'high' : 'auto'} />
      </div>
    </div>
    <div className="hero-copy wrap">
      <p className="small-label ruled">COLORIA · L’Art de Créer</p>
      <h1 id="hero-title">Tout commence<br />par une <em>couleur.</em></h1>
      <p className="hero-intro">Découvrez une sélection de matériel artistique pensée pour donner vie à vos inspirations.</p>
      <div className="hero-actions">
        <Link className="button hero-primary" to="/boutique">Découvrir la boutique <ArrowRight size={17} /></Link>
        <Link className="button hero-secondary" to="/#collections">Explorer les collections <ArrowRight size={17} /></Link>
      </div>
    </div>
    <div className="slide-controls" role="group" aria-label="Techniques artistiques">
      {slides.map((item, index) => <button className="slide-dot" type="button" key={item.id} title={item.name} aria-label={item.name} aria-pressed={active === index} onClick={() => { if (index !== active) setFrame({ active: index, previous: active }); }} />)}
      <button className="slide-toggle" type="button" aria-label={playing ? 'Mettre le diaporama en pause' : 'Relancer le diaporama'} onClick={() => setPlaying(!playing)}>
        {playing ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
      </button>
    </div>
  </section>;
}

const categoryLabels = [
  ['Packs', 'COLORIA'], ['Dessin', 'au crayon'], ['Dessin', 'au fusain'], ['Peinture', 'acrylique'],
  ['Peinture', 'à l’huile'], ['Gouache'], ['Aquarelle'], ['Pinceaux'],
];

function Collections() {
  return <section className="collections" id="collections" aria-labelledby="collections-title">
    <h2 id="collections-title">Nos catégories</h2>
    <div className="category-grid">{categories.map((category, index) => <Link key={category.slug} className="category-card" to={categoryUrl(category.slug)}>
      <div className="category-visual"><img src={categoryImage(category.slug)} alt="" /></div>
      <div className="category-caption"><h3>{categoryLabels[index].map(line => <span key={line}>{line}</span>)}</h3><ArrowRight size={14} aria-hidden="true" /></div>
    </Link>)}</div>
  </section>;
}

function ServiceStrip() {
  return <div className="hero-service"><ul className="wrap" aria-label="La boutique COLORIA">
    <li><Diamond size={35} aria-hidden="true" /><span>Qualité artistique<br />au rendez-vous</span></li>
    <li><Star size={35} aria-hidden="true" /><span>Une sélection<br />pour tous les niveaux</span></li>
    <li><Truck size={35} aria-hidden="true" /><span>Livraison partout<br />au Maroc</span></li>
    <li><Heart size={35} aria-hidden="true" /><span>Un univers créatif<br />à découvrir</span></li>
  </ul></div>;
}

export function Home() {
  const { products } = useStore();
  const packProducts = products.filter(product => product.category === 'packs-coloria');
  return <>
    <PageMeta title="COLORIA — La boutique des artistes" description="COLORIA, boutique de Beaux-Arts à Tanger. Matériel artistique, coffrets exclusifs et livraison partout au Maroc." image={slides[0].image} />
    <Hero />
    <Collections />
    <ServiceStrip />
    <section className="editorial wrap section" id="inspirations">
      <img src="/images/editorial.webp" alt="Une main mélange des pigments à l’aide d’un couteau à peindre" loading="lazy" />
      <div className="editorial-copy"><p className="small-label ruled">De Tanger, l’excellence des Beaux-Arts</p><h2>L’art de choisir <em>ses couleurs.</em></h2><p>Découvrez notre matériel d’exception et nos coffrets exclusifs, sélectionnés à Tanger pour donner forme à vos idées.</p><Link to={categoryUrl('aquarelle')} className="text-link">Découvrir l’aquarelle <ArrowUpRight size={16} /></Link></div>
    </section>
    <section className="featured section"><div className="wrap">
      <div className="section-header"><div><p className="small-label ruled">La sélection COLORIA</p><h2>Les essentiels <em>de l’atelier.</em></h2></div><Link className="text-link" to="/boutique">Tous les produits <ArrowUpRight size={16} /></Link></div>
      <ProductGrid items={products.filter(product => product.featured)} />
      <p className="demo-note">Certaines références et certains prix sont présentés à titre indicatif.</p>
    </div></section>
    <section className="packs section"><div className="wrap packs-grid">
      <div><p className="small-label ruled">Packs COLORIA</p><h2>Un atelier <em>à ouvrir.</em></h2><p>Des coffrets pour réunir les premiers outils, découvrir un nouveau médium ou transmettre le plaisir de créer.</p><Link className="button button-light" to={categoryUrl('packs-coloria')}>Explorer les packs <ArrowRight size={17} /></Link></div>
      <ProductGrid items={packProducts} />
    </div></section>
    <CustomerReviews />
    <section className="experience section wrap" id="a-propos" aria-labelledby="experience-title">
      <h2 id="experience-title">Le plaisir <em>de créer.</em></h2>
      <div className="experience-grid">
        <div><PencilRuler /><h3>Des matières à explorer</h3><p>Papiers, pigments et outils choisis pour la qualité du geste.</p></div>
        <div><Layers3 /><h3>À chaque pratique</h3><p>Des premiers essais aux habitudes d’un atelier confirmé.</p></div>
        <div><Palette /><h3>La liberté d’essayer</h3><p>Des techniques à découvrir et des couleurs à mélanger.</p></div>
        <div><Sparkles /><h3>Une sélection soignée</h3><p>Des essentiels réunis pour dessiner et peindre à votre façon.</p></div>
      </div>
    </section>
  </>;
}
