import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ShoppingCart, Ban, Sheet, Truck, Coins } from 'lucide-react';
import { useT } from '../lib/i18n.jsx';
import { useAuth, useFetch, useSettings } from '../lib/context.jsx';
import { qs } from '../lib/api.js';
import DataTable, { FilterSelect } from '../components/DataTable.jsx';
import { PageHeader, StatCard, StatusBadge, ErrorState } from '../components/ui.jsx';
import { DateRangeFilter, initialRange } from '../components/forms.jsx';
import { StockEntryModal, StockDocModal } from '../components/stock.jsx';
import { fmtDate, fmtRM } from '../lib/format.js';
import { exportExcel } from '../lib/excel.js';
import { useVoid } from './Sales.jsx';

export default function Purchases() {
  const { t } = useT();
  const { isAdmin } = useAuth();
  const { settings } = useSettings();
  const [params, setParams] = useSearchParams();
  const [range, setRange] = useState(() => initialRange('thisYear'));
  const [status, setStatus] = useState('');
  const [supplier, setSupplier] = useState('');
  const [entry, setEntry] = useState(false);
  const [openId, setOpenId] = useState(null);
  const { data, loading, error, reload } = useFetch(`/purchases${qs({ from: range.from, to: range.to, status })}`);

  useEffect(() => {
    if (params.get('new')) setEntry(true);
    if (params.get('open')) setOpenId(Number(params.get('open')));
    if (params.get('new') || params.get('open')) setParams({}, { replace: true });
  }, [params, setParams]);

  const voidPurchase = useVoid('purchase', () => {
    setOpenId(null);
    reload();
  });

  if (error) return <ErrorState error={error} onRetry={reload} />;
  const rows = (data || []).filter((r) => !supplier || r.supplier === supplier);
  const valid = rows.filter((r) => r.status === 'Valid');
  const total = valid.reduce((a, r) => a + r.total, 0);
  const suppliers = [...new Set((data || []).map((r) => r.supplier).filter(Boolean))].sort();
  const bySupplier = Object.entries(valid.reduce((m, r) => ((m[r.supplier || '-'] = (m[r.supplier || '-'] || 0) + r.total), m), {})).sort((a, b) => b[1] - a[1]);

  const excel = () =>
    exportExcel({
      filename: `belian-${range.from}-${range.to}.xlsx`,
      sheetName: t('nav.purchases'),
      title: t('pur.listTitle'),
      period: `${fmtDate(range.from)} - ${fmtDate(range.to)}`,
      businessName: settings.business_name,
      columns: [
        { label: t('pur.no'), value: (r) => r.purchase_no },
        { label: t('common.date'), value: (r) => fmtDate(r.purchase_date) },
        { label: t('pur.supplier'), value: (r) => r.supplier || '', width: 26 },
        { label: t('pur.supplierRef'), value: (r) => r.supplier_ref || '' },
        { label: t('stock.items'), value: (r) => r.item_names, width: 36 },
        { label: t('common.total'), value: (r) => r.total, type: 'money' },
      ],
      rows: valid,
      totalsRow: [t('common.total'), '', '', '', '', 'SUM'],
    });

  return (
    <div>
      <PageHeader
        title={t('nav.purchases')}
        subtitle={t('pur.subtitle')}
        actions={
          <>
            <DateRangeFilter value={range} onChange={setRange} presets={['thisMonth', 'lastMonth', 'thisYear', 'lastYear', 'month', 'year', 'all', 'custom']} />
            <button className="btn-primary" onClick={() => setEntry(true)}>
              <ShoppingCart className="h-4 w-4" /> {t('pur.new')}
            </button>
          </>
        }
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard icon={Coins} tone="amber" label={t('pur.total')} value={fmtRM(total)} hint={t('pur.nPurchases', { n: valid.length })} />
        <StatCard icon={Truck} tone="slate" label={t('pur.suppliers')} value={bySupplier.filter(([k]) => k !== '-').length} hint={bySupplier[0] ? `${t('pur.topSupplier')}: ${bySupplier[0][0]}` : null} />
        <StatCard icon={ShoppingCart} label={t('pur.avg')} value={fmtRM(valid.length ? Math.round(total / valid.length) : 0)} />
      </div>
      <div className="mt-5">
        <DataTable
          storageKey="purchases"
          rows={rows}
          loading={loading}
          searchText={(r) => [r.purchase_no, r.supplier, r.supplier_ref, r.item_names].join(' ')}
          filters={
            <>
              <FilterSelect value={supplier} onChange={setSupplier} placeholder={t('pur.allSuppliers')} options={suppliers.map((s) => ({ value: s, label: s }))} />
              <FilterSelect value={status} onChange={setStatus} placeholder={t('common.allStatuses')} options={['Valid', 'Void'].map((v) => ({ value: v, label: t(`st.${v}`) }))} />
            </>
          }
          toolbarRight={
            <button className="btn-secondary btn-sm" onClick={excel} disabled={!valid.length}>
              <Sheet className="h-3.5 w-3.5" /> Excel
            </button>
          }
          defaultSort={{ key: 'purchase_date', dir: 'desc' }}
          onRowClick={(r) => setOpenId(r.id)}
          emptyTitle={t('pur.none')}
          emptyMessage={t('pur.noneHint')}
          emptyAction={
            <button className="btn-primary" onClick={() => setEntry(true)}>
              <ShoppingCart className="h-4 w-4" /> {t('pur.new')}
            </button>
          }
          footer={(list) => (
            <tr>
              <td className="td" colSpan={2}>
                {t('common.total')} ({list.filter((r) => r.status === 'Valid').length})
              </td>
              <td className="td hidden md:table-cell" />
              <td className="td num text-right">{fmtRM(list.filter((r) => r.status === 'Valid').reduce((a, r) => a + r.total, 0))}</td>
              <td className="td" colSpan={2} />
            </tr>
          )}
          columns={[
            { key: 'purchase_no', label: t('pur.no'), sort: (r) => r.id, render: (r) => <span className="font-medium text-brand-700">{r.purchase_no}</span> },
            {
              key: 'purchase_date',
              label: t('common.date'),
              sort: (r) => `${r.purchase_date}-${String(r.id).padStart(8, '0')}`,
              render: (r) => (
                <div>
                  <div>{fmtDate(r.purchase_date)}</div>
                  <div className="max-w-[16rem] truncate text-xs text-slate-500">
                    {r.supplier || '-'}
                    {r.supplier_ref && ` · ${r.supplier_ref}`}
                  </div>
                </div>
              ),
            },
            { key: 'item_names', label: t('stock.items'), hide: 'md', render: (r) => <div className="max-w-xs truncate">{r.item_names}</div> },
            { key: 'total', label: t('common.total'), align: 'right', render: (r) => <span className={r.status === 'Void' ? 'text-slate-400 line-through' : 'font-semibold text-slate-800'}>{fmtRM(r.total)}</span> },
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
                      voidPurchase(r);
                    }}
                  >
                    <Ban className="h-4 w-4" />
                  </button>
                ) : null,
            },
          ]}
        />
      </div>
      <StockEntryModal kind="purchase" open={entry} onClose={() => setEntry(false)} onSaved={(d) => (reload(), setOpenId(d.id))} />
      <StockDocModal kind="purchase" id={openId} onClose={() => setOpenId(null)} onVoid={voidPurchase} isAdmin={isAdmin} />
    </div>
  );
}
