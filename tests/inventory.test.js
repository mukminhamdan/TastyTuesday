// Inventory workflow: product -> purchase (stock in, average cost) -> sale
// (stock out, cost of goods, profit) -> stock checks -> adjustments -> voids -> summary.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { createApp } from '../server/app.js';

let server;
let base;
let cookie = '';
const db = openDb(':memory:');

async function api(method, url, body) {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'BMS', 'X-Lang': 'en', Cookie: cookie },
    body: body ? JSON.stringify(body) : undefined,
  });
  const set = res.headers.get('set-cookie');
  if (set) cookie = set.split(';')[0];
  return { status: res.status, data: await res.json().catch(() => null) };
}

const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur' }).format(new Date());
const year = today.slice(0, 4);
const ctx = {};

before(async () => {
  server = createApp(db).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
  const r = await api('POST', '/auth/setup', { name: 'Admin', email: 'admin@example.com', password: 'password123', business_name: 'Kedai Ujian' });
  assert.equal(r.status, 201);
});
after(() => server.close());

test('products: create with auto code and opening stock', async () => {
  assert.equal((await api('POST', '/products', { name: '' })).status, 400);
  const a = await api('POST', '/products', { name: 'Gula 1kg', unit: 'pek', cost_price: 250, sell_price: 350, reorder_level: 5, opening_qty: 10 });
  assert.equal(a.status, 201);
  assert.equal(a.data.sku, 'PRD-0001');
  assert.equal(a.data.stock_qty, 10);
  assert.equal(a.data.cost_price, 250);
  assert.equal(a.data.stock_value, 2500);
  ctx.gula = a.data;

  const b = await api('POST', '/products', { sku: 'mnyk-01', name: 'Minyak Masak 5kg', unit: 'botol', sell_price: 3200 });
  assert.equal(b.data.sku, 'MNYK-01');
  assert.equal(b.data.stock_qty, 0);
  assert.equal(b.data.stock_status, 'out');
  ctx.minyak = b.data;
  assert.equal((await api('POST', '/products', { sku: 'MNYK-01', name: 'Dup' })).status, 409);
});

test('purchase adds stock and updates weighted average cost', async () => {
  const r = await api('POST', '/purchases', {
    purchase_date: today,
    supplier: 'Pemborong ABC',
    supplier_ref: 'INV-778',
    items: [
      { product_id: ctx.gula.id, quantity: 10, unit_cost: 300 },
      { product_id: ctx.minyak.id, quantity: 4, unit_cost: 2500 },
    ],
  });
  assert.equal(r.status, 201);
  assert.equal(r.data.purchase_no, `PB-${year}-0001`);
  assert.equal(r.data.total, 3000 + 10000);
  ctx.purchase = r.data;

  const g = (await api('GET', `/products/${ctx.gula.id}`)).data;
  assert.equal(g.stock_qty, 20);
  assert.equal(g.cost_price, 275); // (10*250 + 10*300) / 20
  assert.equal(g.movements.length, 2);
  assert.equal(g.movements[0].balance, 20);
  const m = (await api('GET', `/products/${ctx.minyak.id}`)).data;
  assert.equal(m.stock_qty, 4);
  assert.equal(m.cost_price, 2500);
  assert.deepEqual((await api('GET', '/purchases/suppliers')).data, ['Pemborong ABC']);
});

test('sale removes stock, records cost of goods and profit', async () => {
  const tooMany = await api('POST', '/sales', { sale_date: today, items: [{ product_id: ctx.minyak.id, quantity: 5, unit_price: 3200 }] });
  assert.equal(tooMany.status, 409);
  assert.match(tooMany.data.error, /Not enough stock/);

  const r = await api('POST', '/sales', {
    sale_date: today,
    customer_name: 'Kak Ros',
    payment_method: 'DuitNow',
    discount_amount: 200,
    items: [
      { product_id: ctx.gula.id, quantity: 4, unit_price: 350 },
      { product_id: ctx.minyak.id, quantity: 2, unit_price: 3200 },
    ],
  });
  assert.equal(r.status, 201);
  assert.equal(r.data.sale_no, `JL-${year}-0001`);
  assert.equal(r.data.subtotal, 1400 + 6400);
  assert.equal(r.data.total, 7800 - 200);
  assert.equal(r.data.cost_total, 4 * 275 + 2 * 2500);
  assert.equal(r.data.profit, 7600 - 6100);
  ctx.sale = r.data;

  assert.equal((await api('GET', `/products/${ctx.gula.id}`)).data.stock_qty, 16);
  const m = (await api('GET', `/products/${ctx.minyak.id}`)).data;
  assert.equal(m.stock_qty, 2);
  assert.equal(m.totals.qty_sold, 2);
  assert.equal(m.totals.revenue, 6400);
});

