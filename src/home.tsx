import { ArrowDown, ArrowRight, ArrowUpRight, Layers3, Palette, PencilRuler, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { categories, categoryFor, categoryImage, priceLabel, products, type Product } from './data';
import { categoryUrl, PageMeta, productUrl } from './layout';

export function ProductGrid({ items }: { items: Product[] }) {
  return <ul className="product-grid">{items.map(product => <li key={product.id}>
    <Link className="product-card" to={productUrl(product.slug)}>
      <div className="product-visual"><img src={product.images[0].src} alt={product.images[0].alt} loading="lazy" />{product.badge && <span className="product-badge">{product.badge}</span>}</div>
      <div className="product-info"><span className="small-label">{categoryFor(product.category)?.name}</span><span className="product-price">{priceLabel(product.price)}</span><h3>{product.name}</h3><ArrowUpRight size={17} /></div>
    </Link>
  </li>)}</ul>;
}

function Hero() {
  return <section className="hero wrap">
    <div className="hero-copy">
      <div className="small-label ruled">La boutique des artistes</div>
      <h1>Tout commence<br />par une <em>couleur.</em></h1>
      <p>Découvrez une sélection de matériel artistique pensée pour donner vie à vos inspirations.</p>
      <div className="hero-actions">
        <Link className="button button-wine" to="/boutique">Découvrir la boutique <ArrowUpRight size={17} /></Link>
        <Link className="text-link" to="/#collections">Explorer les collections <ArrowDown size={15} /></Link>
      </div>
    </div>
    <figure className="hero-art">
      <img src="/images/hero.webp" alt="Palette de couleurs, pinceaux et papier dans la lumière d’un atelier" fetchPriority="high" />
      <figcaption><span>COLORIA</span><span>Dans l’atelier</span></figcaption>
    </figure>
  </section>;
}

function Collections() {
  return <section className="collections section wrap" id="collections">
    <div className="section-header"><div><p className="small-label ruled">Le matériel artistique</p><h2>Les <em>collections.</em></h2></div><Link className="text-link" to="/boutique">Voir tout le catalogue <ArrowUpRight size={16} /></Link></div>
    <div className="category-grid">{categories.map(category => <Link key={category.slug} className="category-card" to={categoryUrl(category.slug)}>
      <div className="category-visual"><img src={categoryImage(category.slug)} alt={category.name} loading="lazy" /></div>
      <div className="category-caption"><h3>{category.name}</h3><ArrowUpRight size={19} /></div>
    </Link>)}</div>
  </section>;
}

export function Home() {
  return <>
    <PageMeta title="COLORIA — La boutique des artistes" description="Une boutique marocaine de matériel artistique. Découvrez les collections COLORIA de dessin, peinture, pinceaux et coffrets." />
    <Hero />
    <Collections />
    <section className="featured section"><div className="wrap">
      <div className="section-header"><div><p className="small-label ruled">La sélection COLORIA</p><h2>Les essentiels <em>de l’atelier.</em></h2></div><Link className="text-link" to="/boutique">Tous les produits <ArrowUpRight size={16} /></Link></div>
      <ProductGrid items={products.filter(product => product.featured)} />
      <p className="demo-note">Sélection de démonstration. Visuels, références et prix indicatifs.</p>
    </div></section>
    <section className="editorial wrap section">
      <img src="/images/editorial.webp" alt="Une main mélange des pigments à l’aide d’un couteau à peindre" loading="lazy" />
      <div className="editorial-copy"><p className="small-label ruled">L’univers COLORIA</p><h2>L’art de choisir <em>ses couleurs.</em></h2><p>Un lavis, une ligne de graphite, une touche de pigment. Chez COLORIA, nous choisissons des matières qui donnent envie de prendre le temps de regarder, de mélanger et d’essayer.</p><Link to={categoryUrl('aquarelle')} className="text-link">Découvrir l’aquarelle <ArrowUpRight size={16} /></Link></div>
    </section>
    <section className="packs section"><div className="wrap packs-grid">
      <div><p className="small-label ruled">Packs COLORIA</p><h2>Un atelier <em>à ouvrir.</em></h2><p>Des coffrets pour réunir les premiers outils, découvrir un nouveau médium ou transmettre le plaisir de créer.</p><Link className="button button-light" to={categoryUrl('packs-coloria')}>Explorer les packs <ArrowRight size={17} /></Link></div>
      <Link className="packs-photo" to={productUrl('coffret-latelier')}><img src={categoryImage('packs-coloria')} alt="Coffret L’Atelier avec un assortiment de matériel de dessin et de peinture" loading="lazy" /><span>Coffret L’Atelier <ArrowUpRight size={18} /></span></Link>
    </div></section>
    <section className="experience section wrap" aria-labelledby="experience-title">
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
