import { productKey, productUrl, productPreview, seoHead, sitemap } from '../src/seo';
import type { D1Database } from '@cloudflare/workers-types';
import { brand, mixtion, packProducts, products, sampleProducts, type Product } from '../src/data';
import { maxImageBytes, orderStatuses, type AdminReview, type Review, type StoreData, type StoreOrder } from '../src/store-types';
import { field, InputError, record, slugField, validateCustomer, validateProduct, validateSettings } from './validation';

interface Env {
  DB: D1Database;
  ASSETS: { fetch(request: Request): Promise<Response> };
  ADMIN_PASSWORD?: string;
}

const cookieName = 'coloria_admin';
const sessionDuration = 8 * 60 * 60;
const encoder = new TextEncoder();
const defaults = new Map([...products, ...sampleProducts].map(product => [product.slug, product]));
const json = (body: unknown, status = 200, headers?: HeadersInit) => {
  const responseHeaders = new Headers(headers);
  responseHeaders.set('Cache-Control', 'no-store');
  responseHeaders.set('X-Content-Type-Options', 'nosniff');
  return Response.json(body, { status, headers: responseHeaders });
};

const galleryCaptionMigrations = [
  {
    slug: 'pack-andalous',
    name: 'pack-andalous-labels-v2',
    previous: [
      [5, 'Assortiment de pinceaux Iris Gold'],
      [9, 'Gesso liquide'],
      [10, 'Drawing Gum'],
      [12, 'Pâte à modeler'],
      [14, 'Pot Eurotex Acuatex'],
    ],
  },
  {
    slug: 'pack-artiste',
    name: 'pack-artiste-labels-v1',
    previous: [
      [1, 'Bloc de papier à dessin'],
      [6, 'Stylo transparent'],
      [7, 'Outil de dessin blanc'],
    ],
  },
  {
    slug: 'pack-andalous',
    name: 'pack-andalous-labels-v3',
    previous: [[11, 'Peinture textile dorée']],
  },
  {
    slug: 'pack-artiste',
    name: 'pack-artiste-labels-v2',
    previous: [[10, 'Taille-crayon métallique']],
  },
  {
    slug: 'pack-andalous',
    name: 'pack-andalous-labels-v4',
    previous: [[13, 'Médium brillant']],
  },
  {
    slug: 'pack-artiste',
    name: 'pack-artiste-labels-v3',
    previous: [[11, 'Crayon fusain']],
  },
] as const;

