import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer } from 'vite';

const dist = resolve('dist');
const template = await readFile(resolve(dist, 'index.html'), 'utf8');

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });

try {
  const { site, sitemap, seoHead } = await server.ssrLoadModule('/src/seo.ts');
  const { products } = await server.ssrLoadModule('/src/data.ts');
  const origin = new URL(process.env.COLORIA_SITE_URL || site).origin;
  await writeFile(resolve(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
  await writeFile(resolve(dist, 'sitemap.xml'), sitemap(products, origin));
  const { renderPages } = await server.ssrLoadModule('/src/prerender.tsx');
  for (const { path, head, markup } of renderPages(origin)) {
    const directory = resolve(dist, '.' + path);
    await mkdir(directory, { recursive: true });
    const html = template
      .replace(/<!-- page-meta-start -->[\s\S]*?<!-- page-meta-end -->/, () => head)
      .replace('<div id="root"></div>', () => `<div id="root" data-path="${path}">${markup}</div>`);
    await writeFile(resolve(directory, 'index.html'), html);
    if (path !== '/') await writeFile(directory + '.html', html);
  }
  await writeFile(resolve(dist, '404.html'), template.replace(/<!-- page-meta-start -->[\s\S]*?<!-- page-meta-end -->/,
    () => '<!-- page-meta-start -->' + seoHead('/404', undefined, origin) + '<!-- page-meta-end -->'));
} finally {
  await server.close();
}
