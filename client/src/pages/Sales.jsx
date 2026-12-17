import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShoppingBag, TrendingUp, Percent, Receipt, ShoppingCart, PackageX, Ban, Sheet, AlertTriangle } from 'lucide-react';
import { useT } from '../lib/i18n.jsx';
import { useAuth, useConfirm, useFetch, useSettings, useToast } from '../lib/context.jsx';
import { post, qs } from '../lib/api.js';
import DataTable, { FilterSelect } from '../components/DataTable.jsx';
import { PageHeader, Card, StatCard, StatusBadge, ErrorState, Tabs, EmptyState } from '../components/ui.jsx';
import { DateRangeFilter, initialRange } from '../components/forms.jsx';
import { StockEntryModal, StockDocModal, fmtQty, marginPct } from '../components/stock.jsx';
import Chart, { SERIES } from '../components/Chart.jsx';
import { PAYMENT_METHODS } from '@shared/constants.js';
import { fmtDate, fmtRM, MONTHS_SHORT } from '../lib/format.js';
import { exportExcel } from '../lib/excel.js';

export function useVoid(kind, after) {
  const { t } = useT();
  const toast = useToast();
  const confirm = useConfirm();
  return async (d) => {
    const no = kind === 'sale' ? d.sale_no : d.purchase_no;
    const reason = await confirm({
      title: t('stock.voidTitle', { no }),
      message: t(kind === 'sale' ? 'sale.voidMsg' : 'pur.voidMsg', { no, amount: fmtRM(d.total) }),
      input: t('rec.voidReason'),
      inputRequired: true,
      danger: true,
      confirmText: t('stock.void'),
    });
    if (!reason) return;
    try {
      await post(`/${kind === 'sale' ? 'sales' : 'purchases'}/${d.id}/void`, { reason });
      toast.success(t('stock.voided', { no }));
      after?.();
    } catch (e) {
      toast.error(e);
    }
  };
}

