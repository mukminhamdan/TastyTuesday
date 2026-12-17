import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Package, PackagePlus, Boxes, Coins, Tag, AlertTriangle, PackageX, SlidersHorizontal, Pencil, Trash2, ArrowLeft, Sheet, TrendingUp, ShoppingCart } from 'lucide-react';
import { useT } from '../lib/i18n.jsx';
import { useAuth, useConfirm, useFetch, useSettings, useToast } from '../lib/context.jsx';
import { del } from '../lib/api.js';
import DataTable, { FilterSelect } from '../components/DataTable.jsx';
import { PageHeader, Card, StatCard, StatusBadge, Loading, ErrorState, InfoRow, Badge } from '../components/ui.jsx';
import { ProductFormModal, AdjustStockModal, StockStatusBadge, fmtQty, marginPct } from '../components/stock.jsx';
import { fmtRM, fmtDate, fmtDateTime, todayISO } from '../lib/format.js';
import { exportExcel } from '../lib/excel.js';

export default function Inventory() {
  const { t } = useT();
  const nav = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const { isAdmin } = useAuth();
  const { settings } = useSettings();
  const [params, setParams] = useSearchParams();
  const { data, loading, error, reload } = useFetch('/products');
  const [modal, setModal] = useState(null);
  const [adjust, setAdjust] = useState(null);
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState(params.get('status') || '');
  const [showInactive, setShowInactive] = useState(false);

  useEffect(() => {
    if (params.get('new')) {
      setModal({});
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const remove = async (p) => {
    if (!(await confirm({ title: t('prod.deleteTitle'), message: p.name, danger: true, confirmText: t('common.delete') }))) return;
    try {
      await del(`/products/${p.id}`);
      toast.success(t('common.deleted'));
      reload();
    } catch (e) {
      toast.error(e);
    }
  };

  if (error) return <ErrorState error={error} onRetry={reload} />;
  const all = data || [];
  const active = all.filter((p) => p.active);
  const rows = all.filter((p) => (showInactive || p.active) && (!category || p.category === category) && (!status || p.stock_status === status));
  const cats = [...new Set(all.map((p) => p.category).filter(Boolean))].sort();
  const sum = (k) => active.reduce((s, p) => s + Math.max(0, p[k]), 0);
  const low = active.filter((p) => p.stock_status === 'low').length;
  const out = active.filter((p) => p.stock_status === 'out').length;

  const excel = () =>
    exportExcel({
      filename: `stok-${todayISO()}.xlsx`,
      sheetName: t('nav.inventory'),
      title: t('stock.listTitle'),
      period: fmtDate(todayISO()),
      businessName: settings.business_name,
      columns: [
        { label: t('prod.sku'), value: (p) => p.sku },
        { label: t('prod.name'), value: (p) => p.name, width: 32 },
        { label: t('prod.category'), value: (p) => p.category || '' },
        { label: t('prod.unit'), value: (p) => p.unit || '' },
        { label: t('stock.qty'), value: (p) => p.stock_qty, type: 'number' },
        { label: t('prod.reorderLevel'), value: (p) => p.reorder_level, type: 'number' },
        { label: t('prod.costPrice'), value: (p) => p.cost_price, type: 'money' },
        { label: t('prod.sellPrice'), value: (p) => p.sell_price, type: 'money' },
        { label: t('stock.value'), value: (p) => Math.max(0, p.stock_value), type: 'money' },
        { label: t('common.status'), value: (p) => t(`stock.status.${p.stock_status}`) },
      ],
      rows,
      summary: [
        [t('stock.valueCost'), fmtRM(sum('stock_value'))],
        [t('stock.valueRetail'), fmtRM(sum('retail_value'))],
      ],
      totalsRow: [t('common.total'), '', '', '', '', '', '', '', 'SUM', ''],
    });

  return (
    <div>
      <PageHeader
        title={t('nav.inventory')}
        subtitle={t('stock.subtitle')}
        actions={
          <>
            <button className="btn-secondary" onClick={excel} disabled={!rows.length}>
              <Sheet className="h-4 w-4" /> Excel
            </button>
            <button className="btn-secondary" onClick={() => nav('/purchases?new=1')}>
              <ShoppingCart className="h-4 w-4" /> {t('pur.new')}
            </button>
            <button className="btn-primary" onClick={() => setModal({})}>
              <PackagePlus className="h-4 w-4" /> {t('prod.new')}
            </button>
          </>
        }
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={Boxes} label={t('stock.activeProducts')} value={active.length} hint={t('stock.unitsInStock', { n: fmtQty(sum('stock_qty')) })} />
        <StatCard icon={Coins} tone="violet" label={t('stock.valueCost')} value={fmtRM(sum('stock_value'))} hint={t('stock.valueCostHint')} />
        <StatCard icon={Tag} tone="green" label={t('stock.valueRetail')} value={fmtRM(sum('retail_value'))} hint={t('stock.potentialProfit', { amount: fmtRM(sum('retail_value') - sum('stock_value')) })} />
        <StatCard icon={AlertTriangle} tone="amber" label={t('stock.status.low')} value={low} hint={t('stock.lowHint')} onClick={() => setStatus(status === 'low' ? '' : 'low')} />
        <StatCard icon={PackageX} tone="red" label={t('stock.status.out')} value={out} hint={t('stock.outHint')} onClick={() => setStatus(status === 'out' ? '' : 'out')} />
      </div>
      <div className="mt-5">
        <DataTable
          storageKey="products"
          rows={rows}
          loading={loading}
          searchText={(p) => [p.sku, p.name, p.category].join(' ')}
          searchPlaceholder={t('prod.searchPh')}
          filters={
            <>
              <FilterSelect value={category} onChange={setCategory} placeholder={t('prod.allCategories')} options={cats.map((c) => ({ value: c, label: c }))} />
              <FilterSelect value={status} onChange={setStatus} placeholder={t('common.allStatuses')} options={['ok', 'low', 'out'].map((s) => ({ value: s, label: t(`stock.status.${s}`) }))} />
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <input type="checkbox" className="h-3.5 w-3.5 rounded border-slate-300" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} /> {t('prod.showInactive')}
              </label>
            </>
          }
          defaultSort={{ key: 'name', dir: 'asc' }}
          onRowClick={(p) => nav(`/inventory/${p.id}`)}
          onEdit={(p) => setModal(p)}
          onDelete={isAdmin ? remove : undefined}
          emptyTitle={t('prod.empty')}
          emptyMessage={t('prod.emptyHint')}
          emptyAction={
            <button className="btn-primary" onClick={() => setModal({})}>
              <PackagePlus className="h-4 w-4" /> {t('prod.new')}
            </button>
          }
          footer={(list) => (
            <tr>
              <td className="td" colSpan={2}>
                {t('common.total')} ({list.length})
              </td>
              <td className="td hidden md:table-cell" colSpan={2} />
              <td className="td hidden sm:table-cell" />
              <td className="td num text-right">{fmtRM(list.reduce((s, p) => s + Math.max(0, p.stock_value), 0))}</td>
              <td className="td" colSpan={3} />
            </tr>
          )}
          columns={[
            {
              key: 'name',
              label: t('prod.product'),
              render: (p) => (
                <div className={p.active ? '' : 'opacity-50'}>
                  <div className="font-medium text-slate-800">{p.name}</div>
                  <div className="text-xs text-slate-500">
                    <span className="font-mono">{p.sku}</span>
                    {p.category && ` · ${p.category}`}
                    {!p.active && ` · ${t('settings.inactive')}`}
                  </div>
                </div>
              ),
            },
            {
              key: 'stock_qty',
              label: t('stock.qty'),
              align: 'right',
              render: (p) => (
                <span className={`font-semibold ${p.stock_status === 'out' ? 'text-red-600' : p.stock_status === 'low' ? 'text-amber-700' : 'text-slate-800'}`}>
                  {fmtQty(p.stock_qty)} <span className="text-xs font-normal text-slate-500">{p.unit}</span>
                </span>
              ),
            },
            { key: 'cost_price', label: t('prod.costPrice'), align: 'right', hide: 'md', render: (p) => fmtRM(p.cost_price) },
            { key: 'sell_price', label: t('prod.sellPrice'), align: 'right', hide: 'md', render: (p) => fmtRM(p.sell_price) },
            {
              key: 'margin',
              label: t('prod.margin'),
              align: 'right',
              hide: 'sm',
              sort: (p) => marginPct(p.sell_price, p.cost_price),
              render: (p) => {
                const m = marginPct(p.sell_price, p.cost_price);
                return m === null ? '-' : <span className={m < 0 ? 'text-red-600' : ''}>{m}%</span>;
              },
            },
            { key: 'stock_value', label: t('stock.value'), align: 'right', render: (p) => fmtRM(Math.max(0, p.stock_value)) },
            { key: 'stock_status', label: t('common.status'), sort: (p) => ({ out: 0, low: 1, ok: 2 })[p.stock_status], render: (p) => <StockStatusBadge status={p.stock_status} /> },
            {
              key: 'adjust',
              label: '',
              sort: false,
              render: (p) => (
                <button
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-brand-700"
                  title={t('stock.adjust')}
                  onClick={(e) => {
                    e.stopPropagation();
                    setAdjust(p);
                  }}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>
              ),
            },
          ]}
        />
      </div>
      <ProductFormModal open={!!modal} product={modal?.id ? modal : null} onClose={() => setModal(null)} onSaved={reload} />
      <AdjustStockModal open={!!adjust} product={adjust} onClose={() => setAdjust(null)} onSaved={reload} />
    </div>
  );
}

const MOVE_TONE = { opening: 'slate', purchase: 'blue', sale: 'green', adjustment: 'amber' };

export function ProductDetail() {
  const { id } = useParams();
  const { t } = useT();
  const nav = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const { isAdmin } = useAuth();
  const { data: p, loading, error, reload } = useFetch(`/products/${id}`);
  const [edit, setEdit] = useState(false);
  const [adjust, setAdjust] = useState(false);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !p) return <Loading />;

  const remove = async () => {
    if (!(await confirm({ title: t('prod.deleteTitle'), message: p.name, danger: true, confirmText: t('common.delete') }))) return;
    try {
      await del(`/products/${p.id}`);
      toast.success(t('common.deleted'));
      nav('/inventory');
    } catch (e) {
      toast.error(e);
    }
  };
  const refLink = (m) => (m.ref_type === 'sale' ? `/sales?open=${m.ref_id}` : m.ref_type === 'purchase' ? `/purchases?open=${m.ref_id}` : null);

  return (
    <div>
      <PageHeader
        back={
          <Link to="/inventory" className="mb-1 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-700">
            <ArrowLeft className="h-4 w-4" /> {t('nav.inventory')}
          </Link>
        }
        title={p.name}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span className="font-mono">{p.sku}</span>
            {p.category && <Badge>{p.category}</Badge>}
            <StockStatusBadge status={p.stock_status} />
            {!p.active && <Badge tone="red">{t('settings.inactive')}</Badge>}
          </span>
        }
        actions={
          <>
            <button className="btn-primary" onClick={() => setAdjust(true)}>
              <SlidersHorizontal className="h-4 w-4" /> {t('stock.adjust')}
            </button>
            <button className="btn-secondary" onClick={() => setEdit(true)}>
              <Pencil className="h-4 w-4" /> {t('common.edit')}
            </button>
            {isAdmin && (
              <button className="btn-secondary text-red-600" onClick={remove}>
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </>
        }
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Package} label={t('stock.qty')} value={`${fmtQty(p.stock_qty)} ${p.unit || ''}`} hint={p.reorder_level ? `${t('prod.reorderLevel')}: ${fmtQty(p.reorder_level)}` : null} tone={p.stock_status === 'ok' ? 'brand' : p.stock_status === 'low' ? 'amber' : 'red'} />
        <StatCard icon={Coins} tone="violet" label={t('stock.value')} value={fmtRM(Math.max(0, p.stock_value))} hint={`${t('prod.costPrice')}: ${fmtRM(p.cost_price)}`} />
        <StatCard icon={ShoppingCart} tone="slate" label={t('prod.totalPurchased')} value={fmtQty(p.totals.qty_purchased)} hint={fmtRM(p.totals.purchased_value)} />
        <StatCard icon={TrendingUp} tone="green" label={t('prod.totalSold')} value={fmtQty(p.totals.qty_sold)} hint={`${fmtRM(p.totals.revenue)} · ${t('sale.profit')} ${fmtRM(p.totals.profit)}`} />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card title={t('prod.details')}>
          <dl>
            <InfoRow label={t('prod.unit')}>{p.unit}</InfoRow>
            <InfoRow label={t('prod.costPrice')}>{fmtRM(p.cost_price)}</InfoRow>
            <InfoRow label={t('prod.sellPrice')}>{fmtRM(p.sell_price)}</InfoRow>
            <InfoRow label={t('prod.margin')}>{marginPct(p.sell_price, p.cost_price) !== null ? `${marginPct(p.sell_price, p.cost_price)}%` : '-'}</InfoRow>
            <InfoRow label={t('stock.lastMovement')}>{fmtDate(p.last_movement_date)}</InfoRow>
            <InfoRow label={t('common.notes')}>{p.notes}</InfoRow>
          </dl>
        </Card>
        <Card title={t('stock.ledger')} pad={false} className="lg:col-span-2">
          {p.movements.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">{t('stock.noMovements')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100">
                <thead className="bg-slate-50/80">
                  <tr>
                    <th className="th">{t('common.date')}</th>
                    <th className="th">{t('stock.type')}</th>
                    <th className="th hidden sm:table-cell">{t('stock.refReason')}</th>
                    <th className="th text-right">{t('stock.change')}</th>
                    <th className="th hidden text-right md:table-cell">{t('stock.unitCost')}</th>
                    <th className="th text-right">{t('stock.balance')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {p.movements.map((m) => (
                    <tr key={m.id} className={m.status === 'Void' ? 'text-slate-400 line-through' : ''}>
                      <td className="td whitespace-nowrap" title={fmtDateTime(m.created_at) + (m.user_name ? ` · ${m.user_name}` : '')}>
                        {fmtDate(m.movement_date)}
                      </td>
                      <td className="td">
                        <Badge tone={MOVE_TONE[m.type]}>{t(`stock.move.${m.type}`)}</Badge>
                        {m.status === 'Void' && <StatusBadge status="Void" className="ml-1" />}
                      </td>
                      <td className="td hidden sm:table-cell">
                        {refLink(m) ? (
                          <Link to={refLink(m)} className="font-medium text-brand-700 hover:underline">
                            {m.ref_no}
                          </Link>
                        ) : (
                          <span className="text-slate-600">{m.reason || '-'}</span>
                        )}
                      </td>
                      <td className={`td num text-right font-semibold ${m.quantity > 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                        {m.quantity > 0 ? '+' : ''}
                        {fmtQty(m.quantity)}
                      </td>
                      <td className="td num hidden text-right md:table-cell">{fmtRM(m.unit_cost)}</td>
                      <td className="td num text-right">{m.balance === null ? '-' : fmtQty(m.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
      <ProductFormModal open={edit} product={p} onClose={() => setEdit(false)} onSaved={reload} />
      <AdjustStockModal open={adjust} product={p} onClose={() => setAdjust(false)} onSaved={reload} />
    </div>
  );
}
