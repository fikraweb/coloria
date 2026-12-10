import { useStore } from './store';
import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Diamond, Heart, Layers3, Palette, PencilRuler, Sparkles, Star, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { categories, categoryFor, categoryImage, priceLabel, type Product } from './data';
import { categoryUrl, PageMeta, productUrl } from './layout';
import { ProductOrderAction } from './cart';
import { CustomerReviews } from './reviews';

export function ProductGrid({ items }: { items: Product[] }) {
  return <ul className="product-grid">{items.map(product => <li key={product.id} className="product-card">
    <Link className="product-card-link" to={productUrl(product.slug)}>
      <div className={product.demo ? "product-visual" : "product-visual product-poster"}><img src={product.images[0].src} alt={product.images[0].alt} loading="lazy" />{product.badge && <span className="product-badge">{product.badge}</span>}</div>
      <div className="product-info">
        <span className="small-label">{categoryFor(product.category)?.name}</span>
        <h3>{product.name}</h3>
        <span className="product-price">{priceLabel(product.price, product.priceUnit)}</span>
        <ArrowUpRight size={17} aria-hidden="true" />
      </div>
    </Link>
    <ProductOrderAction product={product} variation={product.variations[0]} />
  </li>)}</ul>;
}

const slides = [
  { id: 'atelier', name: 'L’atelier', image: '/images/hero-atelier.webp', alt: 'Pinceaux, peintures et carnet illustré dans un atelier' },
  { id: 'pigments', name: 'Les pigments', image: '/images/hero-tanger.webp', alt: 'Pigment bleu outremer sur un papier d’atelier' },
  { id: 'geste', name: 'Le geste', image: '/images/hero-gesture.webp', alt: 'Un pinceau trace un arc rouge sur la toile' },
  { id: 'aquarelle', name: 'L’aquarelle', image: '/images/hero.webp', alt: 'Palette d’aquarelles, pinceaux et papier texturé' },
] as const;

function Hero() {
  const [slide, setSlide] = useState<(typeof slides)[number]>(slides[0]);
  return <section className="hero" aria-labelledby="hero-title" data-slide={slide.id}>
    <div className="hero-art">
      <img key={slide.id} src={slide.image} alt={slide.alt} fetchPriority={slide.id === 'atelier' ? 'high' : 'auto'} />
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
    <div className="slide-controls" role="group" aria-label="Visuels de l’atelier">
      {slides.map(item => <button type="button" key={item.id} aria-label={item.name} aria-pressed={slide.id === item.id} onClick={() => setSlide(item)} />)}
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
    <PageMeta title="COLORIA — La boutique des artistes" description="COLORIA, boutique de Beaux-Arts à Tanger. Matériel artistique, coffrets exclusifs et livraison partout au Maroc." image="/images/hero-atelier.webp" />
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