let schema: Promise<unknown> | undefined;
function initialize(db: D1Database) {
  const palette = defaults.get('mont-marte-palette-en-bois')!;
  return schema ??= db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY, data TEXT NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS products (slug TEXT PRIMARY KEY, data TEXT NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, status TEXT NOT NULL, data TEXT NOT NULL)'),
    db.prepare('CREATE INDEX IF NOT EXISTS orders_date ON orders (created_at DESC, id DESC)'),
    db.prepare('CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, bucket INTEGER NOT NULL, count INTEGER NOT NULL)'),
    db.prepare('CREATE INDEX IF NOT EXISTS attempts_bucket ON attempts (bucket)'),
    db.prepare('CREATE TABLE IF NOT EXISTS product_images (id TEXT PRIMARY KEY, type TEXT NOT NULL, data BLOB NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS reviews (id TEXT PRIMARY KEY, name TEXT NOT NULL, rating INTEGER NOT NULL, comment TEXT NOT NULL, createdAt TEXT NOT NULL, published INTEGER NOT NULL DEFAULT 0)'),
    db.prepare('CREATE INDEX IF NOT EXISTS reviews_public ON reviews (published, createdAt DESC, id DESC)'),
    db.prepare('CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)'),
    db.prepare(`UPDATE products SET data=json_set(data,
      '$.name',?, '$.description',?, '$.images[0]',json(?),
      '$.specifications.Matériau',?, '$.specifications.Dimensions',?, '$.specifications.Type',?)
      WHERE slug=? AND json_extract(data,'$.name')='Palette en bois Mont Marte'
      AND json_extract(data,'$.images[0].src')='/images/mont-marte-palette-en-bois.webp'
      AND NOT EXISTS (SELECT 1 FROM migrations WHERE name='clear-palette-v1')`)
      .bind(palette.name, palette.description, JSON.stringify(palette.images[0]),
        palette.specifications.Matériau, palette.specifications.Dimensions, palette.specifications.Type, palette.slug),
    db.prepare("INSERT OR IGNORE INTO migrations VALUES('clear-palette-v1')"),
    // Upgrade old overrides that still use only the stock cover, while preserving custom galleries.
    ...packProducts.map(pack => db.prepare(`UPDATE products SET data=json_set(data,'$.images',json(?))
      WHERE slug=? AND json_array_length(data,'$.images')=1 AND json_extract(data,'$.images[0].src')=?
      AND NOT EXISTS (SELECT 1 FROM migrations WHERE name='pack-gallery-v1')`)
      .bind(JSON.stringify(pack.images), pack.slug, pack.images[0].src)),
    db.prepare("INSERT OR IGNORE INTO migrations VALUES('pack-gallery-v1')"),
    db.prepare(`UPDATE products SET data=json_set(data,'$.name',?)
      WHERE slug='pack-andalous' AND json_type(data)='object'
      AND NOT EXISTS (SELECT 1 FROM migrations WHERE name='pack-pouring-name-v1')`)
      .bind(defaults.get('pack-andalous')!.name),
    db.prepare("INSERT OR IGNORE INTO migrations VALUES('pack-pouring-name-v1')"),
    db.prepare(`UPDATE products SET data=json_insert(data,'$.images[#]',json(?))
      WHERE slug='pack-andalous' AND json_type(data)='object'
      AND json_array_length(data,'$.images') < 24
      AND NOT EXISTS (SELECT 1 FROM json_each(products.data,'$.images') WHERE json_extract(value,'$.src')='/images/poudre-structure.jpg')
      AND NOT EXISTS (SELECT 1 FROM migrations WHERE name='pouring-powder-v1')`)
      .bind(JSON.stringify(defaults.get('pack-andalous')!.images.at(-1))),
    db.prepare("INSERT OR IGNORE INTO migrations VALUES('pouring-powder-v1')"),
    // Correct the stock captions in saved galleries without altering custom images or captions.
    ...galleryCaptionMigrations.flatMap(({ slug, name, previous }) => {
      const pack = defaults.get(slug);
      if (!pack) return [];
      return [
        ...previous.flatMap(([index, caption]) => {
          const image = pack.images.find(item => item.src === `/images/${slug}-vue-${index}.webp`);
          if (!image) return [];
          return db.prepare(`WITH target AS (
            SELECT '$.images[' || item.key || '].alt' AS path
            FROM products, json_each(products.data,'$.images') item
            WHERE slug=? AND json_extract(item.value,'$.src')=? AND json_extract(item.value,'$.alt')=?
            LIMIT 1
          )
          UPDATE products SET data=json_set(data,(SELECT path FROM target),?)
          WHERE slug=? AND EXISTS(SELECT 1 FROM target)
          AND NOT EXISTS(SELECT 1 FROM migrations WHERE name=?)`)
            .bind(slug, image.src, caption, image.alt, slug, name);
        }),
        db.prepare('INSERT OR IGNORE INTO migrations VALUES(?)').bind(name),
      ];
    }),
  ]).catch(error => { schema = undefined; throw error; });
}

async function storeData(db: D1Database): Promise<StoreData> {
  const [settings, overrides] = await Promise.all([
    db.prepare('SELECT data FROM settings WHERE id=1').first<string>('data'),
    db.prepare('SELECT slug, data FROM products ORDER BY slug').all<{ slug: string; data: string }>(),
  ]);
  const current = new Map(defaults);
  for (const row of overrides.results) {
    const data: Product | null = JSON.parse(row.data);
    if (row.slug === 'pack-artiste') continue;
    if (data && row.slug === 'pack-andalous') {
      data.images = data.images.filter(image => image.src !== mixtion.src);
    }
    if (data) current.set(row.slug, data);
    else current.delete(row.slug);
  }
  return { settings: settings ? JSON.parse(settings) : brand, products: [...current.values()] };
}

async function body(request: Request) {
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) throw new InputError('Format JSON requis.');
  const reader = request.body?.getReader();
  if (!reader) throw new InputError('Requête vide.');
  const decoder = new TextDecoder();
  let content = '';
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 32768) {
      await reader.cancel();
      throw new InputError('Requête trop volumineuse.');
    }
    content += decoder.decode(value, { stream: true });
  }
  try { return record(JSON.parse(content + decoder.decode())); }
  catch { throw new InputError('Données JSON invalides.'); }
}

