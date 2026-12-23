import { categories, categoryFor, categoryImage, type Product } from './data';

export const site = 'https://coloriastudio.ma';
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
    ...products.map(product => ({ path: '/produit/' + product.slug, product }))];
}

function escape(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export function sitemap(products: Product[], origin = site) {
  const urls = routes(products).filter(({ product }) => !product?.demo)
    .map(({ path }) => '<url><loc>' + escape(origin + path) + '</loc></url>');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>';
}

export function seoHead(path: string, product?: Product, origin = site) {
  const page = pages.find(p => p.path === path);
  const indexable = !product?.demo && !!(page || product);
  const url = origin + (product ? '/produit/' + product.slug : path);
  const name = product?.slug === 'pack-andalous' ? 'Pack Pouring Premium' : product?.name;
  const title = product ? name + ' au Maroc | COLORIA' : page?.title ?? 'Page introuvable | COLORIA';
  const description = product ? product.description + (product.category === 'packs-coloria' ? ' Livraison gratuite au Maroc.' : '') : page?.description ?? 'Cette page est introuvable.';
  const image = new URL(product?.images[0]?.src ?? page?.image ?? '/images/hero-oil.webp', origin).href;
  const graph: object[] = [];
  const store = { '@type': 'OnlineStore', '@id': origin + '/#store', name: 'COLORIA', url: origin + '/', areaServed: 'MA' };
  if (path === '/') graph.push(store, { '@type': 'WebSite', name: 'COLORIA', url });
  const category = categoryFor(product?.category ?? path.split('/')[2]);
  if (product && indexable) {
    graph.push({
      '@type': 'Product', name, url, image: [image], description: product.description, category: category?.name,
      offers: product.price === null ? undefined : {
        '@type': 'Offer', url, priceCurrency: 'MAD', price: product.price, seller: store,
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
    ...Object.entries({ title, description, url, image, type: product ? 'product' : 'website', locale: 'fr_MA' })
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
