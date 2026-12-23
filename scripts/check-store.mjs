// Run against an isolated local Wrangler database. Creates a test order.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const origin = 'http://127.0.0.1:' + Number(process.env.QA_PORT || 8872);
const password = process.env.QA_PASSWORD;
assert(password, 'Set QA_PASSWORD to the local test password');
let cookie = '';
async function request(path, body, method = body ? 'POST' : 'GET', status = 200) {
  const res = await fetch(origin + path, {
    method, redirect: 'error', body: JSON.stringify(body),
    headers: { origin, cookie, 'Content-Type': 'application/json' }
  });
  assert.equal(res.status, status, path + ' returned ' + res.status);
  if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
  return res.json();
}
const { products } = await request('/api/store');
assert(!products.some(p => p.demo));
const pack = products.find(p => p.slug === 'pack-acrylique-premium');
assert.equal(pack.price, 800);
const order = {
  id: randomUUID(), revisionKey: randomUUID(), cashOnDelivery: true,
  customer: { name: 'Test local', phone: '0600000000', city: 'Tanger', address: 'Test local' },
  items: [{ slug: pack.slug, price: pack.price, quantity: 2 }]
};
await request('/api/orders', order, 'POST', 201);
order.customer.address = 'Adresse modifiée';
await request('/api/orders', order, 'POST', 201);
await request('/api/admin/login', { password });
const list = async () => (await request('/api/admin/orders')).orders.filter(o => o.id === order.id);
const orders = await list();
assert.equal(orders.length, 1);
assert.equal(orders[0].subtotal, 1600);
assert.equal(orders[0].customer.address, order.customer.address);
assert(orders[0].items[0].image);
await request('/api/admin/orders/' + order.id, { status: 'confirmée' }, 'PATCH');
assert.equal((await list())[0].status, 'confirmée');
await request('/api/admin/logout', {});
assert.equal((await request('/api/admin/session')).authenticated, false);
console.log('Local checkout, revision, totals and admin status passed');
