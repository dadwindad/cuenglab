'use client';

import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { cn } from '@/lib/utils';

type Spot = { id: number; name: string; x: number; y: number };
type Material = { id: number; name: string; unit: string; current_stock: number; min_stock: number; spot_id: number | null; borrowed: number };

// Isometric floor: GRID x GRID tiles, each TW x TH on screen
const GRID = 8, TW = 80, TH = 40, WALL = 120, BOX = 64;
const iso = (x: number, y: number, z = 0) => [(x - y) * TW / 2, (x + y) * TH / 2 - z];
const poly = (...p: number[][]) => p.map(q => q.join(',')).join(' ');
const clamp = (n: number) => Math.max(0, Math.min(GRID - 1, n));

export default function VirtualLab({ onStockChange }: { onStockChange: () => void }) {
  const { t } = useLanguage();
  const [data, setData] = useState<{ spots: Spot[]; materials: Material[]; isAdmin: boolean }>({ spots: [], materials: [], isAdmin: false });
  const [edit, setEdit] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const [itemId, setItemId] = useState<number | null>(null);
  const [qty, setQty] = useState('1');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState<{ id: number; x: number; y: number; dx: number; dy: number; moved: boolean } | null>(null);
  const svg = useRef<SVGSVGElement>(null);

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

  const spots = data.spots;
  const open = data.spots.find(s => s.id === openId);
  const stored = data.materials.filter(m => m.spot_id === openId);
  const item = stored.find(m => m.id === itemId);

  const addSpot = () => {
    const name = prompt(t('lab.spot_name'));
    if (!name?.trim()) return;
    let i = 0;
    while (i < GRID * GRID - 1 && spots.some(s => s.x === i % GRID && s.y === Math.floor(i / GRID))) i++;
    send('lab', 'POST', { name, x: i % GRID, y: Math.floor(i / GRID) });
  };

  const move = (spot: Spot, x: number, y: number) => {
    if ((x === spot.x && y === spot.y) || spots.some(s => s.id !== spot.id && s.x === x && s.y === y)) return;
    setData(d => ({ ...d, spots: d.spots.map(s => s.id === spot.id ? { ...s, x, y } : s) }));
    send(`lab/spots/${spot.id}`, 'PUT', { x, y });
  };

  // Screen pointer -> floor tile (inverse of iso)
  const tileAt = (e: React.PointerEvent) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
    const a = p.x / (TW / 2), b = p.y / (TH / 2);
    return { x: Math.floor((a + b) / 2), y: Math.floor((b - a) / 2) };
  };

  const openSpot = (id: number) => { setOpenId(id); setItemId(null); setQty('1'); };

  const borrowOrReturn = async (action: 'withdraw' | 'return') => {
    const result = await send(`materials/${action}`, 'POST', { material_id: item!.id, quantity: Number(qty) });
    if (result) {
      toast.success(t('common.success'));
      setQty('1');
      onStockChange();
    }
  };

  // Painter's order: back tiles first; the dragged cabinet is drawn at its pointer tile
  const drawn = spots
    .map(s => drag?.id === s.id ? { ...s, x: drag.x, y: drag.y } : s)
    .sort((a, b) => a.x + a.y - (b.x + b.y));

  return (
    <div>
      {data.isAdmin && (
        <div className="flex flex-wrap justify-end gap-2 mb-2">
          {edit && <Button size="sm" variant="outline" disabled={busy} onClick={addSpot}>+ {t('lab.add_spot')}</Button>}
          <Button size="sm" variant={edit ? 'default' : 'outline'} onClick={() => setEdit(!edit)}>{edit ? t('lab.done') : t('lab.edit')}</Button>
        </div>
      )}

        <div>
          {spots.length === 0 && <p className="text-sm text-slate-500 mb-2">{t('lab.no_spots')}</p>}
          {edit && <p className="text-xs text-slate-500 mb-2">{t('lab.hint')}</p>}
          <div className="overflow-x-auto">
            <svg ref={svg} viewBox={`${-GRID * TW / 2 - 10} ${-WALL - 10} ${GRID * TW + 20} ${GRID * TH + WALL + 30}`} className={cn('w-full min-w-[560px] lg:min-w-0 max-h-[520px] select-none', edit && 'touch-none')}
              onPointerMove={e => {
                if (!drag) return;
                const p = tileAt(e);
                const tile = { x: clamp(p.x + drag.dx), y: clamp(p.y + drag.dy) };
                if (tile.x !== drag.x || tile.y !== drag.y) setDrag({ ...drag, ...tile, moved: true });
              }}
              onPointerUp={() => {
                if (!drag) return;
                const original = spots.find(o => o.id === drag.id)!;
                if (drag.moved) move(original, drag.x, drag.y);
                else openSpot(drag.id);
                setDrag(null);
              }}
              onPointerCancel={() => setDrag(null)}
            >
              {/* walls */}
              <polygon points={poly(iso(0, 0), iso(0, GRID), iso(0, GRID, WALL), iso(0, 0, WALL))} className="fill-slate-200 stroke-slate-300" />
              <polygon points={poly(iso(0, 0), iso(GRID, 0), iso(GRID, 0, WALL), iso(0, 0, WALL))} className="fill-slate-100 stroke-slate-300" />
              {/* glass door, centred on the left wall */}
              <polygon points={poly(iso(0, 3.25), iso(0, 4.75), iso(0, 4.75, 90), iso(0, 3.25, 90))} className="fill-sky-200/70 stroke-slate-500" strokeWidth={4} />
              <polyline points={poly(iso(0, 3.55, 25), iso(0, 4, 75))} className="stroke-white" strokeWidth={3} />
              <polyline points={poly(iso(0, 3.45, 30), iso(0, 3.45, 55))} className="stroke-slate-600" strokeWidth={4} strokeLinecap="round" />
              {/* floor tiles */}
              {Array.from({ length: GRID * GRID }, (_, i) => {
                const x = i % GRID, y = Math.floor(i / GRID);
                return <polygon key={i} points={poly(iso(x, y), iso(x + 1, y), iso(x + 1, y + 1), iso(x, y + 1))} className={cn('stroke-slate-200', (x + y) % 2 ? 'fill-white' : 'fill-slate-50')} />;
              })}
              {/* shelves */}
              {drawn.map(s => {
                const { x, y } = s;
                const a = x + 0.1, b = y + 0.1, c = x + 0.9, d = y + 0.9;
                const inside = data.materials.filter(m => m.spot_id === s.id);
                const low = inside.some(m => m.current_stock <= m.min_stock);
                const label = `${s.name}: ${inside.length} ${t('lab.items')}`;
                const [lx, ly] = iso(x + 0.5, y + 0.5, BOX);
                return (
                  <g
                    key={s.id}
                    role="button"
                    tabIndex={0}
                    aria-label={label}
                    className={cn('group outline-none', edit ? 'cursor-move touch-none' : 'cursor-pointer')}
                    onClick={() => !edit && openSpot(s.id)}
                    onPointerDown={e => {
                      if (!edit) return;
                      // capture on the svg: the cabinet's node gets reordered while dragging, which drops its capture
                      svg.current!.setPointerCapture(e.pointerId);
                      // keep the grab offset: the pointer is on the cabinet, which sits above (behind) its own floor tile
                      const p = tileAt(e);
                      setDrag({ id: s.id, x, y, dx: x - p.x, dy: y - p.y, moved: false });
                    }}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSpot(s.id); return; }
                      const step = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
                      if (edit && step) { e.preventDefault(); move(s, clamp(x + step[0]), clamp(y + step[1])); }
                    }}
                  >
                    <title>{label}</title>
                    {/* soft shadow, side, front frame, top */}
                    <polygon points={poly(iso(a, b), iso(c + 0.12, b), iso(c + 0.12, d + 0.12), iso(a, d + 0.12))} className="fill-slate-900/10" />
                    <polygon points={poly(iso(c, b), iso(c, d), iso(c, d, BOX), iso(c, b, BOX))} className="fill-slate-300 group-hover:fill-slate-200" />
                    <polygon points={poly(iso(a, d), iso(c, d), iso(c, d, BOX), iso(a, d, BOX))} className="fill-white stroke-slate-300" />
                    <polygon points={poly(iso(a, b, BOX), iso(c, b, BOX), iso(c, d, BOX), iso(a, d, BOX))} className="fill-amber-200 stroke-amber-400 group-hover:fill-amber-100 group-focus:fill-indigo-300" />
                    {/* open front: dark niche with three shelves of boxes */}
                    <polygon points={poly(iso(a + 0.06, d, 4), iso(c - 0.06, d, 4), iso(c - 0.06, d, BOX - 4), iso(a + 0.06, d, BOX - 4))} className="fill-slate-700" />
                    {[4, 23, 42].map((z, row) => (
                      <g key={z}>
                        {[0, 1, 2].map(i => {
                          const u = a + 0.12 + i * 0.2, h = [13, 10, 12][(i + row) % 3];
                          return <polygon key={i} points={poly(iso(u, d, z), iso(u + 0.15, d, z), iso(u + 0.15, d, z + h), iso(u, d, z + h))} className={['fill-indigo-400', 'fill-emerald-400', 'fill-sky-400'][(i + row) % 3]} />;
                        })}
                        <polyline points={poly(iso(a + 0.06, d, z), iso(c - 0.06, d, z))} className="stroke-white" strokeWidth={2} />
                      </g>
                    ))}
                    {/* name tag */}
                    <rect x={lx - (s.name.length * 9 + 34) / 2} y={ly - 38} width={s.name.length * 9 + 34} height={22} rx={11} className="fill-slate-900/85" />
                    <text x={lx} y={ly - 23} textAnchor="middle" className="fill-white text-[13px] font-semibold">
                      {s.name}<tspan className="fill-slate-400"> · {inside.length}</tspan>
                    </text>
                    {low && <circle cx={lx + (s.name.length * 9 + 34) / 2 - 2} cy={ly - 36} r={5} className="fill-red-500 stroke-white" strokeWidth={2} />}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

      <Dialog open={!!open} onOpenChange={o => !o && setOpenId(null)}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          {open && <>
            <DialogHeader>
              <DialogTitle>{open.name}</DialogTitle>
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
                <p className="font-semibold">{item.name}</p>
                <p className="text-slate-500">
                  {t('lab.in_stock')} {item.current_stock} {item.unit} · {t('lab.mine')} {item.borrowed} {item.unit}
                </p>
                <div className="flex items-center gap-2">
                  <Input type="number" min={1} step={1} value={qty} onChange={e => setQty(e.target.value)} aria-label={t('lab.quantity')} className="w-24" />
                  <Button disabled={busy || !(Number.isInteger(+qty) && +qty > 0 && +qty <= item.current_stock)} onClick={() => borrowOrReturn('withdraw')}>{t('lab.borrow')}</Button>
                  <Button variant="outline" disabled={busy || !(Number.isInteger(+qty) && +qty > 0 && +qty <= item.borrowed)} onClick={() => borrowOrReturn('return')}>{t('lab.return')}</Button>
                </div>
                {edit && (
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => send(`lab/spots/${open.id}`, 'PUT', { material_id: item.id, remove: true })}>{t('lab.unassign')}</Button>
                )}
              </div>
            )}

            {edit && (
              <div className="space-y-2 border-t border-slate-200 pt-3">
                <select
                  value=""
                  disabled={busy}
                  aria-label={t('lab.assign')}
                  onChange={e => send(`lab/spots/${open.id}`, 'PUT', { material_id: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-200 bg-white p-2"
                >
                  <option value="" disabled>+ {t('lab.assign')}</option>
                  {data.materials.filter(m => m.spot_id !== open.id).map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => {
                    const name = prompt(t('lab.spot_name'), open.name);
                    if (name?.trim()) send(`lab/spots/${open.id}`, 'PUT', { name });
                  }}>{t('lab.rename')}</Button>
                  <Button size="sm" variant="destructive" disabled={busy} onClick={() => confirm(`${t('lab.confirm_delete')} ${open.name}`) && send(`lab/spots/${open.id}`, 'DELETE')}>{t('lab.delete_spot')}</Button>
                </div>
              </div>
            )}
          </>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
