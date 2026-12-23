import { categories, categoryFor, categoryImage, type Product } from './data';

export const site = 'https://coloriastudio.ma';
// Keep database, cart and order identifiers stable across public URL changes.
const aliases = new Map([
  ['mont-marte-palette-en-bois', 'mont-marte-palette-transparente'],
  ['pack-andalous', 'pack-pouring-premium'],
]);
const internal = new Map([...aliases].map(([key, value]) => [value, key]));
export const productKey = (slug: string) => internal.get(slug) ?? slug;
export const productUrl = (slug: string) => '/produit/' + (aliases.get(slug) ?? slug);

const pages = [
  { path: '/', title: 'Matériel de beaux-arts au Maroc | COLORIA Tanger', description: 'Découvrez COLORIA à Tanger : peinture acrylique et à l’huile, crayons, pinceaux et packs de dessin. Livraison partout au Maroc.', image: '/images/hero-oil.webp' },
  { path: '/boutique', title: 'Boutique de peinture et dessin au Maroc | COLORIA', description: 'Choisissez vos peintures, crayons et accessoires de beaux-arts chez COLORIA. Comparez les prix en dirhams et commandez en ligne au Maroc.' },
  ...categories.map(c => ({
    path: '/collection/' + c.slug, image: categoryImage(c.slug),
    title: c.slug === 'packs-coloria' ? 'Packs de dessin et de peinture au Maroc | COLORIA' : c.name + ' au Maroc | COLORIA',
    description: c.slug === 'packs-coloria' ? 'Comparez les packs Classique et Premium de dessin, acrylique, huile, pouring et art abstrait. Livraison gratuite au Maroc et paiement à la livraison.' : c.intro + ' Commandez chez COLORIA à Tanger, livraison au Maroc.',
  })),
  { path: '/mentions-legales', title: 'Mentions légales | COLORIA', description: 'Mentions légales de la boutique COLORIA à Tanger.' },
  { path: '/confidentialite', title: 'Confidentialité | COLORIA', description: 'Informations sur les données de navigation et de commande chez COLORIA.' },
];

export function routes(products: Product[]) {
  return [...pages.map(page => ({ path: page.path, product: undefined })),
    ...products.map(product => ({ path: productUrl(product.slug), product }))];
}

function escape(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export function sitemap(products: Product[], origin = site) {
  const urls = routes(products).filter(({ product }) => !product?.demo)
    .map(({ path, product }) => {
      const cover = product?.images[0]?.src;
      const image = cover ? `<image:image><image:loc>${escape(new URL(cover, origin).href)}</image:loc></image:image>` : '';
      return `<url><loc>${escape(origin + path)}</loc>${image}</url>`;
    });
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' + urls.join('\n') + '\n</urlset>';
}

export function seoHead(path: string, product?: Product, origin = site) {
  const page = pages.find(p => p.path === path);
  const indexable = !product?.demo && !!(page || product);
  const url = origin + (product ? productUrl(product.slug) : path);
  const name = product?.slug === 'pack-andalous' ? 'Pack Pouring Premium' : product?.name;
  const title = product ? name + ' au Maroc | COLORIA' : page?.title ?? 'Page introuvable | COLORIA';
  const pack = product?.category === 'packs-coloria';
  const price = product?.price == null ? 'Prix sur demande' : product.price + ' MAD' + (product.priceUnit ? ' / ' + product.priceUnit : '');
  const lead = product ? `${name} · ${price}. ${pack ? 'Livraison gratuite au Maroc. Paiement à la livraison. ' : ''}` : '';
  const summary = lead + (product?.description ?? '');
  const description = product ? (summary.length > 160 ? summary.slice(0, 157).replace(/\s+\S*$/, '') + '…' : summary)
    : page?.description ?? 'Cette page est introuvable.';
  const image = new URL(product?.images[0]?.src ?? page?.image ?? '/images/hero-oil.webp', origin).href;
  const graph: object[] = [];
  const store = { '@type': 'OnlineStore', '@id': origin + '/#store', name: 'COLORIA', url: origin + '/', areaServed: 'MA', logo: origin + '/favicon.svg' };
  if (path === '/') graph.push(store, { '@type': 'WebSite', name: 'COLORIA', url, inLanguage: 'fr-MA', publisher: { '@id': store['@id'] } });
  const category = categoryFor(product?.category ?? path.split('/')[2]);
  if (product && indexable) {
    graph.push({
      '@type': 'Product', name, url, image: [image], description: product.description, category: category?.name,
      brand: product.specifications.Marque ? { '@type': 'Brand', name: product.specifications.Marque } : undefined,
      offers: product.price === null ? undefined : {
        '@type': 'Offer', url, priceCurrency: 'MAD', price: product.price, seller: store,
        shippingDetails: pack ? {
          '@type': 'OfferShippingDetails',
          shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'MA' },
          shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'MAD' },
        } : undefined,
      },
    });
  }
  if (indexable && (product || path.startsWith('/collection/'))) {
    const trail = [['Accueil', origin + '/'], ['Boutique', origin + '/boutique']];
    if (category) trail.push([category.name, origin + '/collection/' + category.slug]);
    if (name) trail.push([name, url]);
    graph.push({ '@type': 'BreadcrumbList', itemListElement: trail.map(([label, item], i) => ({
      '@type': 'ListItem', position: i + 1, name: label, item,
    })) });
  }
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c');
  return [
    `<title data-seo>${escape(title)}</title>`,
    `<meta data-seo name="description" content="${escape(description)}">`,
    `<meta data-seo name="robots" content="${indexable ? 'index,follow,max-image-preview:large' : 'noindex'}">`,
    indexable ? `<link data-seo rel="canonical" href="${escape(url)}">` : '',
    ...Object.entries({ title, description, url, image, 'image:alt': product?.images[0]?.alt || title, type: product ? 'product' : 'website', locale: 'fr_MA' })
      .map(([key, value]) => `<meta data-seo property="og:${key}" content="${escape(value)}">`),
    '<meta data-seo name="twitter:card" content="summary_large_image">',
    graph.length ? `<script data-seo type="application/ld+json">${json}</script>` : '',
  ].join('\n');
}

// Admin-created products have no prebuilt HTML. React replaces this initial view on startup.
export function productPreview(product: Product) {
  const category = categoryFor(product.category);
  const amount = product.price === null ? 'Prix sur demande' : product.price + ' MAD';
  const photo = product.images[0];
  return `<main class="wrap detail-page">
    <a href="/boutique">Boutique</a>
    ${category ? ` / <a href="/collection/${category.slug}">${escape(category.name)}</a>` : ''}
    <section class="product-detail">
      ${photo ? `<img class="detail-main-image detail-poster" src="${escape(photo.src)}" alt="${escape(photo.alt || product.name)}">` : ''}
      <div class="detail-copy"><h1>${escape(product.name)}</h1>
        <p class="detail-price">${amount}</p><p>${escape(product.description)}</p>
      </div>
    </section>
  </main>`;
}
