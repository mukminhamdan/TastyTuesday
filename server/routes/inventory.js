// Inventory: products, purchases (stock in), sales (stock out), stock
// adjustments and the sales / inventory summary.
import { Router } from 'express';
import { requireAdmin } from '../lib/auth.js';
import { bad, notFound, conflict, str, intId, sen, today } from '../lib/http.js';
import { nextNumber } from '../lib/numbering.js';
import { logActivity, rm } from '../lib/activity.js';
import { lineAmount } from '../../shared/calc.js';
import { PAYMENT_METHODS } from '../../shared/constants.js';
import { parseQty, roundQty, requireDateField, recomputeProduct, addMovement, qtyByProduct, assertStockAvailable } from '../lib/stock.js';

const PRODUCT_SELECT = `
  SELECT p.*,
    CAST(ROUND(p.stock_qty * p.cost_price) AS INTEGER) AS stock_value,
    CAST(ROUND(p.stock_qty * p.sell_price) AS INTEGER) AS retail_value,
    CASE WHEN p.stock_qty <= 0 THEN 'out' WHEN p.reorder_level > 0 AND p.stock_qty <= p.reorder_level THEN 'low' ELSE 'ok' END AS stock_status,
    (SELECT MAX(movement_date) FROM stock_movements m WHERE m.product_id = p.id AND m.status = 'Valid') AS last_movement_date
  FROM products p`;

const loadProduct = (db, id) => db.prepare(`${PRODUCT_SELECT} WHERE p.id = ?`).get(id);

function rangeWhere(col, q, where, p) {
  if (q.from) (where.push(`${col} >= @from`), (p.from = String(q.from).slice(0, 10)));
  if (q.to) (where.push(`${col} <= @to`), (p.to = String(q.to).slice(0, 10)));
}

