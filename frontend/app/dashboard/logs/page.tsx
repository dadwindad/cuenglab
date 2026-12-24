'use client';

import { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { LayoutGrid, List, History, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { Pagination } from '@/components/Pagination';
import { exportXlsx } from '@/lib/exportXlsx';
import { cn, formatDateTime } from '@/lib/utils';

const ACTION_STYLE: Record<string, { dot: string; badge: string }> = {
  LOGIN:    { dot: 'bg-blue-500',    badge: 'bg-blue-100 text-blue-700' },
  LOGOUT:   { dot: 'bg-slate-400',   badge: 'bg-slate-100 text-slate-600' },
  RECEIVE:  { dot: 'bg-emerald-500', badge: 'bg-emerald-100 text-emerald-700' },
  WITHDRAW: { dot: 'bg-amber-500',   badge: 'bg-amber-100 text-amber-700' },
  RETURN:   { dot: 'bg-sky-500',     badge: 'bg-sky-100 text-sky-700' },
  CREATE:   { dot: 'bg-indigo-500',  badge: 'bg-indigo-100 text-indigo-700' },
  UPDATE:   { dot: 'bg-purple-500',  badge: 'bg-purple-100 text-purple-700' },
  DELETE:   { dot: 'bg-red-500',     badge: 'bg-red-100 text-red-700' },
};

const PAGE_SIZE = 10;

function getActionStyle(action: string) {
  return ACTION_STYLE[action?.toUpperCase()] || { dot: 'bg-slate-400', badge: 'bg-slate-100 text-slate-600' };
}

function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse bg-slate-200 rounded-xl', className)} />;
}

export default function LogsPage() {
  const { t } = useLanguage();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'table' | 'timeline'>('table');
  const [page, setPage] = useState(1);

  useEffect(() => { fetchLogs(); }, []);

  const fetchLogs = async () => {
    try {
      const res = await fetch('/cuenglab/api/logs');
      if (res.ok) setLogs(await res.json());
    } catch {
      toast.error(t('logs.msg_fail_load') || t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(logs.length / PAGE_SIZE));
  const pageItems = logs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleExport = () =>
    exportXlsx<any>('logs', logs, [
      [t('logs.table_time'), l => formatDateTime(l.created_at)],
      [t('logs.table_user'), l => l.user_name],
      ['Username', l => l.username],
      [t('logs.table_action'), l => l.action_type],
      [t('logs.table_desc'), l => l.description],
      [t('logs.table_ip'), l => l.ip_address],
    ]).catch(() => toast.error(t('common.error')));

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-slate-900">{t('logs.title')}</h1>

      <div className="bg-white rounded-xl border border-slate-200">
        {/* Toolbar */}
        <div className="flex items-center justify-end gap-2 p-4 border-b border-slate-100">
          <Button variant="outline" size="sm" onClick={handleExport} disabled={loading || logs.length === 0}>
            <Download className="w-3.5 h-3.5 mr-1.5" /> Export Excel
          </Button>
          <div className="flex bg-slate-100 rounded-lg p-0.5">
            <button onClick={() => setViewMode('table')} className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all', viewMode === 'table' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700')}>
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('common.view_table')}</span>
            </button>
            <button onClick={() => setViewMode('timeline')} className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all', viewMode === 'timeline' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700')}>
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('common.view_card')}</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-4 space-y-3">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-14" />)}
          </div>
        ) : viewMode === 'table' ? (
          <>
            {/* Table — desktop */}
            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('logs.table_time')}</TableHead>
                    <TableHead>{t('logs.table_user')}</TableHead>
                    <TableHead>{t('logs.table_action')}</TableHead>
                    <TableHead>{t('logs.table_desc')}</TableHead>
                    <TableHead>{t('logs.table_ip')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageItems.map((l: any) => {
                    const style = getActionStyle(l.action_type);
                    return (
                      <TableRow key={l.id} className="hover:bg-slate-50">
                        <TableCell className="text-xs text-slate-500 whitespace-nowrap">{formatDateTime(l.created_at)}</TableCell>
                        <TableCell className="font-medium">{l.user_name} <span className="text-slate-400 font-mono text-xs">({l.username})</span></TableCell>
                        <TableCell>
                          <span className={cn('px-2 py-0.5 rounded-md text-xs font-semibold', style.badge)}>{l.action_type}</span>
                        </TableCell>
                        <TableCell className="text-slate-600">{l.description}</TableCell>
                        <TableCell className="font-mono text-xs text-slate-400">{l.ip_address}</TableCell>
                      </TableRow>
                    );
                  })}
                  {logs.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="py-16 text-center">
                        <div className="flex flex-col items-center gap-2 text-slate-400">
                          <History className="w-10 h-10 text-slate-200" />
                          <p className="text-sm">{t('logs.msg_no_logs')}</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Mobile fallback: timeline on mobile when table mode */}
            <div className="md:hidden p-4 pl-8 relative">
              {logs.length > 0 && <div className="absolute left-[26px] top-4 bottom-4 w-0.5 bg-slate-200" />}
              {pageItems.map((l: any) => {
                const style = getActionStyle(l.action_type);
                return (
                  <div key={l.id} className="relative mb-4 last:mb-0">
                    <div className={cn('absolute -left-[22px] top-2 w-3 h-3 rounded-full ring-2 ring-white', style.dot)} />
                    <div className="bg-white border border-slate-100 rounded-xl p-3 shadow-sm">
                      <div className="flex justify-between items-start gap-2 mb-1">
                        <span className={cn('px-2 py-0.5 rounded-md text-xs font-semibold', style.badge)}>{l.action_type}</span>
                        <span className="text-[10px] text-slate-400 whitespace-nowrap">{formatDateTime(l.created_at)}</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-800">{l.user_name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{l.description}</p>
                      <div className="flex justify-between mt-1.5 text-[10px] text-slate-400">
                        <span className="font-mono">{l.ip_address}</span>
                        <span>@{l.username}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
              {logs.length === 0 && (
                <div className="py-12 flex flex-col items-center gap-2 text-slate-400">
                  <History className="w-10 h-10 text-slate-200" />
                  <p className="text-sm">{t('logs.msg_no_logs')}</p>
                </div>
              )}
            </div>
          </>
        ) : (
          /* Timeline view */
          <div className="p-4 pl-8 relative">
            {logs.length > 0 && <div className="absolute left-[26px] top-4 bottom-4 w-0.5 bg-slate-200" />}
            {pageItems.map((l: any) => {
              const style = getActionStyle(l.action_type);
              return (
                <div key={l.id} className="relative mb-4 last:mb-0">
                  <div className={cn('absolute -left-[22px] top-2.5 w-3 h-3 rounded-full ring-2 ring-white', style.dot)} />
                  <div className="bg-white border border-slate-100 rounded-xl p-4 hover:border-slate-200 transition-colors shadow-sm">
                    <div className="flex justify-between items-start gap-2 mb-2">
                      <span className={cn('px-2 py-0.5 rounded-md text-xs font-semibold', style.badge)}>{l.action_type}</span>
                      <span className="text-xs text-slate-400 whitespace-nowrap">{formatDateTime(l.created_at)}</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-800">{l.user_name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{l.description}</p>
                    <div className="flex justify-between mt-2 text-[10px] text-slate-400">
                      <span className="font-mono">{l.ip_address}</span>
                      <span>@{l.username}</span>
                    </div>
                  </div>
                </div>
              );
            })}
            {logs.length === 0 && (
              <div className="py-12 flex flex-col items-center gap-2 text-slate-400">
                <History className="w-10 h-10 text-slate-200" />
                <p className="text-sm">{t('logs.msg_no_logs')}</p>
              </div>
            )}
          </div>
        )}

        {!loading && (
          <div className="p-4 border-t border-slate-100">
            <Pagination page={page} totalPages={totalPages} onPage={setPage} />
          </div>
        )}
      </div>
    </div>
  );
}
