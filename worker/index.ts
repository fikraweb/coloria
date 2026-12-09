import type { D1Database } from '@cloudflare/workers-types';
import { brand, products, type Product } from '../src/data';
import { orderStatuses, type StoreData, type StoreOrder } from '../src/store-types';
import { field, InputError, record, slugField, validateCustomer, validateProduct, validateSettings } from './validation';

interface Env {
  DB: D1Database;
  ASSETS: { fetch(request: Request): Promise<Response> };
  ADMIN_PASSWORD?: string;
}

const cookieName = 'coloria_admin';
const sessionDuration = 8 * 60 * 60;
const encoder = new TextEncoder();
const defaults = new Map(products.map(product => [product.slug, product]));
const json = (body: unknown, status = 200, headers?: HeadersInit) => {
  const responseHeaders = new Headers(headers);
  responseHeaders.set('Cache-Control', 'no-store');
  responseHeaders.set('X-Content-Type-Options', 'nosniff');
  return Response.json(body, { status, headers: responseHeaders });
};

let schema: Promise<unknown> | undefined;
function initialize(db: D1Database) {
  return schema ??= db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY, data TEXT NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS products (slug TEXT PRIMARY KEY, data TEXT NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, status TEXT NOT NULL, data TEXT NOT NULL)'),
    db.prepare('CREATE INDEX IF NOT EXISTS orders_date ON orders (created_at DESC, id DESC)'),
    db.prepare('CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, bucket INTEGER NOT NULL, count INTEGER NOT NULL)'),
    db.prepare('CREATE INDEX IF NOT EXISTS attempts_bucket ON attempts (bucket)'),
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
    if (!product) throw new InputError('Un article a été retiré du catalogue. Actualisez la page.');
    if ('price' in item && item.price !== product.price) throw new InputError('Un prix a changé. Actualisez la page avant de confirmer.');
    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw new InputError('Quantité invalide.');
    const variation = field(item.variation ?? '', 'Variante', 80, false);
    if (variation && !product.variations.includes(variation)) throw new InputError('Variante indisponible.');
    return { slug: product.slug, name: product.name, variation, quantity, price: product.price };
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

async function admin(request: Request, url: URL, env: Env) {
  const password = env.ADMIN_PASSWORD;
  if (!password || password.length < 12) return json({ error: 'Administration indisponible : configurez le secret ADMIN_PASSWORD (12 caractères minimum).' }, 503);
  const path = url.pathname.slice('/api/admin'.length);
  const method = request.method;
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
  if (path === '/session' && method === 'GET') return json({ authenticated: true });
  if (path === '/logout' && method === 'POST') return json({}, 200, { 'Set-Cookie': sessionCookie(url, '', 0) });
  if (path === '/store' && method === 'GET') return json(await storeData(env.DB));
  if (path === '/settings' && method === 'PUT') {
    const settings = validateSettings(await body(request));
    await env.DB.prepare('INSERT INTO settings VALUES(1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data').bind(JSON.stringify(settings)).run();
    return json(settings);
  }
  if (path.startsWith('/products/') && method === 'PUT') {
    const slug = slugField(path.slice('/products/'.length));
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
    return json({ orders: results.slice(0, 50).map(row => ({ ...JSON.parse(row.data), status: row.status })), more: results.length > 50 });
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
    if (path.startsWith('/produit/')) {
      const response = await env.ASSETS.fetch(request);
      return response.status === 404
        ? env.ASSETS.fetch(new Request(new URL('/', url), request))
        : response;
    }
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (!['GET', 'HEAD'].includes(request.method) && request.headers.get('Origin') !== url.origin) {
      return json({ error: 'Origine de la requête invalide.' }, 403);
    }
    try {
      await initialize(env.DB);
      if (path === '/api/store' && request.method === 'GET') return json(await storeData(env.DB));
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
