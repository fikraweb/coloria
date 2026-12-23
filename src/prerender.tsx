import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { products } from './data';
import { routes, seoHead } from './seo';
import { StoreRoutes } from './routes';

export function renderPages(origin: string) {
  return routes(products).map(({ path, product }) => ({
    path,
    head: seoHead(path, product, origin),
    markup: renderToString(<StaticRouter location={path}><StoreRoutes /></StaticRouter>),
  }));
}