/** Validate line items and attach the product row to each. */
function parseLines(db, items, priceKey) {
  if (!Array.isArray(items) || !items.length) throw bad('Sila tambah sekurang-kurangnya satu barang', 'Please add at least one item');
  if (items.length > 200) throw bad('Terlalu banyak barang', 'Too many items');
  return items.map((it, i) => {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(intId(it?.product_id));
    if (!product) throw bad(`Barang #${i + 1}: sila pilih produk`, `Item #${i + 1}: please choose a product`);
    if (!product.active) throw bad(`${product.name} tidak aktif`, `${product.name} is inactive`);
    const quantity = parseQty(it.quantity, `Kuantiti barang #${i + 1}`, `Quantity of item #${i + 1}`);
    const price = sen(it[priceKey], 'Harga', 'Price');
    return { product, product_id: product.id, quantity, price, amount: lineAmount(quantity, price), sort_order: i };
  });
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------
function productFields(db, body) {
  const name = str(body.name, 200);
  if (!name) throw bad('Nama produk diperlukan', 'Product name is required', { fields: ['name'] });
  const reorder = Number(body.reorder_level || 0);
  if (!Number.isFinite(reorder) || reorder < 0) throw bad('Paras pesanan semula tidak sah', 'Reorder level is invalid');
  return {
    sku: str(body.sku, 40)?.toUpperCase() || null,
    name,
    category: str(body.category, 100),
    unit: str(body.unit, 40),
    cost_price: sen(body.cost_price, 'Harga kos', 'Cost price'),
    sell_price: sen(body.sell_price, 'Harga jual', 'Selling price'),
    reorder_level: roundQty(reorder),
    notes: str(body.notes, 2000),
    active: body.active === false || body.active === 0 ? 0 : 1,
  };
}

export function productRoutes(db) {
  const r = Router();

  r.get('/', (req, res) => {
    const where = [];
    const p = {};
    if (req.query.active === '1') where.push('p.active = 1');
    const q = str(req.query.q, 100);
    if (q) (where.push('(p.name LIKE @q OR p.sku LIKE @q OR p.category LIKE @q)'), (p.q = `%${q}%`));
    res.json(db.prepare(`${PRODUCT_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY p.active DESC, p.name`).all(p));
  });

  r.get('/:id', (req, res) => {
    const id = intId(req.params.id);
    const product = loadProduct(db, id);
    if (!product) throw notFound('Produk', 'Product');
    const movements = db
      .prepare('SELECT * FROM stock_movements WHERE product_id = ? ORDER BY movement_date DESC, id DESC LIMIT 500')
      .all(id);
    // Running balance (oldest -> newest over valid rows).
    let bal = 0;
    const balances = new Map();
    for (const m of db.prepare("SELECT id, quantity FROM stock_movements WHERE product_id = ? AND status = 'Valid' ORDER BY movement_date, id").all(id)) {
      bal = roundQty(bal + m.quantity);
      balances.set(m.id, bal);
    }
    for (const m of movements) m.balance = balances.get(m.id) ?? null;
    const totals = db
      .prepare(
        `SELECT
           (SELECT COALESCE(SUM(si.quantity),0) FROM sale_items si JOIN sales s ON s.id = si.sale_id WHERE si.product_id = @id AND s.status = 'Valid') AS qty_sold,
           (SELECT COALESCE(SUM(si.amount),0) FROM sale_items si JOIN sales s ON s.id = si.sale_id WHERE si.product_id = @id AND s.status = 'Valid') AS revenue,
           (SELECT COALESCE(SUM(si.cost_amount),0) FROM sale_items si JOIN sales s ON s.id = si.sale_id WHERE si.product_id = @id AND s.status = 'Valid') AS cost,
           (SELECT COALESCE(SUM(pi.quantity),0) FROM purchase_items pi JOIN purchases pu ON pu.id = pi.purchase_id WHERE pi.product_id = @id AND pu.status = 'Valid') AS qty_purchased,
           (SELECT COALESCE(SUM(pi.amount),0) FROM purchase_items pi JOIN purchases pu ON pu.id = pi.purchase_id WHERE pi.product_id = @id AND pu.status = 'Valid') AS purchased_value`,
      )
      .get({ id });
    totals.profit = totals.revenue - totals.cost;
    res.json({ ...product, movements, totals });
  });

  r.post('/', (req, res) => {
    const f = productFields(db, req.body);
    const opening = req.body.opening_qty ? parseQty(req.body.opening_qty, 'Stok permulaan', 'Opening stock') : 0;
    const created = db.transaction(() => {
      const sku = f.sku || nextNumber(db, 'product');
      if (db.prepare('SELECT 1 FROM products WHERE sku = ?').get(sku)) throw conflict(`Kod produk ${sku} sudah digunakan`, `Product code ${sku} is already in use`);
      const info = db
        .prepare(
          `INSERT INTO products (sku, name, category, unit, cost_price, sell_price, reorder_level, notes, active)
           VALUES (@sku, @name, @category, @unit, @cost_price, @sell_price, @reorder_level, @notes, @active)`,
        )
        .run({ ...f, sku });
      const id = info.lastInsertRowid;
      if (opening > 0) {
        addMovement(db, req.user, { product_id: id, movement_date: today(), type: 'opening', quantity: opening, unit_cost: f.cost_price, reason: 'Stok permulaan' });
        recomputeProduct(db, id);
      }
      logActivity(db, req.user, { entity_type: 'product', entity_id: id, ref_no: sku, action: 'created', description: `Produk baharu: ${f.name}` });
      return loadProduct(db, id);
    })();
    res.status(201).json(created);
  });

  r.put('/:id', (req, res) => {
    const id = intId(req.params.id);
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) throw notFound('Produk', 'Product');
    const f = productFields(db, req.body);
    f.sku = f.sku || existing.sku;
    if (db.prepare('SELECT 1 FROM products WHERE sku = ? AND id != ?').get(f.sku, id)) throw conflict(`Kod produk ${f.sku} sudah digunakan`, `Product code ${f.sku} is already in use`);
    db.transaction(() => {
      db.prepare(
        `UPDATE products SET sku=@sku, name=@name, category=@category, unit=@unit, cost_price=@cost_price, sell_price=@sell_price,
         reorder_level=@reorder_level, notes=@notes, active=@active, updated_at=datetime('now') WHERE id=@id`,
      ).run({ ...f, id });
      recomputeProduct(db, id); // average cost from purchases wins over the typed cost price
      logActivity(db, req.user, { entity_type: 'product', entity_id: id, ref_no: f.sku, action: 'updated', description: `Produk dikemas kini: ${f.name}` });
    })();
    res.json(loadProduct(db, id));
  });

  r.delete('/:id', requireAdmin, (req, res) => {
    const id = intId(req.params.id);
    const p = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!p) throw notFound('Produk', 'Product');
    if (db.prepare('SELECT 1 FROM stock_movements WHERE product_id = ? LIMIT 1').get(id)) {
      throw conflict('Produk ini mempunyai sejarah stok. Nyahaktifkan produk ini sebagai ganti.', 'This product has stock history. Deactivate it instead.');
    }
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
    logActivity(db, req.user, { entity_type: 'product', entity_id: id, ref_no: p.sku, action: 'deleted', description: `Produk dipadam: ${p.name}` });
    res.json({ ok: true });
  });

  // Stock adjustment: add, remove, or set to a counted quantity (stock take).
  r.post('/:id/adjust', (req, res) => {
    const id = intId(req.params.id);
    const p = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!p) throw notFound('Produk', 'Product');
    const mode = ['add', 'remove', 'set'].includes(req.body.mode) ? req.body.mode : null;
    if (!mode) throw bad('Jenis pelarasan tidak sah', 'Invalid adjustment type');
    const reason = str(req.body.reason, 500);
    if (!reason) throw bad('Sila nyatakan sebab pelarasan', 'Please give a reason for the adjustment');
    const date = req.body.date ? requireDateField(req.body.date, 'Tarikh', 'Date') : today();
    let delta;
    if (mode === 'set') {
      const n = Number(req.body.quantity);
      if (!Number.isFinite(n) || n < 0) throw bad('Kuantiti tidak sah', 'Quantity is invalid');
      delta = roundQty(roundQty(n) - p.stock_qty);
    } else {
      const q = parseQty(req.body.quantity);
      delta = mode === 'add' ? q : -q;
    }
    if (delta === 0) throw bad('Tiada perubahan pada stok', 'Stock is unchanged');
    if (roundQty(p.stock_qty + delta) < 0) throw bad('Stok tidak boleh menjadi negatif', 'Stock cannot go below zero');
    db.transaction(() => {
      addMovement(db, req.user, { product_id: id, movement_date: date, type: 'adjustment', quantity: delta, unit_cost: p.cost_price, reason });
      recomputeProduct(db, id);
      logActivity(db, req.user, {
        entity_type: 'product',
        entity_id: id,
        ref_no: p.sku,
        action: 'adjusted',
        description: `Pelarasan stok ${p.name}: ${delta > 0 ? '+' : ''}${delta} (${reason})`,
      });
    })();
    res.json(loadProduct(db, id));
  });

  return r;
}

