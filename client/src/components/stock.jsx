// Inventory UI building blocks: product form, stock adjustment, product picker,
// line editor and the purchase / sale entry forms.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Trash2, ChevronDown, PackagePlus, AlertTriangle } from 'lucide-react';
import { useT } from '../lib/i18n.jsx';
import { useSettings, useToast, useFetch } from '../lib/context.jsx';
import { post, put } from '../lib/api.js';
import { Modal, Field, MoneyInput, DateInput, Badge } from './ui.jsx';
import { fmtRM, fmtDate, todayISO } from '../lib/format.js';
import { lineAmount } from '@shared/calc.js';
import { PAYMENT_METHODS } from '@shared/constants.js';

export const fmtQty = (q) => {
  const n = Number(q) || 0;
  return Number.isInteger(n) ? n.toLocaleString('en-MY') : n.toLocaleString('en-MY', { maximumFractionDigits: 2 });
};
const qtyText = (q, unit) => `${fmtQty(q)}${unit ? ' ' + unit : ''}`;
const cleanQty = (v) => String(v).replace(/[^0-9.]/g, '');

/** Gross margin % of a selling price over cost (null when no price). */
export const marginPct = (sell, cost) => (sell > 0 ? Math.round(((sell - cost) / sell) * 1000) / 10 : null);

export function StockStatusBadge({ status }) {
  const { t } = useT();
  const tone = { ok: 'green', low: 'amber', out: 'red' }[status] || 'slate';
  return <Badge tone={tone}>{t(`stock.status.${status}`)}</Badge>;
}

// ---------------------------------------------------------------------------
// Product form
// ---------------------------------------------------------------------------
const EMPTY_PRODUCT = { sku: '', name: '', category: '', unit: '', cost_price: 0, sell_price: 0, reorder_level: '', notes: '', active: true, opening_qty: '' };

