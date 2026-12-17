// Stock ledger helpers. Product stock and average cost are always derived from
// the valid rows of stock_movements, so voiding a purchase or sale is simply a
// matter of marking its movements Void and recomputing the products involved.
import { bad, isDate } from './http.js';

/** Quantities are kept to 2 decimal places (same precision as line amounts). */
export const roundQty = (n) => Math.round((Number(n) || 0) * 100) / 100;

/** Parse a positive quantity from a request body. */
export function parseQty(v, label = 'Kuantiti', labelEn = 'Quantity') {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0 || n > 1e9) throw bad(`${label} mesti lebih daripada 0`, `${labelEn} must be greater than 0`);
  const q = roundQty(n);
  if (q <= 0) throw bad(`${label} mesti lebih daripada 0`, `${labelEn} must be greater than 0`);
  return q;
}

export function requireDateField(v, label, labelEn) {
  if (!isDate(v)) throw bad(`${label} tidak sah`, `${labelEn} is invalid`);
  return v;
}

/**
 * Rebuild stock_qty and the weighted average cost of a product by replaying its
 * valid movements in date order. When the product has never received costed
 * stock, the cost price entered on the product is kept.
 */
export function recomputeProduct(db, productId) {
  const rows = db
    .prepare("SELECT quantity, unit_cost FROM stock_movements WHERE product_id = ? AND status = 'Valid' ORDER BY movement_date, id")
    .all(productId);
  let qty = 0;
  let avg = null;
  for (const m of rows) {
    if (m.quantity > 0) {
      avg = qty <= 0 || avg === null ? m.unit_cost : (qty * avg + m.quantity * m.unit_cost) / (qty + m.quantity);
    }
    qty = roundQty(qty + m.quantity);
  }
  if (avg === null) {
    db.prepare("UPDATE products SET stock_qty = ?, updated_at = datetime('now') WHERE id = ?").run(qty, productId);
  } else {
    db.prepare("UPDATE products SET stock_qty = ?, cost_price = ?, updated_at = datetime('now') WHERE id = ?").run(qty, Math.round(avg), productId);
  }
}

export function addMovement(db, user, m) {
  db.prepare(
    `INSERT INTO stock_movements (product_id, movement_date, type, quantity, unit_cost, ref_type, ref_id, ref_no, reason, user_id, user_name)
     VALUES (@product_id, @movement_date, @type, @quantity, @unit_cost, @ref_type, @ref_id, @ref_no, @reason, @user_id, @user_name)`,
  ).run({
    ref_type: null,
    ref_id: null,
    ref_no: null,
    reason: null,
    ...m,
    quantity: roundQty(m.quantity),
    unit_cost: Math.round(m.unit_cost || 0),
    user_id: user?.id ?? null,
    user_name: user?.name ?? null,
  });
}

/** Sum quantities per product_id: [{product_id, quantity}] -> Map(id -> qty). */
export function qtyByProduct(items) {
  const map = new Map();
  for (const it of items) map.set(it.product_id, roundQty((map.get(it.product_id) || 0) + it.quantity));
  return map;
}

/**
 * Throw a 409 listing every product whose stock would fall below zero after
 * removing the given quantities.
 */
export function assertStockAvailable(db, needed, { ms = 'Stok tidak mencukupi', en = 'Not enough stock' } = {}) {
  const short = [];
  for (const [id, q] of needed) {
    const p = db.prepare('SELECT name, unit, stock_qty FROM products WHERE id = ?').get(id);
    if (p && roundQty(p.stock_qty - q) < 0) short.push({ ...p, needed: q });
  }
  if (short.length) {
    const list = short.map((p) => `${p.name} (${p.stock_qty}${p.unit ? ' ' + p.unit : ''} / ${p.needed})`).join(', ');
    const err = bad(`${ms}: ${list}`, `${en}: ${list}`, { products: short.map((p) => p.name) });
    err.status = 409;
    throw err;
  }
}
