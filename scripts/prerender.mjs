import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer } from 'vite';

const dist = resolve('dist');
const template = await readFile(resolve(dist, 'index.html'), 'utf8');
const origin = process.env.COLORIA_SITE_URL;
if (origin) new URL(origin);
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });

try {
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
  await writeFile(resolve(dist, '404.html'), template.replace('<meta name="theme-color"', '<meta name="robots" content="noindex" /><meta name="theme-color"'));
} finally {
  await server.close();
}