export function ProductFormModal({ open, onClose, product, onSaved }) {
  const { t } = useT();
  const toast = useToast();
  const { settings } = useSettings();
  const [f, setF] = useState(EMPTY_PRODUCT);
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const editing = !!product?.id;
  useEffect(() => {
    if (!open) return;
    setErr({});
    setF(editing ? { ...EMPTY_PRODUCT, ...Object.fromEntries(Object.entries(product).map(([k, v]) => [k, v ?? ''])), active: !!product.active } : EMPTY_PRODUCT);
  }, [open, product, editing]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (!f.name.trim()) return setErr({ name: t('val.required') });
    setBusy(true);
    try {
      const saved = editing ? await put(`/products/${product.id}`, f) : await post('/products', f);
      toast.success(editing ? t('common.saved') : t('prod.created', { no: saved.sku }));
      onSaved?.(saved);
      onClose();
    } catch (e2) {
      toast.error(e2);
    } finally {
      setBusy(false);
    }
  };
  const cats = settings?.product_categories || [];
  const m = marginPct(f.sell_price, f.cost_price);
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={editing ? `${t('prod.edit')} - ${product.sku}` : t('prod.new')}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button className="btn-primary" form="product-form" disabled={busy}>
            {t('common.save')}
          </button>
        </>
      }
    >
      <form id="product-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label={t('prod.name')} required error={err.name} className="sm:col-span-2">
          <input className={`input ${err.name ? 'input-error' : ''}`} value={f.name} onChange={set('name')} autoFocus placeholder={t('prod.namePh')} />
        </Field>
        <Field label={t('prod.sku')} hint={editing ? null : t('prod.skuHint')}>
          <input className="input font-mono uppercase" value={f.sku} onChange={(e) => setF({ ...f, sku: e.target.value.toUpperCase() })} maxLength={40} />
        </Field>
        <Field label={t('prod.category')}>
          <input className="input" list="product-cats" value={f.category} onChange={set('category')} />
          <datalist id="product-cats">
            {cats.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label={t('prod.unit')}>
          <input className="input" value={f.unit} onChange={set('unit')} placeholder={t('prod.unitPh')} />
        </Field>
        <Field label={t('prod.reorderLevel')} hint={t('prod.reorderHint')}>
          <input className="input num" inputMode="decimal" value={f.reorder_level} onChange={(e) => setF({ ...f, reorder_level: cleanQty(e.target.value) })} />
        </Field>
        <Field label={t('prod.costPrice')} hint={editing && product.last_movement_date ? t('prod.costAuto') : t('prod.costHint')}>
          <MoneyInput value={f.cost_price} onChange={(v) => setF({ ...f, cost_price: v })} />
        </Field>
        <Field label={t('prod.sellPrice')} hint={m !== null ? `${t('prod.margin')}: ${m}%` : null}>
          <MoneyInput value={f.sell_price} onChange={(v) => setF({ ...f, sell_price: v })} />
        </Field>
        {!editing && (
          <Field label={t('prod.openingQty')} hint={t('prod.openingHint')}>
            <input className="input num" inputMode="decimal" value={f.opening_qty} onChange={(e) => setF({ ...f, opening_qty: cleanQty(e.target.value) })} placeholder="0" />
          </Field>
        )}
        {editing && (
          <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300" checked={!!f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> {t('prod.active')}
          </label>
        )}
        <Field label={t('common.notes')} className="sm:col-span-2">
          <textarea className="input" rows={2} value={f.notes} onChange={set('notes')} />
        </Field>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Stock adjustment (add / remove / stock take)
// ---------------------------------------------------------------------------
export function AdjustStockModal({ open, onClose, product, onSaved }) {
  const { t } = useT();
  const toast = useToast();
  const [f, setF] = useState({ mode: 'add', quantity: '', reason: '', date: todayISO() });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setF({ mode: 'add', quantity: '', reason: '', date: todayISO() });
  }, [open]);
  if (!product) return null;
  const q = Number(f.quantity) || 0;
  const after = f.mode === 'set' ? q : f.mode === 'add' ? product.stock_qty + q : product.stock_qty - q;
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const saved = await post(`/products/${product.id}/adjust`, f);
      toast.success(t('stock.adjusted'));
      onSaved?.(saved);
      onClose();
    } catch (e2) {
      toast.error(e2);
    } finally {
      setBusy(false);
    }
  };
  const reasons = t('stock.reasonList').split('|');
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={`${t('stock.adjust')} - ${product.name}`}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button className="btn-primary" form="adjust-form" disabled={busy || f.quantity === '' || !f.reason.trim() || after < 0}>
            {t('common.save')}
          </button>
        </>
      }
    >
      <form id="adjust-form" onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 text-sm font-medium">
          {['add', 'remove', 'set'].map((m) => (
            <button key={m} type="button" onClick={() => setF({ ...f, mode: m })} className={`rounded-md px-2 py-1.5 ${f.mode === m ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600'}`}>
              {t(`stock.mode.${m}`)}
            </button>
          ))}
        </div>
        <Field label={f.mode === 'set' ? t('stock.countedQty') : t('items.qty')} required hint={`${t('stock.current')}: ${qtyText(product.stock_qty, product.unit)}`}>
          <input className="input num" inputMode="decimal" value={f.quantity} onChange={(e) => setF({ ...f, quantity: cleanQty(e.target.value) })} autoFocus />
        </Field>
        <div className={`rounded-lg px-3 py-2 text-sm ${after < 0 ? 'bg-red-50 text-red-700' : 'bg-slate-50 text-slate-700'}`}>
          {t('stock.after')}: <span className="num font-semibold">{qtyText(Math.round(after * 100) / 100, product.unit)}</span>
        </div>
        <Field label={t('stock.reason')} required>
          <input className="input" list="adjust-reasons" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} />
          <datalist id="adjust-reasons">
            {reasons.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
        </Field>
        <Field label={t('common.date')}>
          <DateInput value={f.date} onChange={(v) => setF({ ...f, date: v })} />
        </Field>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Searchable product picker
// ---------------------------------------------------------------------------
export function ProductPicker({ products, value, onChange, onAddNew, invalid, showStock = true }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const h = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);
  const selected = products.find((p) => p.id === Number(value));
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return products.filter((p) => !n || [p.name, p.sku, p.category].filter(Boolean).join(' ').toLowerCase().includes(n)).slice(0, 60);
  }, [products, q]);
  return (
    <div className="relative" ref={ref}>
      <button type="button" className={`input flex items-center justify-between text-left ${invalid ? 'input-error' : ''}`} onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open}>
        <span className={`truncate ${selected ? '' : 'text-slate-400'}`}>{selected ? `${selected.name} (${selected.sku})` : t('prod.select')}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
      </button>
      {open && (
        <div className="absolute z-40 mt-1 w-full min-w-[260px] rounded-lg border border-slate-200 bg-white shadow-lg">
          <div className="border-b border-slate-100 p-2">
            <input className="input" autoFocus placeholder={t('prod.searchPh')} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <ul className="max-h-64 overflow-y-auto py-1" role="listbox">
            {list.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-brand-50 ${p.id === Number(value) ? 'bg-brand-50' : ''}`}
                  onClick={() => {
                    onChange(p);
                    setOpen(false);
                    setQ('');
                  }}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-slate-800">{p.name}</span>
                    <span className="block text-xs text-slate-500">
                      {p.sku} · {fmtRM(p.sell_price)}
                    </span>
                  </span>
                  {showStock && <span className={`num shrink-0 text-xs ${p.stock_qty <= 0 ? 'text-red-600' : 'text-slate-500'}`}>{qtyText(p.stock_qty, p.unit)}</span>}
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="px-3 py-3 text-sm text-slate-500">{t('common.noResults')}</li>}
          </ul>
          {onAddNew && (
            <div className="border-t border-slate-100 p-1">
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50"
                onClick={() => {
                  setOpen(false);
                  onAddNew();
                }}
              >
                <PackagePlus className="h-4 w-4" /> {t('prod.new')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Purchase / sale entry
// ---------------------------------------------------------------------------
const newLine = () => ({ key: Math.random().toString(36).slice(2), product_id: '', quantity: '1', price: 0 });

/**
 * kind: 'purchase' (price = unit cost, stock goes up) or 'sale' (price = selling price, stock goes down)
 */
export function StockEntryModal({ kind, open, onClose, onSaved }) {
  const { t } = useT();
  const toast = useToast();
  const isSale = kind === 'sale';
  const products = useFetch(open ? '/products?active=1' : null);
  const suppliers = useFetch(open && !isSale ? '/purchases/suppliers' : null);
  const customers = useFetch(open && isSale ? '/customers' : null);
  const [head, setHead] = useState({});
  const [lines, setLines] = useState([newLine()]);
  const [discount, setDiscount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [adding, setAdding] = useState(null); // line index waiting for a new product
  useEffect(() => {
    if (!open) return;
    setHead({ date: todayISO(), supplier: '', supplier_ref: '', customer_name: '', payment_method: 'Cash', reference: '', notes: '' });
    setLines([newLine()]);
    setDiscount(0);
    setShowErrors(false);
  }, [open]);

  const all = products.data || [];
  const byId = useMemo(() => new Map(all.map((p) => [p.id, p])), [all]);
  const setLine = (i, patch) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const pick = (i, p) => setLine(i, { product_id: p.id, price: isSale ? p.sell_price : p.cost_price });

  // Quantity requested per product across lines (sales can't exceed stock).
  const wanted = new Map();
  for (const l of lines) if (l.product_id) wanted.set(l.product_id, (wanted.get(l.product_id) || 0) + (Number(l.quantity) || 0));
  const shortOf = (p) => isSale && p && (wanted.get(p.id) || 0) > p.stock_qty + 1e-9;

  const subtotal = lines.reduce((s, l) => s + lineAmount(l.quantity, l.price), 0);
  const disc = Math.min(discount, subtotal);
  const total = subtotal - disc;
  const cost = isSale ? lines.reduce((s, l) => s + lineAmount(l.quantity, byId.get(l.product_id)?.cost_price || 0), 0) : 0;

  const lineErr = (l) => !l.product_id || !(Number(l.quantity) > 0) || shortOf(byId.get(l.product_id));
  const submit = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (lines.some(lineErr)) return toast.error(t('val.fixErrors'));
    setBusy(true);
    try {
      const items = lines.map((l) => ({ product_id: l.product_id, quantity: Number(l.quantity), [isSale ? 'unit_price' : 'unit_cost']: l.price }));
      const body = isSale
        ? { sale_date: head.date, customer_name: head.customer_name, customer_id: customers.data?.find((c) => c.name === head.customer_name)?.id, payment_method: head.payment_method, reference: head.reference, discount_amount: disc, notes: head.notes, items }
        : { purchase_date: head.date, supplier: head.supplier, supplier_ref: head.supplier_ref, notes: head.notes, items };
      const saved = await post(isSale ? '/sales' : '/purchases', body);
      toast.success(t(isSale ? 'sale.created' : 'pur.created', { no: isSale ? saved.sale_no : saved.purchase_no }));
      onSaved?.(saved);
      onClose();
    } catch (e2) {
      toast.error(e2);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={t(isSale ? 'sale.new' : 'pur.new')}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button className={isSale ? 'btn-success' : 'btn-primary'} form="stock-entry" disabled={busy}>
            {t(isSale ? 'sale.save' : 'pur.save')}
          </button>
        </>
      }
    >
      <form id="stock-entry" onSubmit={submit} className="space-y-5" noValidate>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={t('common.date')} required>
            <DateInput value={head.date} onChange={(v) => setHead({ ...head, date: v })} />
          </Field>
          {isSale ? (
            <>
              <Field label={t('sale.customer')} hint={t('sale.customerHint')}>
                <input className="input" list="sale-customers" value={head.customer_name || ''} onChange={(e) => setHead({ ...head, customer_name: e.target.value })} />
                <datalist id="sale-customers">
                  {(customers.data || []).map((c) => (
                    <option key={c.id} value={c.name} />
                  ))}
                </datalist>
              </Field>
              <Field label={t('pay.method')}>
                <select className="input" value={head.payment_method} onChange={(e) => setHead({ ...head, payment_method: e.target.value })}>
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {t(`pm.${m}`)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t('sale.reference')}>
                <input className="input" value={head.reference || ''} onChange={(e) => setHead({ ...head, reference: e.target.value })} />
              </Field>
            </>
          ) : (
            <>
              <Field label={t('pur.supplier')} className="lg:col-span-2">
                <input className="input" list="pur-suppliers" value={head.supplier || ''} onChange={(e) => setHead({ ...head, supplier: e.target.value })} />
                <datalist id="pur-suppliers">
                  {(suppliers.data || []).map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </Field>
              <Field label={t('pur.supplierRef')}>
                <input className="input" value={head.supplier_ref || ''} onChange={(e) => setHead({ ...head, supplier_ref: e.target.value })} placeholder={t('pur.supplierRefPh')} />
              </Field>
            </>
          )}
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-800">{t('stock.items')}</h4>
            {all.length === 0 && !products.loading && <span className="text-xs text-amber-700">{t('prod.noneYet')}</span>}
          </div>
          <div className="space-y-2">
            {lines.map((l, i) => {
              const p = byId.get(l.product_id);
              const short = shortOf(p);
              const bad = showErrors && lineErr(l);
              return (
                <div key={l.key} className={`rounded-lg border p-3 ${bad ? 'border-red-300 bg-red-50/40' : 'border-slate-200 bg-slate-50/50'}`}>
                  <div className="grid gap-2 sm:grid-cols-12 sm:items-end">
                    <div className="sm:col-span-5">
                      <label className="label text-xs">{t('prod.product')}</label>
                      <ProductPicker products={all} value={l.product_id} onChange={(prod) => pick(i, prod)} onAddNew={() => setAdding(i)} invalid={showErrors && !l.product_id} />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label text-xs">
                        {t('items.qty')} {p?.unit && <span className="font-normal text-slate-400">({p.unit})</span>}
                      </label>
                      <input className={`input num text-right ${short || (showErrors && !(Number(l.quantity) > 0)) ? 'input-error' : ''}`} inputMode="decimal" value={l.quantity} onChange={(e) => setLine(i, { quantity: cleanQty(e.target.value) })} />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="label text-xs">{t(isSale ? 'items.unitPrice' : 'pur.unitCost')}</label>
                      <MoneyInput value={l.price} onChange={(v) => setLine(i, { price: v })} />
                    </div>
                    <div className="flex items-end gap-1 sm:col-span-3">
                      <div className="flex-1">
                        <label className="label text-xs">{t('items.amount')}</label>
                        <div className="num rounded-lg bg-white px-3 py-2 text-right text-sm font-semibold text-slate-800">{fmtRM(lineAmount(l.quantity, l.price))}</div>
                      </div>
                      <button type="button" className="mb-1 rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" onClick={() => setLines((ls) => (ls.length > 1 ? ls.filter((_, j) => j !== i) : [newLine()]))} aria-label={t('common.delete')}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {p && (
                    <div className={`mt-1.5 flex flex-wrap gap-x-4 text-xs ${short ? 'font-medium text-red-600' : 'text-slate-500'}`}>
                      <span>
                        {short && <AlertTriangle className="mr-1 inline h-3.5 w-3.5" />}
                        {t('stock.inStock')}: {qtyText(p.stock_qty, p.unit)}
                        {short && ` — ${t('stock.notEnough')}`}
                      </span>
                      {isSale ? (
                        <span>
                          {t('prod.costPrice')}: {fmtRM(p.cost_price)}
                          {l.price > 0 && l.price < p.cost_price && <span className="ml-1 font-medium text-amber-700">({t('sale.belowCost')})</span>}
                        </span>
                      ) : (
                        <span>
                          {t('prod.avgCostNow')}: {fmtRM(p.cost_price)}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <button type="button" className="btn-secondary btn-sm mt-2" onClick={() => setLines((ls) => [...ls, newLine()])}>
            <Plus className="h-3.5 w-3.5" /> {t('items.add')}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('common.notes')}>
            <textarea className="input" rows={3} value={head.notes || ''} onChange={(e) => setHead({ ...head, notes: e.target.value })} />
          </Field>
          <div className="space-y-2 rounded-lg bg-slate-50 p-4 text-sm">
            {isSale && (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('doc.subtotal')}</span>
                  <span className="num">{fmtRM(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500">{t('doc.discount')}</span>
                  <MoneyInput className="w-36" value={discount} onChange={setDiscount} />
                </div>
              </>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
              <span>{t('common.total')}</span>
              <span className="num">{fmtRM(total)}</span>
            </div>
            {isSale && total > 0 && (
              <div className="flex justify-between text-xs text-slate-500">
                <span>{t('sale.estProfit')}</span>
                <span className={`num font-medium ${total - cost < 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                  {fmtRM(total - cost)} ({marginPct(total, cost)}%)
                </span>
              </div>
            )}
          </div>
        </div>
      </form>
      <ProductFormModal
        open={adding !== null}
        onClose={() => setAdding(null)}
        onSaved={(p) => {
          products.setData((xs) => [...(xs || []), p]);
          if (adding !== null) pick(adding, p);
        }}
      />
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Purchase / sale detail (read-only, with void for admins)
// ---------------------------------------------------------------------------
export function StockDocModal({ kind, id, onClose, onVoid, isAdmin }) {
  const { t } = useT();
  const isSale = kind === 'sale';
  const { data: d, loading } = useFetch(id ? `/${isSale ? 'sales' : 'purchases'}/${id}` : null);
  return (
    <Modal
      open={!!id}
      onClose={onClose}
      size="lg"
      title={d ? `${t(isSale ? 'sale.sale' : 'pur.purchase')} ${isSale ? d.sale_no : d.purchase_no}` : t('common.loading')}
      footer={
        <>
          {d && isAdmin && d.status === 'Valid' && (
            <button className="btn-secondary mr-auto text-red-600" onClick={() => onVoid(d)}>
              {t('stock.void')}
            </button>
          )}
          <button className="btn-secondary" onClick={() => window.print()}>
            {t('common.print')}
          </button>
          <button className="btn-primary" onClick={onClose}>
            {t('common.close')}
          </button>
        </>
      }
    >
      {loading || !d ? (
        <p className="py-6 text-center text-sm text-slate-500">{t('common.loading')}</p>
      ) : (
        <div className="space-y-4 text-sm">
          <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
            <div>
              <span className="text-slate-500">{t('common.date')}:</span> {fmtDate(isSale ? d.sale_date : d.purchase_date)}
            </div>
            <div>
              <span className="text-slate-500">{t('common.status')}:</span> <StatusBadgeLite status={d.status} />
            </div>
            {isSale ? (
              <>
                <div>
                  <span className="text-slate-500">{t('sale.customer')}:</span> {d.customer_name || t('sale.walkIn')}
                </div>
                <div>
                  <span className="text-slate-500">{t('pay.method')}:</span> {t(`pm.${d.payment_method}`)}
                  {d.reference && ` (${d.reference})`}
                </div>
              </>
            ) : (
              <>
                <div>
                  <span className="text-slate-500">{t('pur.supplier')}:</span> {d.supplier || '-'}
                </div>
                <div>
                  <span className="text-slate-500">{t('pur.supplierRef')}:</span> {d.supplier_ref || '-'}
                </div>
              </>
            )}
          </div>
          {d.status === 'Void' && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-red-700">
              {t('stock.voidedReason')}: {d.void_reason}
            </div>
          )}
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  <th className="th">{t('prod.product')}</th>
                  <th className="th text-right">{t('items.qty')}</th>
                  <th className="th text-right">{t(isSale ? 'items.unitPrice' : 'pur.unitCost')}</th>
                  <th className="th text-right">{t('items.amount')}</th>
                  {isSale && <th className="th hidden text-right sm:table-cell">{t('sale.profit')}</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {d.items.map((it) => (
                  <tr key={it.id}>
                    <td className="td">
                      <div className="font-medium text-slate-800">{it.name}</div>
                      <div className="font-mono text-xs text-slate-500">{it.sku}</div>
                    </td>
                    <td className="td num text-right">{qtyText(it.quantity, it.unit)}</td>
                    <td className="td num text-right">{fmtRM(isSale ? it.unit_price : it.unit_cost)}</td>
                    <td className="td num text-right font-medium">{fmtRM(it.amount)}</td>
                    {isSale && <td className="td num hidden text-right text-emerald-700 sm:table-cell">{fmtRM(it.amount - it.cost_amount)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="ml-auto max-w-xs space-y-1">
            {isSale && (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('doc.subtotal')}</span>
                  <span className="num">{fmtRM(d.subtotal)}</span>
                </div>
                {d.discount_amount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">{t('doc.discount')}</span>
                    <span className="num">-{fmtRM(d.discount_amount)}</span>
                  </div>
                )}
              </>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-1 text-base font-bold">
              <span>{t('common.total')}</span>
              <span className="num">{fmtRM(d.total)}</span>
            </div>
            {isSale && (
              <>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>{t('sale.cogs')}</span>
                  <span className="num">{fmtRM(d.cost_total)}</span>
                </div>
                <div className="flex justify-between text-xs font-medium text-emerald-700">
                  <span>{t('sale.profit')}</span>
                  <span className="num">
                    {fmtRM(d.profit)} {d.total > 0 && `(${marginPct(d.total, d.cost_total)}%)`}
                  </span>
                </div>
              </>
            )}
          </div>
          {d.notes && <p className="whitespace-pre-line text-slate-600">{d.notes}</p>}
        </div>
      )}
    </Modal>
  );
}

function StatusBadgeLite({ status }) {
  const { t } = useT();
  return <Badge tone={status === 'Void' ? 'red' : 'green'}>{t(`st.${status}`)}</Badge>;
}