const encode = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const decode = (text: string) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
const hmac = (password: string) => crypto.subtle.importKey('raw', encoder.encode(password), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

async function authenticate(request: Request, password: string) {
  const token = request.headers.get('Cookie')?.match(/(?:^|;\s*)coloria_admin=([^;]+)/)?.[1];
  if (!token) return false;
  const match = /^(\d{10})\.([a-zA-Z0-9-]{36})\.([a-zA-Z0-9_-]{43})$/.exec(token);
  if (!match || Number(match[1]) <= Math.floor(Date.now() / 1000)) return false;
  return crypto.subtle.verify('HMAC', await hmac(password), decode(match[3]), encoder.encode(`${match[1]}.${match[2]}`));
}

function sessionCookie(url: URL, value: string, maxAge: number) {
  const secure = url.protocol === 'https:' ? '; Secure' : '';
  return `${cookieName}=${value}; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=${maxAge}${secure}`;
}

async function allowed(db: D1Database, request: Request, action: string, limit: number) {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'local';
  const key = action + ':' + encode(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(ip))));
  const bucket = Math.floor(Date.now() / 900000);
  const row = await db.prepare(`INSERT INTO attempts(key,bucket,count) VALUES(?1,?2,1)
    ON CONFLICT(key) DO UPDATE SET count=CASE WHEN bucket=excluded.bucket THEN count+1 ELSE 1 END,bucket=excluded.bucket
    RETURNING count`).bind(key, bucket).first<number>('count');
  if (row === 1) await db.prepare('DELETE FROM attempts WHERE bucket < ?').bind(bucket - 2).run();
  return row !== null && row <= limit;
}

async function placeOrder(request: Request, db: D1Database) {
  const data = await body(request);
  const id = field(data.id, 'Référence', 36);
  const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  if (!uuid.test(id)) throw new InputError('Référence invalide.');
  const revisionKey = field(data.revisionKey ?? '', 'Clé de modification', 36, false);
  if (revisionKey && !uuid.test(revisionKey)) throw new InputError('Clé de modification invalide.');
  if (!await allowed(db, request, 'order', 45)) return json({ error: 'Trop de demandes. Réessayez plus tard.' }, 429);
  const store = await storeData(db);
  const current = new Map(store.products.map(product => [product.slug, product]));
  const customer = validateCustomer(data.customer);
  if (!Array.isArray(data.items) || !data.items.length || data.items.length > 60) throw new InputError('Panier invalide.');
  const items = data.items.map(value => {
    const item = record(value);
    const product = current.get(slugField(item.slug));
    const quantity = item.quantity;
    if (!product || product.demo) throw new InputError('Un article a été retiré du catalogue. Actualisez la page.');
    if ('price' in item && item.price !== product.price) throw new InputError('Un prix a changé. Actualisez la page avant de confirmer.');
    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw new InputError('Quantité invalide.');
    const variation = field(item.variation ?? '', 'Variante', 80, false);
    if ((variation || product.variations.length) && !product.variations.includes(variation)) throw new InputError('Variante indisponible.');
    return { slug: product.slug, name: product.name, variation, quantity, price: product.price, image: product.images[0]?.src };
  });
  const cashOnDelivery = data.cashOnDelivery === true;
  if (cashOnDelivery && (items.length !== 1 || current.get(items[0].slug)?.category !== 'packs-coloria')) throw new InputError('Commande de pack invalide.');
  const order: StoreOrder = {
    id, createdAt: new Date().toISOString(), status: 'nouvelle', customer, items, cashOnDelivery,
    subtotal: items.reduce((total, item) => total + (item.price ?? 0) * item.quantity, 0),
  };
  if (revisionKey) {
    const revisionHash = encode(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(revisionKey))));
    const saved = await db.prepare(`INSERT INTO orders(id,created_at,status,data) VALUES(?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET data=json_set(excluded.data,'$.createdAt',orders.created_at)
      WHERE orders.status='nouvelle' AND json_extract(orders.data,'$.revisionHash')=?
      RETURNING id`)
      .bind(id, order.createdAt, order.status, JSON.stringify({ ...order, revisionHash }), revisionHash).first<string>('id');
    if (!saved) return json({ error: 'Cette commande ne peut plus être modifiée. Contactez COLORIA.' }, 409);
  } else {
    await db.prepare('INSERT INTO orders(id,created_at,status,data) VALUES(?,?,?,?) ON CONFLICT(id) DO NOTHING')
      .bind(id, order.createdAt, order.status, JSON.stringify(order)).run();
  }
  return json({ id }, 201);
}

