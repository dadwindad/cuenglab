'use client';

import { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Package, AlertTriangle, ArrowUpRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import Link from 'next/link';
import { cn, formatDateTime } from '@/lib/utils';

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

  if (loading) return (
    <div className="space-y-5">
      <Skeleton className="h-8 w-40" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24" />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {[...Array(2)].map((_, i) => <Skeleton key={i} className="h-64" />)}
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

        <div className="bg-white rounded-xl border border-slate-200 border-l-4 border-l-emerald-500 p-5">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0">
              <ArrowUpRight className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 font-medium">{t('dashboard.recent_withdrawals')}</p>
              <p className="text-3xl font-bold text-slate-900 leading-none mt-1">{data.recentWithdrawals.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-800">{t('dashboard.low_stock_materials')}</h2>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('dashboard.table_material')}</TableHead>
                  <TableHead>{t('dashboard.table_current_stock')}</TableHead>
                  <TableHead>{t('dashboard.table_min_stock')}</TableHead>
                  <TableHead>{t('dashboard.table_status')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lowStockMaterials.map((m: any) => (
                  <TableRow key={m.id} className="hover:bg-slate-50">
                    <TableCell className="font-medium">{m.name}</TableCell>
                    <TableCell className="text-red-600 font-semibold">{m.current_stock} {m.unit}</TableCell>
                    <TableCell className="text-slate-500">{m.min_stock} {m.unit}</TableCell>
                    <TableCell>
                      <Badge variant="destructive" className="text-xs">{t('dashboard.status_low_stock')}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {lowStockMaterials.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="py-12 text-center">
                      <div className="flex flex-col items-center gap-2 text-slate-400">
                        <Package className="w-10 h-10 text-slate-200" />
                        <span className="text-sm">{t('dashboard.no_low_stock')}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-800">{t('dashboard.recent_withdrawals_in_use')}</h2>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('dashboard.table_material')}</TableHead>
                  <TableHead>{t('dashboard.table_user')}</TableHead>
                  <TableHead>{t('dashboard.table_quantity')}</TableHead>
                  <TableHead>{t('dashboard.table_time')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.recentWithdrawals.slice(0, 5).map((tx: any) => (
                  <TableRow key={tx.id} className="hover:bg-slate-50">
                    <TableCell className="font-medium">{tx.material_name}</TableCell>
                    <TableCell className="text-slate-600">{tx.user_name}</TableCell>
                    <TableCell className="font-semibold">{tx.quantity}</TableCell>
                    <TableCell className="text-xs text-slate-400">{formatDateTime(tx.timestamp)}</TableCell>
                  </TableRow>
                ))}
                {data.recentWithdrawals.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="py-12 text-center">
                      <div className="flex flex-col items-center gap-2 text-slate-400">
                        <ArrowUpRight className="w-10 h-10 text-slate-200" />
                        <span className="text-sm">{t('dashboard.no_recent_withdrawals')}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  );
}
