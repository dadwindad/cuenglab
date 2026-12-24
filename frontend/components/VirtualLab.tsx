'use client';

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Package, Eye, EyeOff, Boxes, LogOut } from 'lucide-react';
import ItemBox from '@/components/ItemBox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { cn } from '@/lib/utils';
import LabRoom, { UNITS } from '@/components/LabRoom';

type Spot = { id: number; name: string };
type Material = { id: number; name: string; unit: string; current_stock: number; min_stock: number; spot_id: number | null; borrowed: number };

export default function VirtualLab({ onStockChange }: { onStockChange: () => void }) {
  const { t } = useLanguage();
  const [data, setData] = useState<{ spots: Spot[]; materials: Material[]; isAdmin: boolean }>({ spots: [], materials: [], isAdmin: false });
  const [boxAt, setBoxAt] = useState<DOMRect | null>(null); // set = storeroom window open, next to this card
  const [openCode, setOpenCode] = useState<string | null>(null);
  const [itemId, setItemId] = useState<number | null>(null);
  const [qty, setQty] = useState('1');
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);
  const [flash, setFlash] = useState<{ code: string } | null>(null); // cabinet being pointed out; a new object restarts the timer
  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), 3000);
    return () => clearTimeout(timer);
  }, [flash]);

  const load = async () => {
    try {
      const res = await fetch('/cuenglab/api/lab');
      if (res.ok) setData(await res.json());
      else toast.error(t('common.error'));
    } catch {
      toast.error(t('common.error'));
    }
  };
  useEffect(() => { load(); }, []);

  const send = async (path: string, method: string, body?: object) => {
    setBusy(true);
    try {
      const res = await fetch(`/cuenglab/api/${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
      });
      const result = await res.json();
      if (!res.ok) toast.error(result.error || t('common.error'));
      await load();
      return res.ok ? result : null;
    } catch {
      toast.error(t('common.error'));
      return null;
    } finally {
      setBusy(false);
    }
  };

  // a storage spot belongs to the cabinet whose code is its name
  const spotFor = (code: string) => data.spots.find(s => s.name.trim().toUpperCase() === code.toUpperCase());
  const inSpot = (id?: number) => id ? data.materials.filter(m => m.spot_id === id) : [];
  const open = openCode ? spotFor(openCode) : undefined;
  const stored = inSpot(open?.id);
  const item = stored.find(m => m.id === itemId);
  // spots whose name is not a cabinet code stay reachable below the room
  const others = data.spots.filter(s => !UNITS.some(u => u.code === s.name.trim().toUpperCase()));

  const openSpot = (code: string) => { setOpenCode(code); setItemId(null); setQty('1'); };

  const locate = (spotName: string | null) => {
    const code = UNITS.find(u => u.code === spotName?.trim().toUpperCase())?.code;
    if (!code) return void toast(t('lab.not_placed'));
    setHidden(h => h.filter(k => k !== code[0]));
    setFlash({ code });
  };

  const assign = async (code: string, materialId: number) => {
    // a cabinet gets its spot the first time something is put in it
    const id = spotFor(code)?.id ?? (await send('lab', 'POST', { name: code }))?.id;
    if (id) await send(`lab/spots/${id}`, 'PUT', { material_id: materialId });
  };

  const take = async (action: 'withdraw' | 'return', loan = false) => {
    const result = await send(`materials/${action}`, 'POST', { material_id: item!.id, quantity: Number(qty), loan });
    if (result) {
      toast.success(t('common.success'));
      setQty('1');
      onStockChange();
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mb-2">
        <ul className="grid flex-1 min-w-0 grid-cols-2 gap-2 sm:grid-cols-4">
          {([['U', 'bg-indigo-50 text-indigo-700'], ['M', 'bg-amber-50 text-amber-700'], ['L', 'bg-emerald-50 text-emerald-700']] as const).map(([k, color]) => (
            <li key={k}>
              <button type="button" aria-pressed={!hidden.includes(k)} onClick={() => setHidden(h => h.includes(k) ? h.filter(x => x !== k) : [...h, k])}
                className={cn('flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 text-left shadow-sm cursor-pointer transition hover:shadow-md', hidden.includes(k) && 'opacity-50 border-dashed shadow-none')}>
              <span className={cn('flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-base font-bold', color)}>{k}</span>
              <span className="min-w-0 text-sm font-medium text-slate-700">{t(`lab.legend_${k}`)}</span>
                {hidden.includes(k) ? <EyeOff className="ml-auto h-4 w-4 flex-shrink-0 text-slate-400" /> : <Eye className="ml-auto h-4 w-4 flex-shrink-0 text-slate-400" />}
              </button>
            </li>
          ))}
          {data.isAdmin && (
            <li>
              <button type="button" aria-pressed={!!boxAt} onClick={e => setBoxAt(boxAt ? null : e.currentTarget.getBoundingClientRect())}
                className={cn('flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 text-left shadow-sm cursor-pointer transition hover:shadow-md', boxAt && 'border-indigo-400 ring-2 ring-indigo-100')}>
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600"><Boxes className="h-5 w-5" /></span>
                <span className="min-w-0 text-sm font-medium text-slate-700">คลังวัสดุ</span>
              </button>
            </li>
          )}
        </ul>
      </div>

      <div>
        <LabRoom
          onPick={openSpot}
          hidden={hidden}
          flash={flash?.code}
          info={code => {
            const inside = inSpot(spotFor(code)?.id);
            const low = inside.filter(m => m.current_stock <= m.min_stock).length;
            return { count: inside.length, low: low > 0, tip: `${code} · ${inside.length} ${t('lab.items')}${low ? ` · ${t('materials.status_low')} ${low}` : ''}` };
          }}
        />
      </div>
      {others.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {others.map(s => <Button key={s.id} size="sm" variant="outline" onClick={() => openSpot(s.name)}>{s.name} · {inSpot(s.id).length}</Button>)}
        </div>
      )}

      {boxAt && (
        <ItemBox
          anchor={boxAt}
          busy={busy}
          items={data.materials.map(m => ({ id: m.id, name: m.name, code: data.spots.find(s => s.id === m.spot_id)?.name ?? null }))}
          onDrop={assign}
          onLocate={locate}
          onClose={() => setBoxAt(null)}
        />
      )}

      <Dialog open={!!openCode} onOpenChange={o => !o && setOpenCode(null)}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          {openCode && <>
            <DialogHeader>
              <DialogTitle>{openCode}</DialogTitle>
            </DialogHeader>

            {/* shelves */}
            <div className="grid grid-cols-3 gap-x-2 gap-y-3 rounded-lg bg-indigo-50 p-3">
              {stored.map(m => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={m.id === itemId}
                  title={`${t('lab.in_stock')} ${m.current_stock} ${m.unit}`}
                  onClick={() => { setItemId(m.id); setQty('1'); }}
                  className={cn('group flex flex-col items-center gap-1 rounded-lg border-b-4 border-indigo-200 bg-white p-2 text-xs hover:-translate-y-0.5 transition', m.id === itemId && 'ring-2 ring-indigo-500')}
                >
                  <Package className={cn('w-7 h-7', m.current_stock <= m.min_stock ? 'text-red-500' : 'text-indigo-500')} />
                  <span className="w-full truncate font-medium">{m.name}</span>
                  <span className="invisible group-hover:visible group-focus-visible:visible text-slate-500">{m.current_stock} {m.unit}</span>
                </button>
              ))}
              {stored.length === 0 && <p className="col-span-3 py-6 text-center text-slate-400">{t('lab.empty')}</p>}
            </div>

            {item && (
              <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 font-semibold">{item.name}</p>
                  {data.isAdmin && (
                    <Button size="icon" variant="ghost" className="-mr-1 -mt-1 flex-shrink-0 text-slate-500 hover:text-red-600" aria-label={t('lab.unassign')} title={t('lab.unassign')} disabled={busy} onClick={() => send(`lab/spots/${open!.id}`, 'PUT', { material_id: item.id, remove: true })}>
                      <LogOut className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                <p className="text-slate-500">
                  {t('lab.in_stock')} {item.current_stock} {item.unit} · {t('lab.mine')} {item.borrowed} {item.unit}
                </p>
                <div className="flex items-center gap-2">
                  <Input type="number" min={1} step={1} value={qty} onChange={e => setQty(e.target.value)} aria-label={t('lab.quantity')} className="w-24" />
                  <Button disabled={busy || !(Number.isInteger(+qty) && +qty > 0 && +qty <= item.current_stock)} onClick={() => take('withdraw', true)}>{t('lab.borrow')}</Button>
                  <Button variant="outline" disabled={busy || !(Number.isInteger(+qty) && +qty > 0 && +qty <= item.borrowed)} onClick={() => take('return')}>{t('lab.return')}</Button>
                  <Button variant="secondary" disabled={busy || !(Number.isInteger(+qty) && +qty > 0 && +qty <= item.current_stock)} onClick={() => take('withdraw')}>{t('lab.issue')}</Button>
                </div>
              </div>
            )}

            {data.isAdmin && (
              <div className="space-y-2 border-t border-slate-200 pt-3">
                <select
                  value=""
                  disabled={busy}
                  aria-label={t('lab.assign')}
                  onChange={e => assign(openCode, Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-white p-2"
                >
                  <option value="" disabled>+ {t('lab.assign')}</option>
                  {data.materials.filter(m => !open || m.spot_id !== open.id).map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
            )}
          </>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
