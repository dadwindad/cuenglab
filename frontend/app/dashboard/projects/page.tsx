'use client';

import { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import toast from 'react-hot-toast';
import Swal from 'sweetalert2';
import { Trash2, Edit, LayoutGrid, List, FolderKanban, Plus } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { cn } from '@/lib/utils';

function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse bg-slate-200 rounded-xl', className)} />;
}

export default function ProjectsPage() {
  const { t } = useLanguage();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    project_name: '', funding_source: '', budget_amount: 0, current_balance: 0, start_date: '', end_date: ''
  });
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');
  const [columns, setColumns] = useState(3);

  useEffect(() => { fetchProjects(); }, []);

  const fetchProjects = async () => {
    try {
      const res = await fetch('/cuenglab/api/projects');
      if (res.ok) setProjects(await res.json());
    } catch {
      toast.error(t('projects.msg_fail_load') || t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (project: any) => {
    setFormData({
      project_name: project.project_name, funding_source: project.funding_source,
      budget_amount: project.budget_amount, current_balance: project.current_balance,
      start_date: project.start_date || '', end_date: project.end_date || ''
    });
    setEditId(project.id);
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editId ? `/cuenglab/api/projects/${editId}` : '/cuenglab/api/projects';
      const method = editId ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData) });
      const data = await res.json();
      if (res.ok) {
        toast.success(editId ? t('projects.msg_updated') : t('projects.msg_created'));
        setOpen(false);
        setEditId(null);
        setFormData({ project_name: '', funding_source: '', budget_amount: 0, current_balance: 0, start_date: '', end_date: '' });
        fetchProjects();
      } else {
        toast.error(data.error || (editId ? t('projects.msg_fail_update') : t('projects.msg_fail_create')));
      }
    } catch {
      toast.error(t('common.error') || 'An error occurred');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    const result = await Swal.fire({
      title: t('projects.swal_title'),
      text: `${t('projects.swal_text')}${name}${t('projects.swal_text_suffix')}`,
      icon: 'warning', showCancelButton: true,
      confirmButtonColor: '#d33', cancelButtonColor: '#3085d6',
      confirmButtonText: t('projects.swal_confirm'), cancelButtonText: t('common.cancel')
    });
    if (result.isConfirmed) {
      try {
        const res = await fetch(`/cuenglab/api/projects/${id}`, { method: 'DELETE' });
        const data = await res.json();
        if (res.ok) { toast.success(t('projects.msg_deleted')); fetchProjects(); }
        else toast.error(data.error || t('projects.msg_fail_delete'));
      } catch {
        toast.error(t('common.error') || 'An error occurred');
      }
    }
  };

  const cardGridClass = cn(
    'grid gap-4 p-4',
    viewMode === 'table' ? 'grid md:hidden' : 'grid',
    columns === 2 ? 'grid-cols-1 sm:grid-cols-2' :
    columns === 4 ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4' :
    'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
  );

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-900">{t('projects.title')}</h1>
        <Dialog open={open} onOpenChange={(val) => {
          setOpen(val);
          if (!val) { setEditId(null); setFormData({ project_name: '', funding_source: '', budget_amount: 0, current_balance: 0, start_date: '', end_date: '' }); }
        }}>
          <DialogTrigger render={
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">{t('projects.btn_new')}</span>
              <span className="sm:hidden">+</span>
            </Button>
          } />
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editId ? t('projects.btn_edit') : t('projects.btn_register')}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>{t('projects.label_name')}</Label>
                <Input required value={formData.project_name} onChange={e => setFormData({ ...formData, project_name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t('projects.label_funding')}</Label>
                <Input value={formData.funding_source} onChange={e => setFormData({ ...formData, funding_source: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t('projects.label_budget')}</Label>
                <Input type="number" required value={formData.budget_amount} onChange={e => setFormData({ ...formData, budget_amount: parseFloat(e.target.value) })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('projects.label_start')}</Label>
                  <Input type="date" value={formData.start_date} onChange={e => setFormData({ ...formData, start_date: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>{t('projects.label_end')}</Label>
                  <Input type="date" value={formData.end_date} onChange={e => setFormData({ ...formData, end_date: e.target.value })} />
                </div>
              </div>
              <Button type="submit" className="w-full">{t('projects.btn_save')}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-white rounded-xl border border-slate-200">
        {/* Toolbar */}
        <div className="flex items-center justify-end gap-3 p-4 border-b border-slate-100">
          {viewMode === 'card' && (
            <Select value={columns.toString()} onValueChange={(v) => setColumns(parseInt(v || '3'))}>
              <SelectTrigger className="w-24 h-9 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="2">{t('common.view_2_cols')}</SelectItem>
                <SelectItem value="3">{t('common.view_3_cols')}</SelectItem>
                <SelectItem value="4">{t('common.view_4_cols')}</SelectItem>
              </SelectContent>
            </Select>
          )}
          <div className="flex bg-slate-100 rounded-lg p-0.5">
            <button onClick={() => setViewMode('table')} className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all', viewMode === 'table' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700')}>
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('common.view_table')}</span>
            </button>
            <button onClick={() => setViewMode('card')} className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all', viewMode === 'card' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700')}>
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('common.view_card')}</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-4 space-y-3">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-14" />)}
          </div>
        ) : (
          <>
            {/* Table — desktop only */}
            {viewMode === 'table' && (
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('projects.table_name')}</TableHead>
                      <TableHead>{t('projects.table_funding')}</TableHead>
                      <TableHead className="text-right">{t('projects.table_budget')}</TableHead>
                      <TableHead className="text-right">{t('projects.table_balance')}</TableHead>
                      <TableHead>{t('projects.table_duration')}</TableHead>
                      <TableHead className="text-right">{t('projects.table_actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {projects.map((p: any) => {
                      const pct = p.budget_amount > 0 ? Math.min(100, Math.round(((p.budget_amount - p.current_balance) / p.budget_amount) * 100)) : 0;
                      return (
                        <TableRow key={p.id} className="hover:bg-slate-50">
                          <TableCell className="font-medium">{p.project_name}</TableCell>
                          <TableCell className="text-slate-500">{p.funding_source}</TableCell>
                          <TableCell className="text-right text-slate-500">฿{p.budget_amount.toLocaleString()}</TableCell>
                          <TableCell className={cn('text-right font-bold', pct >= 90 ? 'text-red-600' : pct >= 70 ? 'text-amber-600' : 'text-emerald-600')}>
                            ฿{p.current_balance.toLocaleString()}
                          </TableCell>
                          <TableCell className="text-xs text-slate-500">{p.start_date}{t('projects.to')}{p.end_date}</TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="icon" className="text-indigo-500 hover:text-indigo-700 hover:bg-indigo-50 mr-1" onClick={() => handleEdit(p)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(p.id, p.project_name)} className="text-red-500 hover:text-red-700 hover:bg-red-50">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {projects.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="py-16 text-center">
                          <div className="flex flex-col items-center gap-2 text-slate-400">
                            <FolderKanban className="w-10 h-10 text-slate-200" />
                            <p className="text-sm">{t('projects.msg_no_projects')}</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Cards */}
            <div className={cardGridClass}>
              {projects.map((p: any) => {
                const pct = p.budget_amount > 0 ? Math.min(100, Math.round(((p.budget_amount - p.current_balance) / p.budget_amount) * 100)) : 0;
                const barColor = pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500';
                const balanceColor = pct >= 90 ? 'text-red-600' : pct >= 70 ? 'text-amber-600' : 'text-emerald-600';
                return (
                  <div key={p.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-md transition-all duration-200">
                    <div className="h-1 bg-slate-100">
                      <div className={cn('h-full transition-all', barColor)} style={{ width: `${pct}%` }} />
                    </div>
                    <div className="p-4 space-y-3">
                      <div>
                        <h3 className="font-semibold text-slate-900 leading-tight text-sm" title={p.project_name}>{p.project_name}</h3>
                        <p className="text-xs text-slate-400 mt-0.5 truncate">{p.funding_source || '-'}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg">
                        <div>
                          <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">{t('projects.table_balance')}</p>
                          <p className={cn('font-bold text-sm mt-0.5', balanceColor)}>฿{p.current_balance.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">{t('projects.table_budget')}</p>
                          <p className="font-medium text-sm text-slate-600 mt-0.5">฿{p.budget_amount.toLocaleString()}</p>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-slate-400">
                          <span>ใช้งบแล้ว</span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className={cn('h-full rounded-full', barColor)} style={{ width: `${pct}%` }} />
                        </div>
                      </div>

                      {(p.start_date || p.end_date) && (
                        <p className="text-xs text-slate-400">{p.start_date} {t('projects.to')} {p.end_date}</p>
                      )}

                      <div className="flex gap-2 pt-1">
                        <Button variant="outline" size="sm" className="flex-1 h-9 text-indigo-600 border-indigo-200 hover:bg-indigo-50" onClick={() => handleEdit(p)}>
                          <Edit className="w-3.5 h-3.5 mr-1.5" /> {t('common.edit')}
                        </Button>
                        <Button variant="outline" size="sm" className="flex-1 h-9 text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleDelete(p.id, p.project_name)}>
                          <Trash2 className="w-3.5 h-3.5 mr-1.5" /> {t('common.delete')}
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
              {projects.length === 0 && (
                <div className="col-span-full py-16 flex flex-col items-center gap-3 text-slate-400">
                  <FolderKanban className="w-12 h-12 text-slate-200" />
                  <p className="text-sm">{t('projects.msg_no_projects')}</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
