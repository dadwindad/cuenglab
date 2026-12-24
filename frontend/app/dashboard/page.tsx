'use client';

import { useState, useEffect } from 'react';
import { Package, AlertTriangle, ArrowUpRight, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { exportXlsx } from '@/lib/exportXlsx';
import { Button } from '@/components/ui/button';
import VirtualLab from '@/components/VirtualLab';

function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse bg-slate-200 rounded-xl', className)} />;
}

export default function DashboardPage() {
  const { t } = useLanguage();
  const [data, setData] = useState<{ materials: any[]; recentWithdrawals: any[] }>({ materials: [], recentWithdrawals: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const res = await fetch('/cuenglab/api/materials/stock-status');
      if (res.ok) setData(await res.json());
      else toast.error(t('common.error'));
    } catch {
      toast.error(t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  const lowStockMaterials = data.materials.filter((m: any) => m.current_stock <= m.min_stock);

  const exportLowStock = () =>
    exportXlsx<any>('low-stock', lowStockMaterials, [
      [t('dashboard.table_material'), m => m.name],
      [t('dashboard.table_current_stock'), m => m.current_stock],
      [t('dashboard.table_min_stock'), m => m.min_stock],
      ['Unit', m => m.unit],
      [t('materials.table_location'), m => m.location_note],
    ]).catch(() => toast.error(t('common.error')));

  if (loading) return (
    <div className="space-y-5">
      <Skeleton className="h-8 w-40" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24" />)}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-slate-900">{t('dashboard.title')}</h1>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Link href="/dashboard/materials" className="block group">
          <div className="bg-white rounded-xl border border-slate-200 border-l-4 border-l-indigo-500 p-5 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 flex items-center justify-center flex-shrink-0">
                <Package className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500 font-medium">{t('dashboard.total_materials')}</p>
                <p className="text-3xl font-bold text-slate-900 leading-none mt-1">{data.materials.length}</p>
              </div>
            </div>
          </div>
        </Link>

        <div className="bg-white rounded-xl border border-slate-200 border-l-4 border-l-red-500 p-5">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-red-50 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <p className="text-sm text-slate-500 font-medium">{t('dashboard.low_stock_alerts')}</p>
              <p className="text-3xl font-bold text-red-600 leading-none mt-1">{lowStockMaterials.length}</p>
            </div>
          </div>
        </div>

        <Link href="/dashboard/withdraw" className="block bg-white rounded-xl border border-slate-200 border-l-4 border-l-emerald-500 p-5 hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0">
              <ArrowUpRight className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 font-medium">{t('dashboard.recent_withdrawals')}</p>
              <p className="text-3xl font-bold text-slate-900 leading-none mt-1">{data.recentWithdrawals.length}</p>
            </div>
          </div>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 min-w-0">
          <VirtualLab onStockChange={fetchData} />
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200">
          <div className="flex items-center justify-between gap-2 px-5 py-3 border-b border-slate-100">
            <h2 className="min-w-0 text-sm font-semibold text-slate-800">{t('dashboard.low_stock_materials')}</h2>
            <Button variant="outline" size="sm" className="flex-shrink-0" onClick={exportLowStock} disabled={lowStockMaterials.length === 0}>
              <Download className="w-3.5 h-3.5 mr-1.5" /> Export Excel
            </Button>
          </div>
          {lowStockMaterials.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-slate-400">{t('dashboard.no_low_stock')}</p>
          ) : (
            <ul className="max-h-[520px] overflow-y-auto divide-y divide-slate-100">
              {lowStockMaterials.map((m: any) => (
                <li key={m.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <span className="min-w-0 truncate font-medium text-slate-800" title={m.name}>{m.name}</span>
                  <span className="flex-shrink-0 whitespace-nowrap">
                    <span className="font-semibold text-red-600">{m.current_stock} {m.unit}</span>
                    <span className="text-xs text-slate-400"> / {t('dashboard.table_min_stock')} {m.min_stock}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