export default function Sales() {
  const { t, lang } = useT();
  const nav = useNavigate();
  const { isAdmin } = useAuth();
  const { settings } = useSettings();
  const [params, setParams] = useSearchParams();
  const [range, setRange] = useState(() => initialRange('thisMonth'));
  const [method, setMethod] = useState('');
  const [status, setStatus] = useState('');
  const [tab, setTab] = useState('list');
  const [entry, setEntry] = useState(false);
  const [openId, setOpenId] = useState(null);

  const summary = useFetch(`/inventory/summary${qs({ from: range.from, to: range.to, year: range.preset === 'year' || range.preset === 'month' ? range.year : undefined })}`);
  const sales = useFetch(`/sales${qs({ from: range.from, to: range.to, method, status })}`);

  useEffect(() => {
    if (params.get('new')) setEntry(true);
    if (params.get('open')) setOpenId(Number(params.get('open')));
    if (params.get('new') || params.get('open')) setParams({}, { replace: true });
  }, [params, setParams]);

  const refresh = () => {
    summary.reload();
    sales.reload();
  };
  const voidSale = useVoid('sale', () => {
    setOpenId(null);
    refresh();
  });

  const chart = useMemo(() => {
    if (!summary.data) return null;
    return {
      labels: MONTHS_SHORT[lang],
      datasets: [
        { label: t('sale.sales'), data: summary.data.monthly.map((m) => m.sales), color: SERIES[0] },
        { label: t('sale.profit'), data: summary.data.monthly.map((m) => m.profit), color: SERIES[2] },
        { label: t('nav.purchases'), data: summary.data.monthly.map((m) => m.purchases), color: SERIES[1] },
      ],
    };
  }, [summary.data, lang, t]);

  if (summary.error) return <ErrorState error={summary.error} onRetry={refresh} />;
  const s = summary.data;
  const period = `${fmtDate(range.from)} - ${fmtDate(range.to)}`;

  const excelSales = () =>
    exportExcel({
      filename: `jualan-${range.from}-${range.to}.xlsx`,
      sheetName: t('nav.sales'),
      title: t('sale.listTitle'),
      period,
      businessName: settings.business_name,
      columns: [
        { label: t('sale.no'), value: (r) => r.sale_no },
        { label: t('common.date'), value: (r) => fmtDate(r.sale_date) },
        { label: t('sale.customer'), value: (r) => r.customer_name || t('sale.walkIn'), width: 24 },
        { label: t('stock.items'), value: (r) => r.item_names, width: 36 },
        { label: t('pay.method'), value: (r) => t(`pm.${r.payment_method}`) },
        { label: t('common.total'), value: (r) => r.total, type: 'money' },
        { label: t('sale.cogs'), value: (r) => r.cost_total, type: 'money' },
        { label: t('sale.profit'), value: (r) => r.profit, type: 'money' },
      ],
      rows: (sales.data || []).filter((r) => r.status === 'Valid'),
      summary: s && [
        [t('sale.sales'), fmtRM(s.sales.total)],
        [t('sale.profit'), `${fmtRM(s.sales.profit)} (${s.sales.margin}%)`],
      ],
      totalsRow: [t('common.total'), '', '', '', '', 'SUM', 'SUM', 'SUM'],
    });
  const excelProducts = () =>
    exportExcel({
      filename: `jualan-ikut-produk-${range.from}-${range.to}.xlsx`,
      sheetName: t('sale.byProduct'),
      title: t('sale.byProduct'),
      period,
      businessName: settings.business_name,
      columns: [
        { label: t('prod.sku'), value: (r) => r.sku },
        { label: t('prod.product'), value: (r) => r.name, width: 32 },
        { label: t('sale.qtySold'), value: (r) => r.quantity, type: 'number' },
        { label: t('sale.sales'), value: (r) => r.revenue, type: 'money' },
        { label: t('sale.cogs'), value: (r) => r.cost, type: 'money' },
        { label: t('sale.profit'), value: (r) => r.profit, type: 'money' },
        { label: t('stock.qty'), value: (r) => r.stock_qty, type: 'number' },
      ],
      rows: s?.by_product || [],
      totalsRow: [t('common.total'), '', 'SUM', 'SUM', 'SUM', 'SUM', ''],
    });

  const top = (s?.by_product || []).slice(0, 8);

  return (
    <div>
      <PageHeader
        title={t('nav.sales')}
        subtitle={t('sale.subtitle')}
        actions={
          <>
            <DateRangeFilter value={range} onChange={setRange} presets={['today', 'thisMonth', 'lastMonth', 'thisYear', 'lastYear', 'month', 'year', 'all', 'custom']} years={s?.years} />
            <button className="btn-success" onClick={() => setEntry(true)}>
              <ShoppingBag className="h-4 w-4" /> {t('sale.new')}
            </button>
          </>
        }
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard icon={ShoppingBag} label={t('sale.sales')} value={s ? fmtRM(s.sales.total) : '...'} hint={s && t('sale.nSales', { n: s.sales.count })} />
        <StatCard icon={TrendingUp} tone="green" label={t('sale.grossProfit')} value={s ? fmtRM(s.sales.profit) : '...'} hint={t('sale.profitHint')} />
        <StatCard icon={Percent} tone="violet" label={t('sale.margin')} value={s ? `${s.sales.margin}%` : '...'} hint={s && `${t('sale.cogs')}: ${fmtRM(s.sales.cost)}`} />
        <StatCard icon={Receipt} tone="slate" label={t('sale.avgSale')} value={s ? fmtRM(s.sales.count ? Math.round(s.sales.total / s.sales.count) : 0) : '...'} hint={s && t('sale.unitsSold', { n: fmtQty(s.sales.qty_sold) })} />
        <StatCard icon={ShoppingCart} tone="amber" label={t('nav.purchases')} value={s ? fmtRM(s.purchases.total) : '...'} hint={s && t('pur.nPurchases', { n: s.purchases.count })} onClick={() => nav('/purchases')} />
        <StatCard
          icon={PackageX}
          tone="red"
          label={t('stock.alerts')}
          value={s ? s.stock.low_stock + s.stock.out_of_stock : '...'}
          hint={s && `${t('stock.status.low')}: ${s.stock.low_stock} · ${t('stock.status.out')}: ${s.stock.out_of_stock}`}
          onClick={() => nav('/inventory')}
        />
      </div>

      {s && (
        <div className="mt-5 grid gap-5 xl:grid-cols-5">
          <Card title={`${t('sale.monthly')} ${s.year}`} className="xl:col-span-3">
            <Chart labels={chart.labels} datasets={chart.datasets} money height={260} />
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-xs text-slate-500">{t('common.viewTable')}</summary>
              <div className="mt-2 overflow-x-auto">
                <table className="min-w-full text-xs">
                  <thead>
                    <tr className="text-slate-500">
                      <th className="py-1 text-left">{t('reports.period')}</th>
                      <th className="py-1 text-right">{t('sale.sales')}</th>
                      <th className="py-1 text-right">{t('sale.profit')}</th>
                      <th className="py-1 text-right">{t('nav.purchases')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.monthly.map((m) => (
                      <tr key={m.month} className="border-t border-slate-100">
                        <td className="py-1">{MONTHS_SHORT[lang][m.month - 1]}</td>
                        <td className="num py-1 text-right">{fmtRM(m.sales)}</td>
                        <td className="num py-1 text-right">{fmtRM(m.profit)}</td>
                        <td className="num py-1 text-right">{fmtRM(m.purchases)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </Card>
          <Card title={t('sale.topProducts')} className="xl:col-span-2" pad={false}>
            {top.length === 0 ? (
              <EmptyState title={t('sale.noneInPeriod')} />
            ) : (
              <ul className="divide-y divide-slate-100">
                {top.map((p, i) => (
                  <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="w-5 text-center text-xs font-semibold text-slate-400">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <Link to={`/inventory/${p.id}`} className="block truncate text-sm font-medium text-slate-800 hover:text-brand-700">
                        {p.name}
                      </Link>
                      <div className="text-xs text-slate-500">
                        {fmtQty(p.quantity)} {p.unit} · {t('sale.profit')} {fmtRM(p.profit)}
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                        <div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${Math.max(3, (p.revenue / top[0].revenue) * 100)}%` }} />
                      </div>
                    </div>
                    <span className="num text-sm font-semibold text-slate-800">{fmtRM(p.revenue)}</span>
                  </li>
                ))}
              </ul>
            )}
            {s.low_stock.length > 0 && (
              <div className="border-t border-slate-100 px-4 py-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                  <AlertTriangle className="h-3.5 w-3.5" /> {t('stock.reorderSoon')}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {s.low_stock.slice(0, 10).map((p) => (
                    <Link key={p.id} to={`/inventory/${p.id}`} className={`rounded-full px-2 py-0.5 text-xs ring-1 ring-inset ${p.stock_qty <= 0 ? 'bg-red-50 text-red-700 ring-red-200' : 'bg-amber-50 text-amber-800 ring-amber-200'}`}>
                      {p.name}: {fmtQty(p.stock_qty)}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      <div className="mt-6">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'list', label: t('sale.list'), count: sales.data?.length },
            { value: 'products', label: t('sale.byProduct'), count: s?.by_product.length },
          ]}
        />
        {tab === 'list' ? (
          <DataTable
            storageKey="sales"
            rows={sales.data}
            loading={sales.loading}
            searchText={(r) => [r.sale_no, r.customer_name, r.item_names, r.reference].join(' ')}
            filters={
              <>
                <FilterSelect value={method} onChange={setMethod} placeholder={t('pay.allMethods')} options={PAYMENT_METHODS.map((m) => ({ value: m, label: t(`pm.${m}`) }))} />
                <FilterSelect value={status} onChange={setStatus} placeholder={t('common.allStatuses')} options={['Valid', 'Void'].map((v) => ({ value: v, label: t(`st.${v}`) }))} />
              </>
            }
            toolbarRight={
              <button className="btn-secondary btn-sm" onClick={excelSales} disabled={!sales.data?.length}>
                <Sheet className="h-3.5 w-3.5" /> Excel
              </button>
            }
            defaultSort={{ key: 'sale_date', dir: 'desc' }}
            onRowClick={(r) => setOpenId(r.id)}
            emptyTitle={t('sale.noneInPeriod')}
            emptyAction={
              <button className="btn-success" onClick={() => setEntry(true)}>
                <ShoppingBag className="h-4 w-4" /> {t('sale.new')}
              </button>
            }
            footer={(list) => {
              const v = list.filter((r) => r.status === 'Valid');
              return (
                <tr>
                  <td className="td" colSpan={2}>
                    {t('common.total')} ({v.length})
                  </td>
                  <td className="td hidden md:table-cell" />
                  <td className="td num text-right">{fmtRM(v.reduce((a, r) => a + r.total, 0))}</td>
                  <td className="td num hidden text-right sm:table-cell">{fmtRM(v.reduce((a, r) => a + r.profit, 0))}</td>
                  <td className="td" colSpan={2} />
                </tr>
              );
            }}
            columns={[
              { key: 'sale_no', label: t('sale.no'), sort: (r) => r.id, render: (r) => <span className="font-medium text-brand-700">{r.sale_no}</span> },
              {
                key: 'sale_date',
                label: t('common.date'),
                sort: (r) => `${r.sale_date}-${String(r.id).padStart(8, '0')}`,
                render: (r) => (
                  <div>
                    <div>{fmtDate(r.sale_date)}</div>
                    <div className="max-w-[16rem] truncate text-xs text-slate-500">{r.customer_name || t('sale.walkIn')}</div>
                  </div>
                ),
              },
              {
                key: 'item_names',
                label: t('stock.items'),
                hide: 'md',
                render: (r) => (
                  <div className="max-w-xs">
                    <div className="truncate">{r.item_names}</div>
                    <div className="text-xs text-slate-500">{t(`pm.${r.payment_method}`)}</div>
                  </div>
                ),
              },
              { key: 'total', label: t('common.total'), align: 'right', render: (r) => <span className={r.status === 'Void' ? 'text-slate-400 line-through' : 'font-semibold text-slate-800'}>{fmtRM(r.total)}</span> },
              {
                key: 'profit',
                label: t('sale.profit'),
                align: 'right',
                hide: 'sm',
                render: (r) =>
                  r.status === 'Void' ? '-' : (
                    <span className={r.profit < 0 ? 'text-red-600' : 'text-emerald-700'}>
                      {fmtRM(r.profit)}
                      <span className="ml-1 text-xs text-slate-400">{r.total > 0 ? `${marginPct(r.total, r.cost_total)}%` : ''}</span>
                    </span>
                  ),
              },
              { key: 'status', label: t('common.status'), render: (r) => <StatusBadge status={r.status} /> },
              {
                key: 'void',
                label: '',
                sort: false,
                render: (r) =>
                  isAdmin && r.status === 'Valid' ? (
                    <button
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title={t('stock.void')}
                      onClick={(e) => {
                        e.stopPropagation();
                        voidSale(r);
                      }}
                    >
                      <Ban className="h-4 w-4" />
                    </button>
                  ) : null,
              },
            ]}
          />
        ) : (
          <DataTable
            storageKey="sales-products"
            rows={s?.by_product}
            loading={summary.loading}
            searchText={(r) => [r.sku, r.name, r.category].join(' ')}
            toolbarRight={
              <button className="btn-secondary btn-sm" onClick={excelProducts} disabled={!s?.by_product.length}>
                <Sheet className="h-3.5 w-3.5" /> Excel
              </button>
            }
            defaultSort={{ key: 'revenue', dir: 'desc' }}
            onRowClick={(r) => nav(`/inventory/${r.id}`)}
            emptyTitle={t('sale.noneInPeriod')}
            footer={(list) => (
              <tr>
                <td className="td">{t('common.total')}</td>
                <td className="td hidden sm:table-cell" />
                <td className="td num text-right">{fmtRM(list.reduce((a, r) => a + r.revenue, 0))}</td>
                <td className="td num hidden text-right md:table-cell">{fmtRM(list.reduce((a, r) => a + r.cost, 0))}</td>
                <td className="td num text-right">{fmtRM(list.reduce((a, r) => a + r.profit, 0))}</td>
                <td className="td hidden md:table-cell" />
                <td className="td hidden sm:table-cell" />
              </tr>
            )}
            columns={[
              {
                key: 'name',
                label: t('prod.product'),
                render: (r) => (
                  <div>
                    <div className="font-medium text-slate-800">{r.name}</div>
                    <div className="font-mono text-xs text-slate-500">{r.sku}</div>
                  </div>
                ),
              },
              { key: 'quantity', label: t('sale.qtySold'), align: 'right', hide: 'sm', render: (r) => `${fmtQty(r.quantity)} ${r.unit || ''}` },
              { key: 'revenue', label: t('sale.sales'), align: 'right', render: (r) => <span className="font-semibold">{fmtRM(r.revenue)}</span> },
              { key: 'cost', label: t('sale.cogs'), align: 'right', hide: 'md', render: (r) => fmtRM(r.cost) },
              { key: 'profit', label: t('sale.profit'), align: 'right', render: (r) => <span className={r.profit < 0 ? 'text-red-600' : 'text-emerald-700'}>{fmtRM(r.profit)}</span> },
              { key: 'margin', label: t('sale.margin'), align: 'right', hide: 'md', sort: (r) => marginPct(r.revenue, r.cost), render: (r) => `${marginPct(r.revenue, r.cost) ?? 0}%` },
              { key: 'stock_qty', label: t('stock.qty'), align: 'right', hide: 'sm', render: (r) => <span className={r.stock_qty <= 0 ? 'text-red-600' : ''}>{fmtQty(r.stock_qty)}</span> },
            ]}
          />
        )}
      </div>
      <StockEntryModal kind="sale" open={entry} onClose={() => setEntry(false)} onSaved={(d) => (refresh(), setOpenId(d.id))} />
      <StockDocModal kind="sale" id={openId} onClose={() => setOpenId(null)} onVoid={voidSale} isAdmin={isAdmin} />
    </div>
  );
}
