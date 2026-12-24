'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Pagination } from '@/components/Pagination';
import toast from 'react-hot-toast';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { formatDateTime } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { exportXlsx } from '@/lib/exportXlsx';

export function TransactionHistory({ type }: { type: 'RECEIVE' | 'WITHDRAW' }) {
  const { t } = useLanguage();
  const [page, setPage] = useState(1);
  const [{ rows, totalPages }, setData] = useState<{ rows: any[]; totalPages: number }>({ rows: [], totalPages: 1 });

  useEffect(() => {
    let stale = false; // ignore a slow response for a page the user already left
    fetch(`/cuenglab/api/transactions?type=${type}&page=${page}`)
      .then(async res => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!stale) setData(data);
      })
      .catch(() => toast.error(t('common.error')));
    return () => { stale = true; };
  }, [type, page]);

  const handleExport = async () => {
    try {
      const res = await fetch(`/cuenglab/api/transactions?type=${type}&all=1`);
      if (!res.ok) throw new Error();
      const { rows: all } = await res.json();
      await exportXlsx<any>(type === 'RECEIVE' ? 'receive-history' : 'withdraw-history', all, [
        [t('dashboard.table_material'), tx => tx.material_name],
        [t('dashboard.table_quantity'), tx => tx.quantity],
        ['Unit', tx => tx.unit],
        [t(type === 'RECEIVE' ? 'receive.history_user' : 'dashboard.table_user'), tx => tx.user_name],
        [t('dashboard.table_time'), tx => formatDateTime(tx.timestamp)],
        [t('dashboard.table_status'), tx => tx.status],
      ]);
    } catch {
      toast.error(t('common.error'));
    }
  };

  return (
    <Card className="border-slate-200 shadow-sm min-w-0">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <CardTitle className="text-base">{t(type === 'RECEIVE' ? 'receive.history_title' : 'withdraw.history_title')}</CardTitle>
        <Button variant="outline" size="sm" onClick={handleExport} disabled={rows.length === 0}>
          <Download className="w-3.5 h-3.5 mr-1.5" /> Export Excel
        </Button>
      </CardHeader>
      <CardContent className="overflow-auto max-h-[640px]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('dashboard.table_material')}</TableHead>
              <TableHead>{t('dashboard.table_quantity')}</TableHead>
              <TableHead>{t(type === 'RECEIVE' ? 'receive.history_user' : 'dashboard.table_user')}</TableHead>
              <TableHead>{t('dashboard.table_time')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(tx => (
              <TableRow key={tx.id}>
                <TableCell className="font-medium whitespace-normal">
                  {tx.material_name}
                  {tx.status !== 'COMPLETED' && <Badge variant="outline" className="ml-2 text-xs">{tx.status}</Badge>}
                </TableCell>
                <TableCell className="font-semibold">{tx.quantity} {tx.unit}</TableCell>
                <TableCell className="text-slate-600 whitespace-normal">{tx.user_name}</TableCell>
                <TableCell className="text-xs text-slate-400 whitespace-normal">{formatDateTime(tx.timestamp)}</TableCell>
              </TableRow>
            ))}
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-12 text-center text-sm text-slate-400">{t('common.no_history')}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <div className="pt-3"><Pagination page={page} totalPages={totalPages} onPage={setPage} /></div>
      </CardContent>
    </Card>
  );
}