async function uploadImage(request: Request, db: D1Database) {
  const stream = request.body?.getReader();
  if (!stream) throw new InputError('Image manquante.');
  const buffer = new Uint8Array(maxImageBytes);
  let length = 0;
  for (;;) {
    const { done, value } = await stream.read();
    if (done) break;
    if (length + value.length > buffer.length) {
      await stream.cancel();
      throw new InputError('La taille maximale est de 1 Mo par image.');
    }
    buffer.set(value, length);
    length += value.length;
  }
  const signature = new TextDecoder().decode(buffer.subarray(0, 12));
  const type = buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255 ? 'image/jpeg'
    : buffer[0] === 137 && signature.slice(1, 4) === 'PNG' ? 'image/png'
    : signature.startsWith('RIFF') && signature.slice(8) === 'WEBP' ? 'image/webp'
    : '';
  if (!type) throw new InputError('Utilisez une image JPG, PNG ou WebP.');
  const id = crypto.randomUUID();
  await db.prepare('INSERT INTO product_images VALUES(?,?,?)').bind(id, type, buffer.buffer.slice(0, length)).run();
  return json({ src: `/api/images/${id}` }, 201);
}

async function publicReviews(request: Request, db: D1Database) {
  if (request.method === 'GET') {
    const { results } = await db.prepare('SELECT id,name,rating,comment,createdAt FROM reviews WHERE published=1 ORDER BY createdAt DESC,id DESC LIMIT 12').all<Review>();
    return json({ reviews: results });
  }
  if (request.method !== 'POST') return json({ error: 'Méthode non autorisée.' }, 405);
  if (!await allowed(db, request, 'review', 5)) return json({ error: 'Trop de tentatives. Réessayez plus tard.' }, 429);
  const data = await body(request);
  const name = field(data.name, 'Prénom', 45);
  const comment = field(data.comment, 'Avis', 500);
  const { rating } = data;
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) throw new InputError('Choisissez une note entre 1 et 5.');
  await db.prepare('INSERT INTO reviews(id,name,rating,comment,createdAt) VALUES(?,?,?,?,?)')
    .bind(crypto.randomUUID(), name, rating, comment, new Date().toISOString()).run();
  return json({}, 201);
}

