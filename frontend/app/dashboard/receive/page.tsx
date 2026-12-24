'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import toast from 'react-hot-toast';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { LayoutGrid, List, Upload, Paperclip, X } from 'lucide-react';
import { BarcodeScanner } from '@/components/BarcodeScanner';
import { cn } from '@/lib/utils';
import { TransactionHistory } from '@/components/TransactionHistory';

export default function ReceiveMaterialPage() {
  const { t } = useLanguage();
  const [materials, setMaterials] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [historyVersion, setHistoryVersion] = useState(0);

  const [formData, setFormData] = useState({
    material_id: '', project_id: '', quantity: '', cost: '', status: 'COMPLETED'
  });
  const [file, setFile] = useState<File | null>(null);
  const [viewMode, setViewMode] = useState<'dropdown' | 'card'>('dropdown');

  useEffect(() => { fetchData(); }, []);

  const handleBarcodeScan = (barcode: string) => {
    const found = materials.find((m: any) => m.barcode === barcode);
    if (found) {
      setFormData(f => ({ ...f, material_id: (found as any).id.toString() }));
      toast.success(`พบวัสดุ: ${(found as any).name}`);
    } else {
      toast.error(`ไม่พบวัสดุที่มี barcode: ${barcode}`);
    }
  };

  const fetchData = async () => {
    try {
      const [mRes, pRes] = await Promise.all([
        fetch('/cuenglab/api/materials'),
        fetch('/cuenglab/api/projects')
      ]);
      if (mRes.ok) setMaterials(await mRes.json());
      if (pRes.ok) setProjects(await pRes.json());
    } catch {
      toast.error(t('receive.msg_fail_receive') || t('common.error'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    data.append('material_id', formData.material_id);
    data.append('project_id', formData.project_id);
    data.append('quantity', formData.quantity);
    data.append('cost', formData.cost);
    data.append('status', formData.status);
    if (file) data.append('receipt', file);
    try {
      const res = await fetch('/cuenglab/api/materials/receive', { method: 'POST', body: data });
      const result = await res.json();
      if (res.ok) {
        toast.success(t('receive.msg_success'));
        setFormData({ material_id: '', project_id: '', quantity: '', cost: '', status: 'COMPLETED' });
        setFile(null);
        setHistoryVersion(v => v + 1); // remounts history on page 1
        fetchData(); // refresh stock and balances
      } else {
        toast.error(result.error || t('receive.msg_fail_receive'));
      }
    } catch {
      toast.error(t('common.error') || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-slate-900">{t('receive.title')}</h1>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-slate-100">
            <CardTitle className="text-base">{t('receive.card_title')}</CardTitle>
            <div className="flex bg-slate-100 rounded-lg p-0.5">
              <button onClick={() => setViewMode('dropdown')} className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all', viewMode === 'dropdown' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700')}>
                <List className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('common.view_table')}</span>
              </button>
              <button onClick={() => setViewMode('card')} className={cn('flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all', viewMode === 'card' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700')}>
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('common.view_card')}</span>
              </button>
            </div>
          </CardHeader>
          <CardContent className="pt-5">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Material selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>{t('receive.label_material')}</Label>
                  <BarcodeScanner onScan={handleBarcodeScan} title="สแกน Barcode เพื่อเลือกวัสดุ" />
                </div>
                {viewMode === 'dropdown' ? (
                  <Select required value={formData.material_id} onValueChange={(v) => setFormData({ ...formData, material_id: v || '' })}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder={t('receive.placeholder_material')}>
                        {formData.material_id && materials.find((m: any) => m.id.toString() === formData.material_id)
                          ? (materials.find((m: any) => m.id.toString() === formData.material_id) as any).name
                          : undefined}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {materials.map((m: any) => (
                        <SelectItem key={m.id} value={m.id.toString()}>{m.name} ({m.barcode})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 overflow-y-auto max-h-[280px] p-1 border border-slate-200 rounded-xl bg-slate-50">
                    {materials.map((m: any) => (
                      <div
                        key={m.id}
                        onClick={() => setFormData({ ...formData, material_id: m.id.toString() })}
                        className={cn(
                          'cursor-pointer p-3 rounded-lg border-2 transition-all',
                          formData.material_id === m.id.toString()
                            ? 'ring-2 ring-indigo-500 border-indigo-400 bg-indigo-50'
                            : 'border-white bg-white hover:border-slate-200'
                        )}
                      >
                        <p className="font-semibold text-xs truncate text-slate-900">{m.name}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{m.barcode}</p>
                        <p className="text-[10px] font-semibold text-indigo-600 mt-0.5">{m.current_stock} {m.unit}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Quantity + Cost */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('receive.label_qty')}</Label>
                  <Input type="number" required min="1" value={formData.quantity} onChange={e => setFormData({ ...formData, quantity: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>{t('receive.label_cost')}</Label>
                  <Input type="number" step="0.01" required min="0" value={formData.cost} onChange={e => setFormData({ ...formData, cost: e.target.value })} />
                </div>
              </div>

              {/* Status */}
              <div className="space-y-2">
                <Label>{t('receive.label_status')}</Label>
                <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v || 'COMPLETED' })}>
                  <SelectTrigger><SelectValue placeholder={t('receive.placeholder_status')} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="COMPLETED">{t('receive.status_completed')}</SelectItem>
                    <SelectItem value="PENDING">{t('receive.status_pending')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Project */}
              <div className="space-y-2">
                <Label>{t('receive.label_project')}</Label>
                <Select value={formData.project_id} onValueChange={(v) => setFormData({ ...formData, project_id: v || '' })}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t('receive.placeholder_project')}>
                      {formData.project_id === 'none' ? t('receive.project_none') :
                        formData.project_id && projects.find((p: any) => p.id.toString() === formData.project_id)
                          ? (projects.find((p: any) => p.id.toString() === formData.project_id) as any).project_name
                          : undefined}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t('receive.project_none')}</SelectItem>
                    {projects.map((p: any) => (
                      <SelectItem key={p.id} value={p.id.toString()}>{p.project_name} ({t('receive.balance')}฿{p.current_balance.toLocaleString()})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* File upload zone */}
              <div className="space-y-2">
                <Label>{t('receive.label_receipt')}</Label>
                {!file ? (
                  <label className="flex flex-col items-center gap-2 p-6 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/50 cursor-pointer transition-colors">
                    <Upload className="w-6 h-6 text-slate-400" />
                    <span className="text-sm text-slate-500">คลิกเพื่อแนบใบเสร็จ <span className="text-slate-400">(ไม่บังคับ)</span></span>
                    <span className="text-xs text-slate-400">JPG, PNG, PDF</span>
                    <input type="file" accept="image/*,.pdf" className="hidden" onChange={e => setFile(e.target.files?.[0] || null)} />
                  </label>
                ) : (
                  <div className="flex items-center gap-3 p-3 border border-indigo-200 bg-indigo-50 rounded-xl">
                    <Paperclip className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                    <span className="text-sm text-indigo-700 flex-1 truncate">{file.name}</span>
                    <button type="button" onClick={() => setFile(null)} className="text-indigo-400 hover:text-indigo-700 p-1 rounded-md hover:bg-indigo-100 transition-colors">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? t('receive.btn_processing') : t('receive.btn_submit')}
              </Button>
            </form>
          </CardContent>
        </Card>
        <TransactionHistory key={historyVersion} type="RECEIVE" />
      </div>
    </div>
  );
}
