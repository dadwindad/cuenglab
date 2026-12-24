'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import toast from 'react-hot-toast';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { LayoutGrid, List, MapPin, Package } from 'lucide-react';
import { BarcodeScanner } from '@/components/BarcodeScanner';
import { cn } from '@/lib/utils';
import { TransactionHistory } from '@/components/TransactionHistory';

export default function WithdrawMaterialPage() {
  const { t } = useLanguage();
  const [materials, setMaterials] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [historyVersion, setHistoryVersion] = useState(0);

  const [formData, setFormData] = useState({
    material_id: '', project_id: '', quantity: ''
  });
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
      toast.error(t('common.error') || 'Failed to load data');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/cuenglab/api/materials/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          material_id: formData.material_id,
          project_id: formData.project_id === 'none' ? null : formData.project_id,
          quantity: parseInt(formData.quantity)
        }),
      });
      const result = await res.json();
      if (res.ok) {
        toast.success(t('withdraw.msg_success'));
        setFormData({ material_id: '', project_id: '', quantity: '' });
        setHistoryVersion(v => v + 1); // remounts history on page 1
        fetchData(); // refresh stock and balances
      } else {
        toast.error(result.error || t('withdraw.msg_fail_withdraw'));
      }
    } catch {
      toast.error(t('common.error') || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const selectedMaterial = materials.find((m: any) => m.id.toString() === formData.material_id) as any;
  const stockPct = selectedMaterial
    ? Math.min(100, Math.round((selectedMaterial.current_stock / Math.max(selectedMaterial.min_stock * 3, 1)) * 100))
    : 0;
  const stockBarColor = selectedMaterial
    ? selectedMaterial.current_stock <= selectedMaterial.min_stock ? 'bg-red-500' : 'bg-emerald-500'
    : 'bg-slate-200';

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-slate-900">{t('withdraw.title')}</h1>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-slate-100">
            <CardTitle className="text-base">{t('withdraw.card_title')}</CardTitle>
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
                      <SelectValue placeholder={t('withdraw.placeholder_material')}>
                        {formData.material_id && materials.find((m: any) => m.id.toString() === formData.material_id)
                          ? (materials.find((m: any) => m.id.toString() === formData.material_id) as any).name
                          : undefined}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {materials.map((m: any) => (
                        <SelectItem key={m.id} value={m.id.toString()}>
                          {m.name} ({m.barcode}) — {m.current_stock} {m.unit} {t('withdraw.available')}
                        </SelectItem>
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

              {/* Selected material info */}
              {selectedMaterial && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-slate-400" />
                      <div>
                        <p className="text-xs text-slate-500">{t('withdraw.label_current_stock')}</p>
                        <p className={cn('text-xl font-bold', selectedMaterial.current_stock <= selectedMaterial.min_stock ? 'text-red-600' : 'text-slate-900')}>
                          {selectedMaterial.current_stock} {selectedMaterial.unit}
                        </p>
                      </div>
                    </div>
                    {selectedMaterial.location_note && (
                      <div className="text-right flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <div>
                          <p className="text-xs text-slate-500">{t('withdraw.label_location')}</p>
                          <p className="font-medium text-sm text-slate-700">{selectedMaterial.location_note}</p>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div className={cn('h-full rounded-full transition-all', stockBarColor)} style={{ width: `${Math.min(stockPct, 100)}%` }} />
                    </div>
                    <p className="text-[10px] text-slate-400">ขั้นต่ำ: {selectedMaterial.min_stock} {selectedMaterial.unit}</p>
                  </div>
                </div>
              )}

              {/* Quantity */}
              <div className="space-y-2">
                <Label>{t('withdraw.label_qty')}</Label>
                <Input
                  type="number" required min="1"
                  max={selectedMaterial ? selectedMaterial.current_stock : undefined}
                  value={formData.quantity}
                  onChange={e => setFormData({ ...formData, quantity: e.target.value })}
                />
              </div>

              {/* Project */}
              <div className="space-y-2">
                <Label>{t('withdraw.label_project')}</Label>
                <Select value={formData.project_id} onValueChange={(v) => setFormData({ ...formData, project_id: v || '' })}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={t('receive.placeholder_project')}>
                      {formData.project_id === 'none' ? t('withdraw.project_none') :
                        formData.project_id && projects.find((p: any) => p.id.toString() === formData.project_id)
                          ? (projects.find((p: any) => p.id.toString() === formData.project_id) as any).project_name
                          : undefined}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t('withdraw.project_none')}</SelectItem>
                    {projects.map((p: any) => (
                      <SelectItem key={p.id} value={p.id.toString()}>{p.project_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Signature note */}
              <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100">
                <p className="text-sm text-indigo-800 font-medium">{t('withdraw.sig_title')}</p>
                <p className="text-xs text-indigo-600 mt-1">{t('withdraw.sig_desc')}</p>
              </div>

              <Button type="submit" className="w-full" disabled={loading || !formData.material_id || !formData.quantity}>
                {loading ? t('receive.btn_processing') : t('withdraw.btn_submit')}
              </Button>
            </form>
          </CardContent>
        </Card>
        <TransactionHistory key={historyVersion} type="WITHDRAW" />
      </div>
    </div>
  );
}