test('stock adjustments: add, remove, stock take', async () => {
  assert.equal((await api('POST', `/products/${ctx.gula.id}/adjust`, { mode: 'remove', quantity: 1 })).status, 400); // reason required
  let r = await api('POST', `/products/${ctx.gula.id}/adjust`, { mode: 'remove', quantity: 1, reason: 'Rosak' });
  assert.equal(r.data.stock_qty, 15);
  r = await api('POST', `/products/${ctx.gula.id}/adjust`, { mode: 'set', quantity: 3, reason: 'Kiraan stok' });
  assert.equal(r.data.stock_qty, 3);
  assert.equal(r.data.stock_status, 'low');
  assert.equal(r.data.cost_price, 275); // adjustments do not change average cost
  assert.equal((await api('POST', `/products/${ctx.gula.id}/adjust`, { mode: 'remove', quantity: 9, reason: 'x' })).status, 400);
});

test('void purchase is blocked when its stock is already used', async () => {
  const r = await api('POST', `/purchases/${ctx.purchase.id}/void`, { reason: 'Salah masuk' });
  assert.equal(r.status, 409);
});

test('void sale returns stock; void purchase then removes it', async () => {
  const v = await api('POST', `/sales/${ctx.sale.id}/void`, { reason: 'Pelanggan batal' });
  assert.equal(v.data.status, 'Void');
  assert.equal((await api('GET', `/products/${ctx.minyak.id}`)).data.stock_qty, 4);
  assert.equal((await api('GET', `/products/${ctx.gula.id}`)).data.stock_qty, 7);
  assert.equal((await api('POST', `/sales/${ctx.sale.id}/void`, { reason: 'again' })).status, 400);

  // Minyak now has all 4 purchased units back, so its part of the purchase can be reversed,
  // but gula only has 7 of the 10 purchased -> still blocked.
  assert.equal((await api('POST', `/purchases/${ctx.purchase.id}/void`, { reason: 'x' })).status, 409);
  await api('POST', `/products/${ctx.gula.id}/adjust`, { mode: 'add', quantity: 13, reason: 'Jumpa stok' });
  const pv = await api('POST', `/purchases/${ctx.purchase.id}/void`, { reason: 'Salah masuk' });
  assert.equal(pv.status, 200);
  assert.equal(pv.data.status, 'Void');
  const g = (await api('GET', `/products/${ctx.gula.id}`)).data;
  assert.equal(g.stock_qty, 10);
  assert.equal((await api('GET', `/products/${ctx.minyak.id}`)).data.stock_qty, 0);
});

test('summary and dashboard include sales, profit and stock alerts', async () => {
  const s2 = await api('POST', '/sales', { sale_date: today, items: [{ product_id: ctx.gula.id, quantity: 2, unit_price: 400 }] });
  assert.equal(s2.status, 201);
  assert.equal(s2.data.sale_no, `JL-${year}-0002`);
  const sum = (await api('GET', `/inventory/summary?from=${year}-01-01&to=${year}-12-31`)).data;
  assert.equal(sum.sales.count, 1);
  assert.equal(sum.sales.total, 800);
  assert.equal(sum.sales.profit, s2.data.profit);
  assert.equal(sum.purchases.count, 0);
  assert.equal(sum.stock.products, 2);
  assert.equal(sum.stock.out_of_stock, 1);
  assert.equal(sum.by_product[0].name, 'Gula 1kg');
  assert.ok(sum.low_stock.some((p) => p.name === 'Minyak Masak 5kg'));
  const month = Number(today.slice(5, 7));
  assert.equal(sum.monthly[month - 1].sales, 800);

  const dash = (await api('GET', '/dashboard')).data;
  assert.equal(dash.inventory.products, 2);
  assert.equal(dash.inventory.out_of_stock, 1);
});

test('products with history cannot be deleted; backup includes inventory', async () => {
  assert.equal((await api('DELETE', `/products/${ctx.gula.id}`)).status, 409);
  const tmp = await api('POST', '/products', { name: 'Sementara' });
  assert.equal((await api('DELETE', `/products/${tmp.data.id}`)).status, 200);

  const backup = (await api('GET', '/backup/export')).data;
  assert.equal(backup.data.sales.length, 2);
  assert.equal(backup.data.stock_movements.length > 0, true);
  assert.equal((await api('POST', '/backup/restore', backup)).status, 200);
  assert.equal((await api('GET', `/products/${ctx.gula.id}`)).data.stock_qty, 8);
});
