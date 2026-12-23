import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const xml = readFileSync('dist/sitemap.xml', 'utf8');
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const titles = new Set();
assert(urls.length && new Set(urls).size === urls.length);
for (const url of urls) {
  const path = new URL(url).pathname;
  const html = readFileSync('dist' + path + '/index.html', 'utf8');
  assert.equal(html.match(/rel="canonical" href="([^"]+)"/)?.[1], url);
  assert(!html.includes('content="noindex'));
  const title = html.match(/<title data-seo>([^<]+)<\/title>/)?.[1];
  assert(title && !titles.has(title), path);
  titles.add(title);
  assert(html.includes('property="og:url" content="' + url + '"'));
  if (!path.startsWith('/produit/')) continue;
  const graph = JSON.parse(html.match(/type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph'];
  const product = graph.find(item => item['@type'] === 'Product');
  assert.equal(product.url, url);
  assert(xml.includes('<image:loc>' + product.image[0] + '</image:loc>'));
  assert(existsSync('dist' + new URL(product.image[0]).pathname));
  if (product.offers) assert.equal(product.offers.priceCurrency, 'MAD');
  if (path.startsWith('/produit/pack-')) {
    assert.equal(product.offers.shippingDetails.shippingRate.value, 0);
    const edition = path.endsWith('-premium') ? '-classique' : '-premium';
    assert(html.includes('href="' + path.replace(/-(premium|classique)$/, edition) + '"'), path);
  }
}
console.log(urls.length, 'canonical pages checked');
