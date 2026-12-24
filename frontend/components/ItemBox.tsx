'use client';

// Floating, movable window of all materials; drag one onto a cabinet (an element with data-code) to put it there.
import { useState } from 'react';
import { Package, X, GripHorizontal } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useLanguage } from '@/lib/i18n/LanguageContext';

type Item = { id: number; name: string; code: string | null };

const codeAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest('[data-code]')?.getAttribute('data-code') ?? null;
const clampTo = (n: number, max: number) => Math.max(0, Math.min(max, n));

// anchor: the card that opened the window; it starts right below it, right edges aligned
export default function ItemBox({ anchor, items, busy, onDrop, onLocate, onClose }: { anchor: DOMRect; items: Item[]; busy: boolean; onDrop: (code: string, id: number) => void; onLocate: (code: string | null) => void; onClose: () => void }) {
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const [pos, setPos] = useState(() => ({ x: Math.max(8, anchor.right - 320), y: clampTo(anchor.bottom + 8, window.innerHeight - 48) }));
  const [grab, setGrab] = useState<{ x: number; y: number } | null>(null);
  const [drag, setDrag] = useState<{ id: number; name: string; x: number; y: number; code: string | null; fromX: number; fromY: number } | null>(null);

  const shown = items.filter(i => i.name.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <>
      <div role="dialog" aria-label="คลังวัสดุ" className="fixed z-40 flex w-80 max-w-[calc(100vw-16px)] flex-col rounded-xl border border-slate-200 bg-white shadow-xl" style={{ left: pos.x, top: pos.y }}>
        <div className="flex cursor-move touch-none select-none items-center gap-2 rounded-t-xl border-b border-slate-100 bg-slate-50 px-3 py-2"
          onPointerDown={e => {
            if ((e.target as Element).closest('button')) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setGrab({ x: e.clientX - pos.x, y: e.clientY - pos.y });
          }}
          // keep the header on screen so the window can always be dragged back
          onPointerMove={e => grab && setPos({ x: clampTo(e.clientX - grab.x, window.innerWidth - 80), y: clampTo(e.clientY - grab.y, window.innerHeight - 48) })}
          onPointerUp={() => setGrab(null)}
          onPointerCancel={() => setGrab(null)}
        >
          <GripHorizontal className="h-4 w-4 text-slate-400" />
          <h2 className="text-sm font-semibold text-slate-800">คลังวัสดุ ({items.length})</h2>
          <button type="button" aria-label="ปิด" onClick={onClose} className="ml-auto rounded p-1 text-slate-500 hover:bg-slate-200"><X className="h-4 w-4" /></button>
        </div>
        <div className="space-y-2 p-2">
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder={t('materials.search_placeholder')} aria-label={t('materials.search_placeholder')} />
          <ul className="max-h-[45vh] space-y-1 overflow-y-auto">
            {shown.map(i => (
              <li key={i.id} tabIndex={0} onKeyDown={e => e.key === 'Enter' && onLocate(i.code)}
                className="flex cursor-grab touch-none select-none items-center gap-2 rounded-lg border border-slate-200 p-2 text-sm hover:border-indigo-300 hover:bg-indigo-50"
                onPointerDown={e => {
                  if (busy) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDrag({ id: i.id, name: i.name, x: e.clientX, y: e.clientY, code: null, fromX: e.clientX, fromY: e.clientY });
                }}
                onPointerMove={e => drag && setDrag({ ...drag, x: e.clientX, y: e.clientY, code: codeAt(e.clientX, e.clientY) })}
                onPointerUp={e => {
                  const code = codeAt(e.clientX, e.clientY);
                  // a press that did not move asks "where is it?"
                  if (drag && Math.hypot(e.clientX - drag.fromX, e.clientY - drag.fromY) < 5) onLocate(i.code);
                  else if (drag && code && code !== i.code) onDrop(code, i.id);
                  setDrag(null);
                }}
                onPointerCancel={() => setDrag(null)}
              >
                <Package className="h-4 w-4 flex-shrink-0 text-indigo-500" />
                <span className="min-w-0 flex-1 truncate" title={i.name}>{i.name}</span>
                <span className="flex-shrink-0 rounded bg-slate-100 px-1.5 text-xs font-semibold text-slate-600">{i.code ?? '-'}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {drag && (
        <div className="pointer-events-none fixed z-50 max-w-60 truncate rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white shadow-lg" style={{ left: drag.x + 12, top: drag.y + 12 }}>
          {drag.code && <b className="mr-1 text-amber-300">→ {drag.code}</b>}{drag.name}
        </div>
      )}
    </>
  );
}
