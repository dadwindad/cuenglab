'use client';

import { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import toast from 'react-hot-toast';
import Swal from 'sweetalert2';
import { Trash2, Edit, LayoutGrid, List, Users, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { cn } from '@/lib/utils';

function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse bg-slate-200 rounded-xl', className)} />;
}

function getInitials(name: string) {
  return name?.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'U';
}

export default function UsersPage() {
  const { t } = useLanguage();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    prefix: 'P', date: '', name: '', role: 'MEMBER', roleDigit: '4'
  });
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');
  const [columns, setColumns] = useState(3);

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/cuenglab/api/users');
      if (res.ok) setUsers(await res.json());
    } catch {
      toast.error(t('users.msg_fail_load') || t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (user: any) => {
    setFormData({
      prefix: user.username.charAt(0), date: user.username.substring(1),
      name: user.name, role: user.role, roleDigit: user.role_digit
    });
    setEditId(user.id);
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editId && formData.date.length !== 8) {
      toast.error(t('users.msg_date_error') || 'Date must be exactly 8 digits (DDMMYYYY)');
      return;
    }
    try {
      const url = editId ? `/cuenglab/api/users/${editId}` : '/cuenglab/api/users';
      const method = editId ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData) });
      const data = await res.json();
      if (res.ok) {
        toast.success(editId ? t('users.msg_updated') : t('users.msg_created'));
        setOpen(false);
        setEditId(null);
        setFormData({ prefix: 'P', date: '', name: '', role: 'MEMBER', roleDigit: '4' });
        fetchUsers();
      } else {
        toast.error(data.error || (editId ? t('users.msg_fail_update') : t('users.msg_fail_create')));
      }
    } catch {
      toast.error(t('common.error') || 'An error occurred');
    }
  };

  const handleDelete = async (id: string, username: string) => {
    const result = await Swal.fire({
      title: t('users.swal_title'),
      text: `${t('users.swal_text')}${username}${t('common.swal_text_suffix')}`,
      icon: 'warning', showCancelButton: true,
      confirmButtonColor: '#d33', cancelButtonColor: '#3085d6',
      confirmButtonText: t('common.swal_confirm'), cancelButtonText: t('common.cancel')
    });
    if (result.isConfirmed) {
      try {
        const res = await fetch(`/cuenglab/api/users/${id}`, { method: 'DELETE' });
        const data = await res.json();
        if (res.ok) { toast.success(t('users.msg_deleted')); fetchUsers(); }
        else toast.error(data.error || t('users.msg_fail_delete'));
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
        <h1 className="text-2xl font-bold text-slate-900">{t('users.title')}</h1>
        <Dialog open={open} onOpenChange={(val) => {
          setOpen(val);
          if (!val) { setEditId(null); setFormData({ prefix: 'P', date: '', name: '', role: 'MEMBER', roleDigit: '4' }); }
        }}>
          <DialogTrigger render={
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">{t('users.btn_new')}</span>
              <span className="sm:hidden">+</span>
            </Button>
          } />
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editId ? t('users.btn_edit') : t('users.btn_new')}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>{t('users.label_name')}</Label>
                <Input required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
              </div>
              {!editId && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t('users.label_prefix')}</Label>
                    <Select value={formData.prefix} onValueChange={(v) => setFormData({ ...formData, prefix: v || '' })}>
                      <SelectTrigger className="w-full"><SelectValue placeholder={t('users.label_prefix')} /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="P">{t('users.prefix_p')}</SelectItem>
                        <SelectItem value="M">{t('users.prefix_m')}</SelectItem>
                        <SelectItem value="B">{t('users.prefix_b')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>{t('users.label_date')}</Label>
                    <Input required placeholder={t('users.placeholder_date')} value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('users.label_role')}</Label>
                  <Select value={formData.role} onValueChange={(v) => setFormData({ ...formData, role: v || '' })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ADMIN">{t('users.role_admin')}</SelectItem>
                      <SelectItem value="MEMBER">{t('users.role_member')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>{t('users.label_role_digit')}</Label>
                  <Select value={formData.roleDigit} onValueChange={(v) => setFormData({ ...formData, roleDigit: v || '' })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="4">{t('users.role_4')}</SelectItem>
                      <SelectItem value="5">{t('users.role_5')}</SelectItem>
                      <SelectItem value="6">{t('users.role_6')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {!editId && (
                <div className="bg-indigo-50 border border-indigo-100 p-3 rounded-xl text-sm text-indigo-800">
                  <p><strong>{t('users.generated_username')}</strong> {formData.prefix}{formData.date || 'DDMMYYYY'}</p>
                  <p><strong>{t('users.default_password')}</strong> {formData.date || 'DDMMYYYY'}{formData.roleDigit}</p>
                </div>
              )}
              <Button type="submit" className="w-full">{t('users.btn_save')}</Button>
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
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-14" />)}
          </div>
        ) : (
          <>
            {/* Table */}
            {viewMode === 'table' && (
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('users.table_username')}</TableHead>
                      <TableHead>{t('users.table_name')}</TableHead>
                      <TableHead>{t('users.table_role')}</TableHead>
                      <TableHead>{t('users.table_created')}</TableHead>
                      <TableHead className="text-right">{t('users.table_actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((u: any) => (
                      <TableRow key={u.id} className="hover:bg-slate-50">
                        <TableCell className="font-mono text-xs text-slate-500">{u.username}</TableCell>
                        <TableCell className="font-medium">{u.name}</TableCell>
                        <TableCell>
                          <Badge className={cn('text-xs', u.role === 'ADMIN' ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-100')}>
                            {u.role}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-slate-500">{new Date(u.created_at).toLocaleString()}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" className="text-indigo-500 hover:text-indigo-700 hover:bg-indigo-50 mr-1" onClick={() => handleEdit(u)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(u.id, u.username)} className="text-red-500 hover:text-red-700 hover:bg-red-50">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {users.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="py-16 text-center">
                          <div className="flex flex-col items-center gap-2 text-slate-400">
                            <Users className="w-10 h-10 text-slate-200" />
                            <p className="text-sm">{t('users.msg_no_users')}</p>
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
              {users.map((u: any) => (
                <div key={u.id} className="bg-white border border-slate-200 rounded-xl p-4 hover:shadow-md transition-all duration-200 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className={cn('w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold',
                      u.role === 'ADMIN' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-600')}>
                      {getInitials(u.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-slate-900 truncate text-sm">{u.name}</h3>
                      <p className="text-xs font-mono text-slate-400 mt-0.5">{u.username}</p>
                    </div>
                    <Badge className={cn('text-xs whitespace-nowrap flex-shrink-0',
                      u.role === 'ADMIN' ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-100')}>
                      {u.role}
                    </Badge>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-lg">
                    <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">{t('users.table_created')}</p>
                    <p className="text-xs text-slate-700 font-medium mt-0.5">{new Date(u.created_at).toLocaleDateString()}</p>
                  </div>

                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1 h-9 text-indigo-600 border-indigo-200 hover:bg-indigo-50" onClick={() => handleEdit(u)}>
                      <Edit className="w-3.5 h-3.5 mr-1.5" /> {t('common.edit')}
                    </Button>
                    <Button variant="outline" size="sm" className="flex-1 h-9 text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleDelete(u.id, u.username)}>
                      <Trash2 className="w-3.5 h-3.5 mr-1.5" /> {t('common.delete')}
                    </Button>
                  </div>
                </div>
              ))}
              {users.length === 0 && (
                <div className="col-span-full py-16 flex flex-col items-center gap-3 text-slate-400">
                  <Users className="w-12 h-12 text-slate-200" />
                  <p className="text-sm">{t('users.msg_no_users')}</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
