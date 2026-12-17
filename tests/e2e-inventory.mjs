// Browser walkthrough of the inventory module (products -> purchase -> sale -> stock
// adjustment -> void) against a running server with an EMPTY database.
//   DATA_DIR=/tmp/bms-inv PORT=3100 npm start   (in another terminal)
//   BASE_URL=http://localhost:3100 node tests/e2e-inventory.mjs
// Screenshots are written to SHOTS_DIR (default ./test-results).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:3100';
const SHOTS = process.env.SHOTS_DIR || 'test-results';
fs.mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));

const shot = (name) => page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true });
const step = (s) => console.log('•', s);
const field = (label, scope = page) => scope.locator('div', { has: page.locator(`label:text-is("${label}")`) }).last();
const dialog = () => page.locator('[role=dialog]').last();
const toastText = () => page.locator('[role=status]').last().innerText();

async function pickProduct(lineIndex, name) {
  const line = dialog().locator('form > div').nth(1).locator('.rounded-lg.border').nth(lineIndex);
  await line.getByRole('button', { name: /Pilih produk|\(/ }).first().click();
  await line.getByPlaceholder('Cari nama, kod atau kategori...').fill(name);
  await line.getByRole('listbox').getByRole('button').first().click();
  return line;
}

try {
  step('First-run setup');
  await page.goto(BASE);
  await page.getByText('Persediaan kali pertama').waitFor();
  await field('Nama perniagaan').locator('input').fill('Kedai Runcit Ujian');
  await field('Nama').locator('input').fill('Admin');
  await field('E-mel').locator('input').fill('admin@example.com');
  await field('Kata laluan').locator('input').fill('rahsia123');
  await field('Sahkan kata laluan').locator('input').fill('rahsia123');
  await page.getByRole('button', { name: 'Cipta akaun & mula' }).click();
  await page.getByRole('heading', { name: 'Papan Pemuka' }).waitFor();

  step('Inventory: empty state, then add products');
  await page.getByRole('link', { name: 'Inventori' }).click();
  await page.getByText('Belum ada produk').waitFor();
  const addProduct = async (p) => {
    await page.getByRole('button', { name: 'Produk baharu' }).first().click();
    const d = dialog();
    await field('Nama produk', d).locator('input').fill(p.name);
    if (p.category) await field('Kategori', d).locator('input').fill(p.category);
    await field('Unit', d).locator('input').fill(p.unit);
    await field('Paras pesanan semula', d).locator('input').fill(String(p.reorder));
    await field('Harga kos', d).locator('input').fill(p.cost);
    await field('Harga jual', d).locator('input').fill(p.sell);
    if (p.opening) await field('Stok permulaan', d).locator('input').fill(String(p.opening));
    await d.getByRole('button', { name: 'Simpan' }).click();
    await page.getByRole('cell', { name: new RegExp(p.name) }).waitFor();
  };
  await addProduct({ name: 'Gula Pasir 1kg', category: 'Bahan Mentah', unit: 'pek', reorder: 10, cost: '2.80', sell: '3.50', opening: 24 });
  await addProduct({ name: 'Minyak Masak 5kg', category: 'Bahan Mentah', unit: 'botol', reorder: 3, cost: '26.00', sell: '32.00' });
  await addProduct({ name: 'Teh Tarik Paket', category: 'Minuman', unit: 'paket', reorder: 20, cost: '1.20', sell: '2.50', opening: 15 });
  await shot('inv-01-products');

  step('Purchase: stock in from a supplier');
  await page.goto(BASE + '/purchases');
  await page.getByRole('button', { name: 'Belian baharu' }).first().click();
  await field('Pembekal', dialog()).locator('input').fill('Pemborong Maju');
  await field('No. invois / resit pembekal', dialog()).locator('input').fill('INV-5521');
  let line = await pickProduct(0, 'Minyak');
  await line.locator('input[inputmode=decimal]').first().fill('10');
  await line.locator('input[inputmode=decimal]').nth(1).fill('25.50');
  await dialog().getByRole('button', { name: 'Tambah item' }).click();
  line = await pickProduct(1, 'Gula');
  await line.locator('input[inputmode=decimal]').first().fill('20');
  await line.locator('input[inputmode=decimal]').nth(1).fill('3.00');
  await dialog().getByText('RM 315.00').waitFor(); // 255.00 + 60.00
  await shot('inv-02-purchase-form');
  await dialog().getByRole('button', { name: 'Simpan belian' }).click();
  await page.getByText(/Belian PB-\d{4}-0001 disimpan/).waitFor();
  await dialog().getByText('Pemborong Maju').waitFor();
  await dialog().getByRole('button', { name: 'Tutup' }).click();

  step('Sale: over-stock is blocked, valid sale records profit');
  await page.goto(BASE + '/sales');
  await page.getByRole('button', { name: 'Jualan baharu' }).first().click();
  await field('Pelanggan', dialog()).locator('input').fill('Kak Ros');
  line = await pickProduct(0, 'Teh');
  await line.locator('input[inputmode=decimal]').first().fill('50');
  await line.getByText('tidak mencukupi').waitFor();
  await line.locator('input[inputmode=decimal]').first().fill('10');
  await dialog().getByRole('button', { name: 'Tambah item' }).click();
  line = await pickProduct(1, 'Minyak');
  await line.locator('input[inputmode=decimal]').first().fill('2');
  await dialog().locator('select').selectOption('DuitNow');
  await dialog().getByText('RM 89.00').first().waitFor(); // 25.00 + 64.00
  await shot('inv-03-sale-form');
  await dialog().getByRole('button', { name: 'Simpan jualan' }).click();
  await page.getByText(/Jualan JL-\d{4}-0001 disimpan/).waitFor();
  // cost = 10 x 1.20 + 2 x 25.50 = 63.00 -> profit 26.00
  await dialog().getByText('RM 26.00 (29.2%)').waitFor();
  await dialog().getByRole('button', { name: 'Tutup' }).click();
  await page.getByText('RM 89.00').first().waitFor();
  await shot('inv-04-sales');

  step('Sales by product tab');
  await page.getByRole('button', { name: /Jualan ikut produk/ }).click();
  await page.getByRole('cell', { name: /Minyak Masak 5kg/ }).waitFor();

  step('Inventory reflects the stock and alerts');
  await page.goto(BASE + '/inventory');
  const row = (name) => page.locator('tr', { hasText: name });
  assert.match(await row('Gula Pasir 1kg').innerText(), /44\s*pek/);
  assert.match(await row('Minyak Masak 5kg').innerText(), /8\s*botol/);
  assert.match(await row('Teh Tarik Paket').innerText(), /5\s*paket[\s\S]*Stok rendah/);
  await shot('inv-05-inventory');

  step('Product detail + stock take adjustment');
  await row('Teh Tarik Paket').click();
  await page.getByRole('heading', { name: 'Teh Tarik Paket' }).waitFor();
  await page.getByRole('button', { name: 'Laras stok' }).click();
  await dialog().getByRole('button', { name: 'Kiraan stok' }).click();
  await field('Kuantiti sebenar (dikira)', dialog()).locator('input').fill('4');
  await field('Sebab', dialog()).locator('input').fill('Kiraan stok');
  await dialog().getByText('Stok selepas pelarasan').waitFor();
  await dialog().getByRole('button', { name: 'Simpan' }).click();
  await page.getByText('Stok dikemas kini').waitFor();
  await page.getByRole('cell', { name: '-1', exact: true }).waitFor();
  await shot('inv-06-product-detail');

  step('Void the sale returns stock');
  await page.getByRole('link', { name: /JL-\d{4}-0001/ }).click();
  await dialog().getByRole('button', { name: 'Batalkan (void)' }).click();
  await page.locator('[role=alertdialog] textarea').fill('Pelanggan batal');
  await page.locator('[role=alertdialog] button').last().click();
  await page.getByText(/JL-\d{4}-0001 telah dibatalkan/).waitFor();
  await page.goto(BASE + '/inventory');
  assert.match(await row('Teh Tarik Paket').innerText(), /14\s*paket/);

  step('Dashboard shows product sales & stock alerts; English labels');
  await page.goto(BASE + '/');
  await page.getByText('Jualan barang').waitFor();
  await page.getByText('Amaran stok').waitFor();
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await page.goto(BASE + '/sales');
  await page.getByRole('heading', { name: 'Sales' }).waitFor();
  await page.getByRole('button', { name: 'BM', exact: true }).click();

  step('Mobile layout');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + '/inventory');
  await page.getByRole('heading', { name: 'Inventori' }).waitFor();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 1, `horizontal overflow ${overflow}px`);
  await shot('inv-07-mobile');

  assert.deepEqual(errors, [], 'browser console errors');
  console.log('\nInventory UI walkthrough passed');
} catch (e) {
  await shot('inv-error').catch(() => {});
  console.error(e);
  console.error('console errors:', errors);
  process.exitCode = 1;
} finally {
  await browser.close();
}
