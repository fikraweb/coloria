import { renderToString, renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { categories, categoryImage, products } from './data';
import { categoryUrl, productUrl } from './layout';
import { StoreRoutes } from './routes';

const pages = [
  { path: '/', title: 'COLORIA — La boutique des artistes', description: 'Une boutique marocaine de matériel artistique. Découvrez les collections COLORIA de dessin, peinture, pinceaux et coffrets.', image: '/images/hero-gesture.webp' },
  { path: '/boutique', title: 'La boutique — COLORIA', description: 'Explorez notre sélection de matériel de dessin, de peinture et d’outils pour l’atelier.' },
  ...categories.map(category => ({ path: categoryUrl(category.slug), title: `${category.name} — COLORIA`, description: category.intro, image: categoryImage(category.slug) })),
  ...products.map(product => ({ path: productUrl(product.slug), title: `${product.name} — COLORIA`, description: product.description, image: product.images[0].src, type: 'product' })),
  { path: '/mentions-legales', title: 'Mentions légales — COLORIA', description: 'Mentions légales du site vitrine COLORIA.' },
  { path: '/confidentialite', title: 'Confidentialité — COLORIA', description: 'Confidentialité du site vitrine COLORIA.' },
];

export function renderPages(origin?: string) {
  return pages.map(page => {
    const image = page.image ?? '/images/hero.webp';
    const head = renderToStaticMarkup(<>
      <title>{page.title}</title>
      <meta name="description" content={page.description} />
      <meta property="og:title" content={page.title} />
      <meta property="og:description" content={page.description} />
      <meta property="og:type" content={'type' in page ? page.type : 'website'} />
      <meta property="og:image" content={origin ? new URL(image, origin).href : image} />
      {origin && <meta property="og:url" content={new URL(page.path, origin).href} />}
    </>);
    return {
      path: page.path,
      head,
      markup: renderToString(<StaticRouter location={page.path}><StoreRoutes /></StaticRouter>),
    };
  });
}
