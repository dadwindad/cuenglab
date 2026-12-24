'use client';

import { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, Edit, LayoutGrid, List, Package, Plus, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import Swal from 'sweetalert2';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { BarcodeScanner } from '@/components/BarcodeScanner';
import { Pagination } from '@/components/Pagination';
import { exportXlsx } from '@/lib/exportXlsx';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 12; // divides evenly into 2, 3 and 4 card columns

function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse bg-slate-200 rounded-xl', className)} />;
}

function MaterialCard({ m, onEdit, onDelete, t }: { m: any; onEdit: (m: any) => void; onDelete: (id: number, name: string) => void; t: (k: string) => string }) {
  const isLow = m.current_stock <= m.min_stock;
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-md transition-all duration-200">
      <div className={cn('h-1', isLow ? 'bg-red-500' : 'bg-emerald-500')} />
      <div className="p-4 space-y-3">
        <div className="flex justify-between items-start gap-2">
          <div className="min-w-0">
            <h3 className="font-semibold text-slate-900 truncate text-sm" title={m.name}>{m.name}</h3>
            <p className="text-xs font-mono text-slate-400 mt-0.5">{m.barcode}</p>
          </div>
          {isLow
            ? <Badge variant="destructive" className="text-xs whitespace-nowrap flex-shrink-0">{t('materials.status_low')}</Badge>
            : <Badge className="text-xs bg-emerald-100 text-emerald-700 hover:bg-emerald-100 whitespace-nowrap flex-shrink-0">{t('materials.status_in')}</Badge>
          }
        </div>
        <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg">
          <div>
            <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">{t('materials.table_stock')}</p>
            <p className={cn('font-bold text-sm mt-0.5', isLow ? 'text-red-600' : 'text-slate-900')}>{m.current_stock} {m.unit}</p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">{t('materials.table_location')}</p>
            <p className="font-medium text-sm text-slate-700 truncate mt-0.5">{m.location_note || '-'}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="flex-1 h-9 text-indigo-600 border-indigo-200 hover:bg-indigo-50" onClick={() => onEdit(m)}>
            <Edit className="w-3.5 h-3.5 mr-1.5" /> {t('common.edit')}
          </Button>
          <Button variant="outline" size="sm" className="flex-1 h-9 text-red-600 border-red-200 hover:bg-red-50" onClick={() => onDelete(m.id, m.name)}>
            <Trash2 className="w-3.5 h-3.5 mr-1.5" /> {t('common.delete')}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function MaterialsPage() {
  const { t } = useLanguage();
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    barcode: '', name: '', category: '', unit: '', min_stock: 0, location_note: ''
  });
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');
  const [columns, setColumns] = useState(3);
  const [page, setPage] = useState(1);

  useEffect(() => { fetchMaterials(); }, [search]);

  const fetchMaterials = async () => {
    try {
      const res = await fetch(`/cuenglab/api/materials?search=${search}`);
      if (res.ok) setMaterials(await res.json());
    } catch {
      toast.error(t('materials.msg_fail_load') || t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  // clamp so deleting the last row of the last page falls back a page
  const totalPages = Math.max(1, Math.ceil(materials.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = materials.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleEdit = (material: any) => {
    setFormData({
      barcode: material.barcode, name: material.name, category: material.category,
      unit: material.unit, min_stock: material.min_stock, location_note: material.location_note
    });
    setEditId(material.id);
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editId ? `/cuenglab/api/materials/${editId}` : '/cuenglab/api/materials';
      const method = editId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(editId ? t('materials.msg_updated') : t('materials.msg_created'));
        setOpen(false);
        setEditId(null);
        setFormData({ barcode: '', name: '', category: '', unit: '', min_stock: 0, location_note: '' });
        fetchMaterials();
      } else {
        toast.error(data.error || (editId ? t('materials.msg_fail_update') : t('materials.msg_fail_create')));
      }
    } catch {
      toast.error(t('common.error') || 'An error occurred');
    }
  };

  const handleDelete = async (id: number, name: string) => {
    const result = await Swal.fire({
      title: t('materials.swal_title'),
      text: `${t('materials.swal_text')}${name}${t('materials.swal_text_suffix')}`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: t('materials.swal_confirm'),
      cancelButtonText: t('common.cancel')
    });
    if (result.isConfirmed) {
      try {
        const res = await fetch(`/cuenglab/api/materials/${id}`, { method: 'DELETE' });
        const data = await res.json();
        if (res.ok) { toast.success(t('materials.msg_deleted')); fetchMaterials(); }
        else toast.error(data.error || t('materials.msg_fail_delete'));
      } catch {
        toast.error(t('common.error') || 'An error occurred');
      }
    }
  };

  const handleExport = () =>
    exportXlsx<any>('materials', materials, [
      [t('materials.table_barcode'), m => m.barcode],
      [t('materials.table_name'), m => m.name],
      [t('materials.table_category'), m => m.category],
      [t('materials.table_location'), m => m.location_note],
      [t('materials.table_stock'), m => m.current_stock],
      ['Unit', m => m.unit],
      ['Min stock', m => m.min_stock],
      [t('materials.table_status'), m => m.current_stock <= m.min_stock ? t('materials.status_low') : t('materials.status_in')],
    ]).catch(() => toast.error(t('common.error')));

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
        <h1 className="text-2xl font-bold text-slate-900">{t('materials.title')}</h1>
        <Dialog open={open} onOpenChange={(val) => {
          setOpen(val);
          if (!val) { setEditId(null); setFormData({ barcode: '', name: '', category: '', unit: '', min_stock: 0, location_note: '' }); }
        }}>
          <DialogTrigger render={
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">{t('materials.btn_register')}</span>
              <span className="sm:hidden">+</span>
            </Button>
          } />
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editId ? t('materials.btn_edit') : t('materials.btn_register')}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>{t('materials.label_barcode')}</Label>
                <div className="flex gap-2">
                  <Input required value={formData.barcode} onChange={e => setFormData({ ...formData, barcode: e.target.value })} className="flex-1" placeholder="0000000000000" />
                  <BarcodeScanner onScan={(val) => setFormData(f => ({ ...f, barcode: val }))} title="สแกน Barcode วัสดุ" />
                </div>
              </div>
              <div className="space-y-2">
                <Label>{t('materials.label_name')}</Label>
                <Input required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="เช่น กระดาษ A4" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>{t('materials.label_category')}</Label>
                  <Input value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} placeholder="เช่น เครื่องเขียน" />
                </div>
                <div className="space-y-2">
                  <Label>{t('materials.label_unit')}</Label>
                  <Input required value={formData.unit} onChange={e => setFormData({ ...formData, unit: e.target.value })} placeholder="เช่น ริม, ชิ้น" />
                </div>
                <div className="space-y-2">
                  <Label>{t('materials.label_min_stock')}</Label>
                  <Input type="number" required value={formData.min_stock} onChange={e => setFormData({ ...formData, min_stock: parseInt(e.target.value) })} />
                </div>
                <div className="space-y-2">
                  <Label>{t('materials.label_location')}</Label>
                  <Input value={formData.location_note} onChange={e => setFormData({ ...formData, location_note: e.target.value })} placeholder="เช่น ชั้น A-3" />
                </div>
              </div>
              <Button type="submit" className="w-full">{t('materials.btn_save')}</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-white rounded-xl border border-slate-200">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between p-4 border-b border-slate-100">
          <Input
            placeholder={t('materials.search_placeholder')}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="max-w-xs"
          />
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={handleExport} disabled={loading || materials.length === 0}>
              <Download className="w-3.5 h-3.5 mr-1.5" /> Export Excel
            </Button>
            {viewMode === 'card' && (
              <Select value={columns.toString()} onValueChange={(v) => setColumns(parseInt(v || '3'))}>
                <SelectTrigger className="w-24 h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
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
        </div>

        {/* Content */}
        {loading ? (
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-14" />)}
          </div>
        ) : (
          <>
            {/* Table — desktop, table mode only */}
            {viewMode === 'table' && (
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('materials.table_barcode')}</TableHead>
                      <TableHead>{t('materials.table_name')}</TableHead>
                      <TableHead>{t('materials.table_category')}</TableHead>
                      <TableHead>{t('materials.table_location')}</TableHead>
                      <TableHead>{t('materials.table_stock')}</TableHead>
                      <TableHead>{t('materials.table_status')}</TableHead>
                      <TableHead className="text-right">{t('materials.table_actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pageItems.map((m: any) => (
                      <TableRow key={m.id} className="hover:bg-slate-50">
                        <TableCell className="font-mono text-xs text-slate-500">{m.barcode}</TableCell>
                        <TableCell className="font-medium">{m.name}</TableCell>
                        <TableCell className="text-slate-500">{m.category}</TableCell>
                        <TableCell className="text-slate-500">{m.location_note}</TableCell>
                        <TableCell className={cn('font-semibold', m.current_stock <= m.min_stock ? 'text-red-600' : 'text-emerald-600')}>
                          {m.current_stock} {m.unit}
                        </TableCell>
                        <TableCell>
                          {m.current_stock <= m.min_stock
                            ? <Badge variant="destructive" className="text-xs">{t('materials.status_low')}</Badge>
                            : <Badge className="text-xs bg-emerald-100 text-emerald-700 hover:bg-emerald-100">{t('materials.status_in')}</Badge>
                          }
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" className="text-indigo-500 hover:text-indigo-700 hover:bg-indigo-50" onClick={() => handleEdit(m)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => handleDelete(m.id, m.name)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {materials.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} className="py-16 text-center">
                          <div className="flex flex-col items-center gap-2 text-slate-400">
                            <Package className="w-10 h-10 text-slate-200" />
                            <p className="text-sm">{t('materials.msg_no_materials')}</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Cards — card mode always, table mode on mobile */}
            <div className={cardGridClass}>
              {pageItems.map((m: any) => (
                <MaterialCard key={m.id} m={m} onEdit={handleEdit} onDelete={handleDelete} t={t} />
              ))}
              {materials.length === 0 && (
                <div className="col-span-full py-16 flex flex-col items-center gap-3 text-slate-400">
                  <Package className="w-12 h-12 text-slate-200" />
                  <p className="text-sm">{t('materials.msg_no_materials')}</p>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-100">
              <Pagination page={currentPage} totalPages={totalPages} onPage={setPage} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