async function admin(request: Request, url: URL, env: Env) {
  const password = env.ADMIN_PASSWORD;
  if (!password || password.length < 12) return json({ error: 'Administration indisponible : configurez le secret ADMIN_PASSWORD (12 caractères minimum).' }, 503);
  const path = url.pathname.slice('/api/admin'.length);
  const method = request.method;
  if (path === '/session' && method === 'GET') return json({ authenticated: await authenticate(request, password) });
  if (path === '/login' && method === 'POST') {
    if (!await allowed(env.DB, request, 'login', 8)) return json({ error: 'Trop de tentatives. Réessayez plus tard.' }, 429);
    const candidate = field((await body(request)).password, 'Mot de passe', 250);
    const key = await hmac(password);
    const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(password));
    if (!await crypto.subtle.verify('HMAC', key, signature, encoder.encode(candidate))) return json({ error: 'Mot de passe incorrect.' }, 401);
    const value = `${Math.floor(Date.now() / 1000) + sessionDuration}.${crypto.randomUUID()}`;
    const signed = encode(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(value))));
    return json({ authenticated: true }, 200, { 'Set-Cookie': sessionCookie(url, `${value}.${signed}`, sessionDuration) });
  }
  if (!await authenticate(request, password)) return json({ error: 'Connexion requise.' }, 401);
  if (path === '/logout' && method === 'POST') return json({}, 200, { 'Set-Cookie': sessionCookie(url, '', 0) });
  if (path === '/store' && method === 'GET') return json(await storeData(env.DB));
  if (path === '/images' && method === 'POST') return uploadImage(request, env.DB);
  if (path === '/reviews' && method === 'GET') {
    const offset = Math.min(1000000, Math.max(0, Number.parseInt(url.searchParams.get('offset') ?? '0', 10) || 0));
    const { results } = await env.DB.prepare('SELECT * FROM reviews ORDER BY published ASC,createdAt DESC,id DESC LIMIT 51 OFFSET ?')
      .bind(offset).all<Omit<AdminReview, 'published'> & { published: number }>();
    return json({ reviews: results.slice(0, 50).map(row => ({ ...row, published: Boolean(row.published) })), more: results.length > 50 });
  }
  if (path.startsWith('/reviews/') && (method === 'PATCH' || method === 'DELETE')) {
    const id = field(path.slice('/reviews/'.length), 'Avis', 36);
    if (method === 'DELETE') {
      const result = await env.DB.prepare('DELETE FROM reviews WHERE id=?').bind(id).run();
      return result.meta.changes ? json({}) : json({ error: 'Avis introuvable.' }, 404);
    }
    const { published } = await body(request);
    if (typeof published !== 'boolean') throw new InputError('Statut invalide.');
    const result = await env.DB.prepare('UPDATE reviews SET published=? WHERE id=?').bind(Number(published), id).run();
    return result.meta.changes ? json({ published }) : json({ error: 'Avis introuvable.' }, 404);
  }
  if (path === '/settings' && method === 'PUT') {
    const settings = validateSettings(await body(request));
    await env.DB.prepare('INSERT INTO settings VALUES(1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data').bind(JSON.stringify(settings)).run();
    return json(settings);
  }
  if (path.startsWith('/products/') && method === 'PATCH') {
    const slug = slugField(path.slice('/products/'.length));
    const update = await body(request);
    const [key] = Object.keys(update);
    if (Object.keys(update).length !== 1 || (key !== 'name' && key !== 'price' && key !== 'images')) {
      throw new InputError('Choisissez un seul champ à modifier.');
    }
    const current = (await storeData(env.DB)).products.find(product => product.slug === slug);
    if (!current) return json({ error: 'Article introuvable.' }, 404);
    const product = validateProduct({ ...current, [key]: update[key] }, slug, current.id);
    const updated = await env.DB.prepare(`INSERT INTO products VALUES(?,?) ON CONFLICT(slug) DO UPDATE
      SET data=json_set(products.data,?,json(?)) WHERE products.data!='null' RETURNING data`)
      .bind(slug, JSON.stringify({ ...current, [key]: product[key] }), `$.${key}`, JSON.stringify(product[key])).first<string>('data');
    return updated ? json(JSON.parse(updated)) : json({ error: 'Article introuvable.' }, 404);
  }
  if (path.startsWith('/products/') && method === 'PUT') {
    const slug = slugField(path.slice('/products/'.length));
    if (productKey(slug) !== slug) throw new InputError('Ce lien est réservé à un produit existant.');
    const raw = await body(request);
    const current = (await storeData(env.DB)).products.find(product => product.slug === slug);
    const id = current?.id ?? Date.now() * 1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 1000;
    const product = validateProduct(raw, slug, id);
    if (raw.create === true && current) return json({ error: 'Cet identifiant existe déjà.' }, 409);
    if (raw.create === true) {
      const inserted = await env.DB.prepare(`INSERT INTO products VALUES(?,?) ON CONFLICT(slug) DO UPDATE
        SET data=excluded.data WHERE products.data='null'`).bind(slug, JSON.stringify(product)).run();
      if (!inserted.meta.changes) return json({ error: 'Cet identifiant existe déjà.' }, 409);
    } else {
      if (!current) return json({ error: 'Article introuvable.' }, 404);
      await env.DB.prepare('INSERT INTO products VALUES(?,?) ON CONFLICT(slug) DO UPDATE SET data=excluded.data')
        .bind(slug, JSON.stringify(product)).run();
    }
    return json(product);
  }
  if (path.startsWith('/products/') && method === 'DELETE') {
    const slug = slugField(path.slice('/products/'.length));
    await env.DB.prepare("INSERT INTO products VALUES(?,'null') ON CONFLICT(slug) DO UPDATE SET data='null'").bind(slug).run();
    return json({});
  }
  if (path === '/orders' && method === 'GET') {
    const offset = Math.min(1000000, Math.max(0, Number.parseInt(url.searchParams.get('offset') ?? '0', 10) || 0));
    const { results } = await env.DB.prepare("SELECT status,json_remove(data,'$.revisionHash') AS data FROM orders ORDER BY created_at DESC,id DESC LIMIT 51 OFFSET ?")
      .bind(offset).all<{ status: string; data: string }>();
    const orders: StoreOrder[] = results.slice(0, 50).map(row => ({ ...JSON.parse(row.data), status: row.status }));
    // Older orders kept the slug and sale price but no product photo.
    const missing = orders.flatMap(order => order.items).filter(item => !item.image);
    if (missing.length) {
      const { products } = await storeData(env.DB);
      const images = new Map(products.map(product => [product.slug, product.images[0]?.src]));
      for (const item of missing) item.image = images.get(item.slug) ?? defaults.get(item.slug)?.images[0]?.src;
    }
    return json({ orders, more: results.length > 50 });
  }
  if (path.startsWith('/orders/') && method === 'PATCH') {
    const id = field(path.slice('/orders/'.length), 'Commande', 36);
    const update = await body(request);
    const status = orderStatuses.find(value => value === update.status);
    if (!status) throw new InputError('Statut invalide.');
    const result = await env.DB.prepare('UPDATE orders SET status=? WHERE id=?').bind(status, id).run();
    return result.meta.changes ? json({ status }) : json({ error: 'Commande introuvable.' }, 404);
  }
  return json({ error: 'Route introuvable.' }, 404);
}

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === '/admin' || path === '/admin/') {
      const response = await env.ASSETS.fetch(new Request(new URL('/', url), request));
      const headers = new Headers(response.headers);
      headers.set('X-Robots-Tag', 'noindex');
      return new Response(response.body, { status: response.status, headers });
    }
    if (path === '/produit/pack-artiste' || path === '/produit/pack-artiste/') {
      return Response.redirect(new URL('/collection/packs-coloria', url), 301);
    }
    if (path === '/sitemap.xml') {
      await initialize(env.DB);
      return new Response(sitemap((await storeData(env.DB)).products), {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
      });
    }
    const match = path.match(/^\/produit\/([a-z0-9-]+)\/?$/);
    if (match) {
      const slug = productKey(match[1]);
      if (productUrl(slug) !== path) {
        url.pathname = productUrl(slug);
        return Response.redirect(url, 301);
      }
      await initialize(env.DB);
      const row = await env.DB.prepare('SELECT data FROM products WHERE slug=?').bind(slug).first<{ data: string }>();
      if (!row && defaults.has(slug) && !defaults.get(slug)?.demo) return env.ASSETS.fetch(request);
      const product: Product | null = row ? JSON.parse(row.data) : null;
      // Use the empty app shell for custom products, never the home page or a deleted product.
      const shell = await env.ASSETS.fetch(new Request(new URL('/404', url)));
      if (!product || product.demo) return new Response(shell.body, { status: 404, headers: {
        'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex',
      } });
      const html = (await shell.text())
        .replace(/<!-- page-meta-start -->[\s\S]*?<!-- page-meta-end -->/, () => seoHead(path, product))
        .replace('<div id="root"></div>', () => `<div id="root">${productPreview(product)}</div>`);
      return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (!['GET', 'HEAD'].includes(request.method) && request.headers.get('Origin') !== url.origin) {
      return json({ error: 'Origine de la requête invalide.' }, 403);
    }
    try {
      await initialize(env.DB);
      if (path === '/api/store' && request.method === 'GET') {
        const store = await storeData(env.DB);
        return json({ ...store, products: store.products.filter(product => !product.demo) });
      }
      if (path === '/api/reviews') return await publicReviews(request, env.DB);
      if (path.startsWith('/api/images/') && request.method === 'GET') {
        const id = path.slice('/api/images/'.length);
        const image = await env.DB.prepare('SELECT type,data FROM product_images WHERE id=?').bind(id).first<{ type: string; data: number[] }>();
        if (!image) return json({ error: 'Image introuvable.' }, 404);
        return new Response(new Uint8Array(image.data), { headers: {
          'Content-Type': image.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff',
        } });
      }
      if (path === '/api/orders' && request.method === 'POST') return await placeOrder(request, env.DB);
      if (path.startsWith('/api/admin/')) return await admin(request, url, env);
      return json({ error: 'Route introuvable.' }, 404);
    } catch (error) {
      if (error instanceof InputError) return json({ error: error.message }, 400);
      console.error('Store API error', error instanceof Error ? error.name : 'unknown');
      return json({ error: 'Service momentanément indisponible. Réessayez.' }, 503);
    }
  },
};