// ---------------------------------------------------------------------------
// Purchases (stock in)
// ---------------------------------------------------------------------------
function loadPurchase(db, id) {
  const pu = db.prepare('SELECT * FROM purchases WHERE id = ?').get(id);
  if (!pu) return null;
  pu.items = db
    .prepare(
      `SELECT pi.*, p.sku, p.name, p.unit FROM purchase_items pi JOIN products p ON p.id = pi.product_id
       WHERE pi.purchase_id = ? ORDER BY pi.sort_order, pi.id`,
    )
    .all(id);
  return pu;
}

export function purchaseRoutes(db) {
  const r = Router();

  r.get('/', (req, res) => {
    const where = [];
    const p = {};
    rangeWhere('pu.purchase_date', req.query, where, p);
    if (req.query.status) (where.push('pu.status = @status'), (p.status = String(req.query.status)));
    if (req.query.product_id) (where.push('EXISTS (SELECT 1 FROM purchase_items x WHERE x.purchase_id = pu.id AND x.product_id = @pid)'), (p.pid = intId(req.query.product_id)));
    const rows = db
      .prepare(
        `SELECT pu.*, (SELECT COUNT(*) FROM purchase_items x WHERE x.purchase_id = pu.id) AS item_count,
          (SELECT GROUP_CONCAT(name, ', ') FROM (SELECT p.name FROM purchase_items x JOIN products p ON p.id = x.product_id WHERE x.purchase_id = pu.id ORDER BY x.sort_order LIMIT 4)) AS item_names
         FROM purchases pu ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
         ORDER BY pu.purchase_date DESC, pu.id DESC`,
      )
      .all(p);
    res.json(rows);
  });

  r.get('/suppliers', (req, res) => {
    res.json(db.prepare("SELECT DISTINCT supplier FROM purchases WHERE supplier IS NOT NULL AND supplier != '' ORDER BY supplier").all().map((x) => x.supplier));
  });

  r.get('/:id', (req, res) => {
    const pu = loadPurchase(db, intId(req.params.id));
    if (!pu) throw notFound('Belian', 'Purchase');
    res.json(pu);
  });

  r.post('/', (req, res) => {
    const purchase_date = requireDateField(req.body.purchase_date || today(), 'Tarikh belian', 'Purchase date');
    const lines = parseLines(db, req.body.items, 'unit_cost');
    const total = lines.reduce((s, l) => s + l.amount, 0);
    const updateSell = req.body.update_sell_price && typeof req.body.update_sell_price === 'object' ? req.body.update_sell_price : {};
    const created = db.transaction(() => {
      const purchase_no = nextNumber(db, 'purchase', purchase_date);
      const info = db
        .prepare(
          `INSERT INTO purchases (purchase_no, purchase_date, supplier, supplier_ref, notes, total, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(purchase_no, purchase_date, str(req.body.supplier, 200), str(req.body.supplier_ref, 100), str(req.body.notes, 2000), total, req.user.id);
      const id = info.lastInsertRowid;
      const ins = db.prepare('INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, amount, sort_order) VALUES (?, ?, ?, ?, ?, ?)');
      for (const l of lines) {
        ins.run(id, l.product_id, l.quantity, l.price, l.amount, l.sort_order);
        addMovement(db, req.user, { product_id: l.product_id, movement_date: purchase_date, type: 'purchase', quantity: l.quantity, unit_cost: l.price, ref_type: 'purchase', ref_id: id, ref_no: purchase_no });
      }
      for (const pid of new Set(lines.map((l) => l.product_id))) {
        recomputeProduct(db, pid);
        if (updateSell[pid] !== undefined) db.prepare('UPDATE products SET sell_price = ? WHERE id = ?').run(sen(updateSell[pid], 'Harga jual', 'Selling price'), pid);
      }
      logActivity(db, req.user, { entity_type: 'purchase', entity_id: id, ref_no: purchase_no, action: 'created', description: `Belian ${rm(total)}${req.body.supplier ? ' daripada ' + str(req.body.supplier, 200) : ''}` });
      return loadPurchase(db, id);
    })();
    res.status(201).json(created);
  });

  r.post('/:id/void', requireAdmin, (req, res) => {
    const id = intId(req.params.id);
    const pu = loadPurchase(db, id);
    if (!pu) throw notFound('Belian', 'Purchase');
    if (pu.status === 'Void') throw bad('Belian ini telah dibatalkan', 'This purchase is already void');
    const reason = str(req.body.reason, 1000);
    if (!reason) throw bad('Sila nyatakan sebab pembatalan', 'Please give a reason for voiding');
    db.transaction(() => {
      assertStockAvailable(db, qtyByProduct(pu.items), {
        ms: 'Belian tidak boleh dibatalkan kerana stok telah dijual/digunakan',
        en: 'Purchase cannot be voided because the stock has already been sold/used',
      });
      db.prepare("UPDATE purchases SET status = 'Void', void_reason = ?, voided_at = datetime('now') WHERE id = ?").run(reason, id);
      db.prepare("UPDATE stock_movements SET status = 'Void' WHERE ref_type = 'purchase' AND ref_id = ?").run(id);
      for (const pid of new Set(pu.items.map((i) => i.product_id))) recomputeProduct(db, pid);
      logActivity(db, req.user, { entity_type: 'purchase', entity_id: id, ref_no: pu.purchase_no, action: 'voided', description: `Belian ${rm(pu.total)} dibatalkan: ${reason}` });
    })();
    res.json(loadPurchase(db, id));
  });

  return r;
}

// ---------------------------------------------------------------------------
// Sales (stock out)
// ---------------------------------------------------------------------------
function loadSale(db, id) {
  const s = db.prepare('SELECT * FROM sales WHERE id = ?').get(id);
  if (!s) return null;
  s.items = db
    .prepare(
      `SELECT si.*, p.sku, p.name, p.unit FROM sale_items si JOIN products p ON p.id = si.product_id
       WHERE si.sale_id = ? ORDER BY si.sort_order, si.id`,
    )
    .all(id);
  return s;
}

export function saleRoutes(db) {
  const r = Router();

  r.get('/', (req, res) => {
    const where = [];
    const p = {};
    rangeWhere('s.sale_date', req.query, where, p);
    if (req.query.status) (where.push('s.status = @status'), (p.status = String(req.query.status)));
    if (req.query.method) (where.push('s.payment_method = @method'), (p.method = String(req.query.method)));
    if (req.query.product_id) (where.push('EXISTS (SELECT 1 FROM sale_items x WHERE x.sale_id = s.id AND x.product_id = @pid)'), (p.pid = intId(req.query.product_id)));
    const rows = db
      .prepare(
        `SELECT s.*, (SELECT COUNT(*) FROM sale_items x WHERE x.sale_id = s.id) AS item_count,
          (SELECT GROUP_CONCAT(name, ', ') FROM (SELECT p.name FROM sale_items x JOIN products p ON p.id = x.product_id WHERE x.sale_id = s.id ORDER BY x.sort_order LIMIT 4)) AS item_names
         FROM sales s ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
         ORDER BY s.sale_date DESC, s.id DESC`,
      )
      .all(p);
    res.json(rows);
  });

  r.get('/:id', (req, res) => {
    const s = loadSale(db, intId(req.params.id));
    if (!s) throw notFound('Jualan', 'Sale');
    res.json(s);
  });

  r.post('/', (req, res) => {
    const sale_date = requireDateField(req.body.sale_date || today(), 'Tarikh jualan', 'Sale date');
    const lines = parseLines(db, req.body.items, 'unit_price');
    const method = PAYMENT_METHODS.includes(req.body.payment_method) ? req.body.payment_method : 'Cash';
    let customer_id = intId(req.body.customer_id);
    let customer_name = str(req.body.customer_name, 200);
    if (customer_id) {
      const c = db.prepare('SELECT id, name FROM customers WHERE id = ?').get(customer_id);
      if (!c) customer_id = null;
      else customer_name = customer_name || c.name;
    }
    const subtotal = lines.reduce((s, l) => s + l.amount, 0);
    const discount_amount = Math.min(sen(req.body.discount_amount, 'Diskaun', 'Discount'), subtotal);
    const total = subtotal - discount_amount;
    const created = db.transaction(() => {
      assertStockAvailable(db, qtyByProduct(lines));
      for (const l of lines) {
        l.unit_cost = l.product.cost_price;
        l.cost_amount = lineAmount(l.quantity, l.unit_cost);
      }
      const cost_total = lines.reduce((s, l) => s + l.cost_amount, 0);
      const sale_no = nextNumber(db, 'sale', sale_date);
      const info = db
        .prepare(
          `INSERT INTO sales (sale_no, sale_date, customer_id, customer_name, payment_method, reference, subtotal, discount_amount, total, cost_total, profit, notes, created_by)
           VALUES (@sale_no, @sale_date, @customer_id, @customer_name, @method, @reference, @subtotal, @discount_amount, @total, @cost_total, @profit, @notes, @uid)`,
        )
        .run({
          sale_no,
          sale_date,
          customer_id: customer_id || null,
          customer_name,
          method,
          reference: str(req.body.reference, 200),
          subtotal,
          discount_amount,
          total,
          cost_total,
          profit: total - cost_total,
          notes: str(req.body.notes, 2000),
          uid: req.user.id,
        });
      const id = info.lastInsertRowid;
      const ins = db.prepare('INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, unit_cost, amount, cost_amount, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
      for (const l of lines) {
        ins.run(id, l.product_id, l.quantity, l.price, l.unit_cost, l.amount, l.cost_amount, l.sort_order);
        addMovement(db, req.user, { product_id: l.product_id, movement_date: sale_date, type: 'sale', quantity: -l.quantity, unit_cost: l.unit_cost, ref_type: 'sale', ref_id: id, ref_no: sale_no });
      }
      for (const pid of new Set(lines.map((l) => l.product_id))) recomputeProduct(db, pid);
      logActivity(db, req.user, { entity_type: 'sale', entity_id: id, ref_no: sale_no, customer_id: customer_id || null, action: 'created', description: `Jualan ${rm(total)}${customer_name ? ' kepada ' + customer_name : ''}` });
      return loadSale(db, id);
    })();
    res.status(201).json(created);
  });

  r.post('/:id/void', requireAdmin, (req, res) => {
    const id = intId(req.params.id);
    const s = loadSale(db, id);
    if (!s) throw notFound('Jualan', 'Sale');
    if (s.status === 'Void') throw bad('Jualan ini telah dibatalkan', 'This sale is already void');
    const reason = str(req.body.reason, 1000);
    if (!reason) throw bad('Sila nyatakan sebab pembatalan', 'Please give a reason for voiding');
    db.transaction(() => {
      db.prepare("UPDATE sales SET status = 'Void', void_reason = ?, voided_at = datetime('now') WHERE id = ?").run(reason, id);
      db.prepare("UPDATE stock_movements SET status = 'Void' WHERE ref_type = 'sale' AND ref_id = ?").run(id);
      for (const pid of new Set(s.items.map((i) => i.product_id))) recomputeProduct(db, pid);
      logActivity(db, req.user, { entity_type: 'sale', entity_id: id, ref_no: s.sale_no, customer_id: s.customer_id, action: 'voided', description: `Jualan ${rm(s.total)} dibatalkan: ${reason}` });
    })();
    res.json(loadSale(db, id));
  });

  return r;
}

// ---------------------------------------------------------------------------
// Summary: stock position + sales / profit / purchases for a period
// ---------------------------------------------------------------------------
export function inventorySummary(db, { from, to, year }) {
  const t = today();
  from = from || t.slice(0, 7) + '-01';
  to = to || t.slice(0, 7) + '-31';
  year = Number(year) || Number(to.slice(0, 4));
  const p = { from, to };
  const one = (sql, params = p) => db.prepare(sql).get(params);

  const stock = one(
    `SELECT COUNT(*) AS products,
       COALESCE(SUM(CASE WHEN stock_qty > 0 THEN ROUND(stock_qty * cost_price) ELSE 0 END),0) AS stock_value,
       COALESCE(SUM(CASE WHEN stock_qty > 0 THEN ROUND(stock_qty * sell_price) ELSE 0 END),0) AS retail_value,
       COALESCE(SUM(CASE WHEN stock_qty <= 0 THEN 1 ELSE 0 END),0) AS out_of_stock,
       COALESCE(SUM(CASE WHEN stock_qty > 0 AND reorder_level > 0 AND stock_qty <= reorder_level THEN 1 ELSE 0 END),0) AS low_stock
     FROM products WHERE active = 1`,
    {},
  );
  const sales = one(
    `SELECT COUNT(*) AS count, COALESCE(SUM(total),0) AS total, COALESCE(SUM(cost_total),0) AS cost, COALESCE(SUM(profit),0) AS profit,
       COALESCE(SUM(discount_amount),0) AS discount
     FROM sales WHERE status = 'Valid' AND sale_date BETWEEN @from AND @to`,
  );
  sales.margin = sales.total ? Math.round((sales.profit / sales.total) * 1000) / 10 : 0;
  const purchases = one("SELECT COUNT(*) AS count, COALESCE(SUM(total),0) AS total FROM purchases WHERE status = 'Valid' AND purchase_date BETWEEN @from AND @to");
  const qty_sold = one(
    "SELECT COALESCE(SUM(si.quantity),0) AS q FROM sale_items si JOIN sales s ON s.id = si.sale_id WHERE s.status = 'Valid' AND s.sale_date BETWEEN @from AND @to",
  ).q;

  const monthly = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, sales: 0, profit: 0, purchases: 0 }));
  const y = String(year);
  for (const row of db
    .prepare("SELECT CAST(substr(sale_date,6,2) AS INTEGER) AS m, SUM(total) AS s, SUM(profit) AS pr FROM sales WHERE status = 'Valid' AND substr(sale_date,1,4) = ? GROUP BY m")
    .all(y)) {
    monthly[row.m - 1].sales = row.s;
    monthly[row.m - 1].profit = row.pr;
  }
  for (const row of db
    .prepare("SELECT CAST(substr(purchase_date,6,2) AS INTEGER) AS m, SUM(total) AS s FROM purchases WHERE status = 'Valid' AND substr(purchase_date,1,4) = ? GROUP BY m")
    .all(y))
    monthly[row.m - 1].purchases = row.s;

  const by_product = db
    .prepare(
      `SELECT p.id, p.sku, p.name, p.unit, p.category, p.stock_qty, SUM(si.quantity) AS quantity, SUM(si.amount) AS revenue,
              SUM(si.cost_amount) AS cost, SUM(si.amount) - SUM(si.cost_amount) AS profit, COUNT(DISTINCT s.id) AS sale_count
       FROM sale_items si JOIN sales s ON s.id = si.sale_id JOIN products p ON p.id = si.product_id
       WHERE s.status = 'Valid' AND s.sale_date BETWEEN @from AND @to
       GROUP BY p.id ORDER BY revenue DESC`,
    )
    .all(p)
    .map((r) => ({ ...r, quantity: roundQty(r.quantity) }));

  const by_method = db
    .prepare("SELECT payment_method AS method, COUNT(*) AS count, SUM(total) AS amount FROM sales WHERE status = 'Valid' AND sale_date BETWEEN @from AND @to GROUP BY payment_method ORDER BY amount DESC")
    .all(p);

  const low_stock = db
    .prepare(
      `SELECT id, sku, name, unit, stock_qty, reorder_level FROM products
       WHERE active = 1 AND (stock_qty <= 0 OR (reorder_level > 0 AND stock_qty <= reorder_level))
       ORDER BY stock_qty <= 0 DESC, (stock_qty - reorder_level), name LIMIT 50`,
    )
    .all();

  const years = db
    .prepare(
      `SELECT DISTINCT y FROM (SELECT substr(sale_date,1,4) AS y FROM sales UNION SELECT substr(purchase_date,1,4) FROM purchases)
       WHERE y IS NOT NULL ORDER BY y DESC`,
    )
    .all()
    .map((r) => Number(r.y));

  return { from, to, year, stock, sales: { ...sales, qty_sold: roundQty(qty_sold) }, purchases, monthly, by_product, by_method, low_stock, years };
}

export function inventoryRoutes(db) {
  const r = Router();
  r.get('/summary', (req, res) => {
    res.json(inventorySummary(db, { from: str(req.query.from, 10), to: str(req.query.to, 10), year: req.query.year }));
  });
  return r;
}
