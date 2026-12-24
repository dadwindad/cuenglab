// The real lab, drawn as boxes and rotated/projected by hand (painter's order, back faces dropped).
// x runs along the window wall, y along the desk wall towards the glass door.
import { useEffect, useRef, useState } from 'react';
import { House } from 'lucide-react';

export type CodeInfo = { count: number; low: boolean; tip: string };
// hidden: code letters (U, M, L) whose cabinets are not drawn
type Props = { info: (code: string) => CodeInfo; onPick: (code: string) => void; hidden?: string[]; flash?: string | null };

const X = 8, Y = 11, D = 1.2, WALL = 200;
const K = 40 * Math.SQRT2; // screen px per floor unit
const R = Math.hypot(X, Y) / 2 * K; // the room fits this radius at any angle
const BASE = { x: -R - 10, y: -R / 2 - WALL, w: 2 * R + 20, h: R + WALL + 20 };

type P = [number, number, number];
type Face = { p: P[]; n: [number, number, number]; fill: string; stroke?: string; layer?: number; code?: string; front?: boolean; glass?: boolean; flat?: boolean };

// cut a quad into roughly 1-unit pieces so sorting by centre stays correct next to small boxes
function split(f: Face): Face[] {
  const [a, b, c, d] = f.p;
  const len = (p: P, q: P) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const nu = Math.max(1, Math.ceil(len(a, b))), nv = Math.max(1, Math.ceil(len(b, c)));
  // walls, window and glass stay whole: nothing needs to sort between their pieces
  if (f.glass || f.flat || (f.layer ?? 2) >= 1 && (f.layer ?? 2) < 2 || (nu === 1 && nv === 1)) return [f];
  const mix = (p: P, q: P, t: number) => p.map((v, i) => v + (q[i] - v) * t) as P;
  const at = (u: number, v: number) => mix(mix(a, b, u / nu), mix(d, c, u / nu), v / nv);
  return Array.from({ length: nu * nv }, (_, i) => {
    const u = i % nu, v = Math.floor(i / nu);
    return { ...f, p: [at(u, v), at(u + 1, v), at(u + 1, v + 1), at(u, v + 1)], stroke: f.fill };
  });
}

// same colour families as the U / M / L cards
const TINT: Record<string, [fill: string, edge: string]> = { U: ['#c7d2fe', '#6366f1'], M: ['#fde68a', '#d97706'], L: ['#a7f3d0', '#059669'] };
const WOOD = '#e7c9a0', WOOD_EDGE = '#c8a374';

// light comes from above and a little to one side: darken each face by the way it points
const shade = (hex: string, [nx, ny, nz]: Face['n']) => {
  if (hex.length !== 7) return hex; // translucent or 'none'
  const k = nz > 0 ? 1 : nx > 0 ? 0.95 : ny > 0 ? 0.87 : nx < 0 ? 0.84 : 0.91;
  return '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
};

type Side = '+x' | '-x' | '+y' | '-y';
function box(x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, fill: string, extra: Partial<Face> = {}, front?: Side): Face[] {
  const side = (name: Side, n: Face['n'], a: [number, number], b: [number, number]): Face =>
    ({ p: [[...a, z0], [...b, z0], [...b, z1], [...a, z1]], n, fill, ...extra, front: name === front });
  return [
    side('+x', [1, 0, 0], [x1, y0], [x1, y1]), side('-x', [-1, 0, 0], [x0, y1], [x0, y0]),
    side('+y', [0, 1, 0], [x1, y1], [x0, y1]), side('-y', [0, -1, 0], [x0, y0], [x1, y0]),
    { p: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], n: [0, 0, 1], fill, ...extra },
  ];
}

// cabinets: [code, x0, y0, x1, y1, z0, z1, side the door faces]
const door = Y - 0.3, slot = (door - D) / 11, uw = (door - D) / 8, bw = (X - 2 * D) / 6, g = 0.03;
const desk = (code: string, from: number, to: number, w: number, z0: number, z1: number, d = D) =>
  [code, 0, door - to * w + g, d, door - from * w - g, z0, z1, '+x'] as const;
const win = (code: string, i: number, z0: number, z1: number) =>
  [code, D + i * bw + g, 0, D + (i + 1) * bw - g, D, z0, z1, '+y'] as const;
// sink side is cut away low (it would hide L9/M14): pick these by their top
const sink = (code: string, y0: number, y1: number) => [code, X - D, y0 + g, X, y1 - g, 0, 12, undefined] as const;

export const UNITS = [
  ...Array.from({ length: 8 }, (_, i) => desk(`U${i + 1}`, i, i + 1, uw, 115, 185, 0.7)),
  ...Array.from({ length: 11 }, (_, i) => desk(`M${i + 1}`, i, i + 1, slot, 43, 60)),
  desk('L1', 2, 4, slot, 0, 42), desk('L2', 5, 7, slot, 0, 42), desk('L3', 8, 10, slot, 0, 42),
  win('L4', 0, 0, 60), win('L5', 1, 0, 60), win('L6', 2, 0, 60),
  win('M12', 3, 43, 60), win('M13', 4, 43, 60), win('M14', 5, 43, 60),
  win('L7', 3, 0, 42), win('L8', 4, 0, 42), win('L9', 5, 0, 42),
  sink('L10', 0, 2.4), sink('L11', 2.4, 4.4),
].map(([code, x0, y0, x1, y1, z0, z1, front]) => ({ code, x0, y0, x1, y1, z0, z1, front }));

const wall = (a: [number, number], b: [number, number], n: Face['n'], fill: string): Face =>
  ({ p: [[...a, 0], [...b, 0], [...b, WALL], [...a, WALL]], n, fill, stroke: '#d6d3d1', layer: 1 });
const onWindow = (x0: number, x1: number, z0: number, z1: number, fill: string, stroke: string): Face =>
  ({ p: [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], n: [0, 1, 0], fill, stroke, layer: 1.2 });

// soft shadow lying on a floor or counter
const shadow = (x0: number, y0: number, x1: number, y1: number, z: number, layer: number) =>
  box(x0, y0, x1, y1, z, z, '#44403c1f', { layer, flat: true, stroke: 'none' }).slice(4);

const SCENERY = ([

  { p: [[0, 0, 0], [X, 0, 0], [X, Y, 0], [0, Y, 0]], n: [0, 0, 1], fill: '#e9e4dc', stroke: '#d6cfc3', layer: 0 },
  // floor tile joints
  ...[1, 2, 3, 4, 5, 6, 7].flatMap(i => box(i, 0, i + 0.02, Y, 0, 0, '#d9d2c6', { layer: 0.5 }).slice(4)),
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap(i => box(0, i, X, i + 0.02, 0, 0, '#d9d2c6', { layer: 0.5 }).slice(4)),
  wall([0, 0], [0, Y], [1, 0, 0], '#f6f4f0'), wall([0, 0], [X, 0], [0, 1, 0], '#fbfaf8'),
  wall([X, 0], [X, Y], [-1, 0, 0], '#f6f4f0'), wall([0, Y], [X, Y], [0, -1, 0], '#fbfaf8'),
  ...shadow(0, 0, D + 0.3, door + 0.2, 0, 0.6), ...shadow(D + 0.3, 0, X - D + 0.3, D + 0.3, 0, 0.6), ...shadow(X - D - 0.15, D + 0.3, X, 4.55, 0, 0.6),
  // window with blinds
  onWindow(1.3, 6.5, 71, 190, '#d6d3d1', '#a8a29e'),
  { ...onWindow(1.4, 6.4, 75, 185, '#fef3c7', 'none'), layer: 1.3 },
  ...Array.from({ length: 19 }, (_, i) => onWindow(1.63 + i * 0.25, 1.67 + i * 0.25, 75, 185, '#fffbeb', 'none')).map(f => ({ ...f, layer: 1.4 })),
  // counters and desk dividers
  ...box(0, 0, D, door, 60, 66, WOOD, { stroke: WOOD_EDGE, layer: 3 }),
  ...box(D, 0, X - D, D, 60, 66, WOOD, { stroke: WOOD_EDGE, layer: 3 }),
  ...[0, 2, 4, 6, 8].flatMap(i => box(0, door - i * uw - 0.02, 0.7, door - i * uw + 0.02, 66, 115, '#f8fafc', { stroke: '#cbd5e1' })),
  // monitors with their blue dust covers, and keyboards
  ...[1, 3, 5].flatMap(i => {
    const c = door - (i + 0.5) * uw;
    return [...box(0.2, c - 0.33, 0.28, c + 0.33, 66, 98, '#3b6ea8'), ...box(0.5, c - 0.3, 0.85, c + 0.3, 66, 68, '#5b8cc4')];
  }),
  // 3D printers on the window counter
  ...box(2.3, 0.25, 2.95, 0.9, 66, 104, '#3f3f46'), ...box(3.2, 0.3, 3.65, 0.85, 66, 96, '#f2b632'), ...box(3.95, 0.25, 4.55, 0.9, 66, 110, '#52525b'),
  // fume hood, sink, water jug
  ...box(4.8, 0.1, 6.6, 1, 66, 118, '#bae6fd55', { stroke: '#475569' }),
  ...box(5.5, 0.1, 5.9, 0.5, 118, 190, '#94a3b8'),
  ...box(X - 0.85, 2.55, X - 0.35, 2.95, 12, 13, '#334155', { layer: 3 }),
  ...box(X - 0.7, 0.2, X - 0.35, 0.55, 12, 40, '#a855f7', { layer: 3 }),
  // full-height glass door: see-through, and clicks pass to the cabinets behind it
  ...box(1.8, Y - 0.05, 3.4, Y, 0, WALL, '#bae6fd40', { stroke: '#475569', glass: true }),
] as Face[]).flatMap(split);

// floor 0, walls 1, under the counter 2, counter slab 3, on or above it 4
const level = (f: Face) => f.layer ?? (Math.min(...f.p.map(p => p[2])) >= 66 ? 4 : 2);

export function Scene({ angle, info, onPick, hidden = [], flash }: Props & { angle: number }) {
  const [hover, setHover] = useState<string | null>(null);
  const marked = flash ?? hover;
  const phi = (angle + 45) * Math.PI / 180, sin = Math.sin(phi), cos = Math.cos(phi);
  const project = ([x, y, z]: P) => {
    const u = x - X / 2, v = y - Y / 2, near = (u * sin + v * cos) * K;
    return { x: (u * cos - v * sin) * K, y: near / 2 - z, depth: near + z * 0.58 };
  };

  const order = (f: Face) => f.glass ? (cos < 0 ? 1.5 : 5) : level(f);

  const cabinets = UNITS.filter(u => !hidden.includes(u.code[0])).flatMap(u => {
    const { count } = info(u.code);
    const [fill, stroke] = count ? TINT[u.code[0]] : ['#ffffff', '#b8b2a7'];
    return box(u.x0, u.y0, u.x1, u.y1, u.z0, u.z1, fill, { code: u.code, stroke }, u.front);
  });

  // the upper cabinets cast a shadow on the counter, only while they are shown
  const upperShadow = hidden.includes('U') ? [] : shadow(0, 0.3, 0.95, door, 66.5, 3.5);

  const drawn = [...SCENERY, ...upperShadow, ...cabinets]
    .filter(f => f.n[2] > 0 || f.n[0] * sin + f.n[1] * cos > 0.01)
    .map(f => {
      const q = f.p.map(project);
      const mean = (k: 'x' | 'y' | 'depth') => q.reduce((s, p) => s + p[k], 0) / q.length;
      return { f, q, points: q.map(p => `${p.x},${p.y}`).join(' '), x: mean('x'), y: mean('y'), depth: mean('depth'), wide: Math.max(...q.map(p => p.x)) - Math.min(...q.map(p => p.x)) };
    })
    // the camera looks down, so whatever sits on a higher level is always painted later: exact across the counter slab
    .sort((a, b) => order(a.f) - order(b.f) || a.depth - b.depth);

  return <>
    {drawn.map(({ f, q, points, x, y, wide }, i) => {
      const shape = <polygon points={points} fill={shade(f.fill, f.n)} stroke={f.stroke ?? shade(f.fill, f.n)} strokeLinejoin="round" pointerEvents={f.glass ? 'none' : undefined} />;
      const code = f.code;
      if (!code) return <g key={i}>{shape}</g>;
      const { count, low } = info(code);
      const unit = UNITS.find(u => u.code === code)!;
      // q runs bottom-left, bottom-right, top-right, top-left: u across, v up
      const on = (u: number, v: number) => {
        const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
        return `${lerp(lerp(q[0].x, q[1].x, u), lerp(q[3].x, q[2].x, u), v)},${lerp(lerp(q[0].y, q[1].y, u), lerp(q[3].y, q[2].y, u), v)}`;
      };
      const handle = code[0] === 'M' ? [on(0.34, 0.82), on(0.66, 0.82)] : code[0] === 'U' ? [on(0.84, 0.08), on(0.84, 0.3)] : [on(0.84, 0.62), on(0.84, 0.86)];
      // label the door face, or the top where there is no door face
      const labelled = (unit.front ? f.front : f.n[2] > 0) && wide > 20;
      const name = count ? `${code} · ${count}` : code;
      return (
        <g key={i} data-code={code} className={`cursor-pointer outline-none ${flash === code ? 'animate-pulse' : ''}`} onClick={() => onPick(code)}
          onPointerEnter={() => setHover(code)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(code)} onBlur={() => setHover(null)}
          {...(labelled ? { role: 'button', tabIndex: 0, 'aria-label': name, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(code); } } } : {})}>
          <title>{name}</title>
          {shape}
          {marked === code && <polygon points={points} fill="#fbbf2455" stroke="#f59e0b" strokeWidth={2.5} strokeLinejoin="round" />}
          {f.front && <polyline points={handle.join(' ')} stroke="#78716c" strokeWidth={2.5} strokeLinecap="round" />}
          {labelled && <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#0f172a">{code}</text>}
          {labelled && low && <circle cx={x + 13} cy={y - 6} r={4} fill="#ef4444" />}
        </g>
      );
    })}
    {marked && (() => {
      // floating tag above the marked cabinet, painted last so nothing covers it
      const u = UNITS.find(c => c.code === marked && !hidden.includes(c.code[0]));
      if (!u) return null;
      const top = project([(u.x0 + u.x1) / 2, (u.y0 + u.y1) / 2, u.z1]);
      const text = info(u.code).tip, width = text.length * 7.5 + 20;
      return (
        <g pointerEvents="none">
          <line x1={top.x} y1={top.y} x2={top.x} y2={top.y - 20} stroke="#0f172a" strokeWidth={1.5} />
          <rect x={top.x - width / 2} y={top.y - 44} width={width} height={24} rx={12} fill="#0f172a" />
          <text x={top.x} y={top.y - 28} textAnchor="middle" fontSize={12} fontWeight={600} fill="#ffffff">{text}</text>
        </g>
      );
    })()}
  </>;
}

type View = { angle: number; zoom: number; x: number; y: number };
const HOME: View = { angle: 0, zoom: 1, x: 0, y: 0 };
const STORE = 'lab-view';
const fit = (v: View): View => {
  const zoom = Math.min(4, Math.max(1, v.zoom));
  const limit = (n: number, size: number) => Math.max(-size, Math.min(size, n));
  return { angle: ((v.angle % 360) + 360) % 360, zoom, x: limit(v.x, BASE.w * (zoom - 1) / 2), y: limit(v.y, BASE.h * (zoom - 1) / 2) };
};

export default function LabRoom({ info, onPick, hidden, flash }: Props) {
  const [view, setView] = useState<View | null>(null); // null until the saved view is read
  const { angle, zoom, x, y } = view ?? HOME;
  const change = (f: (v: View) => View) => setView(v => fit(f(v ?? HOME)));
  const svg = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(0);

  useEffect(() => {
    let saved = HOME;
    try {
      const v = JSON.parse(localStorage.getItem(STORE) || '');
      if ([v.angle, v.zoom, v.x, v.y].every(Number.isFinite)) saved = fit(v);
    } catch { /* nothing saved, or storage blocked */ }
    setView(saved);

    // React's onWheel is passive, so the page would scroll while zooming
    const el = svg.current!;
    const wheel = (e: WheelEvent) => { e.preventDefault(); change(v => ({ ...v, zoom: v.zoom * Math.exp(-e.deltaY / 500) })); };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);

  useEffect(() => {
    if (view) try { localStorage.setItem(STORE, JSON.stringify(view)); } catch { /* storage blocked */ }
  }, [view]);

  // show the whole room when pointing something out, so it cannot be off screen
  useEffect(() => { if (flash) change(v => ({ ...v, zoom: 1, x: 0, y: 0 })); }, [flash]);

  // drag turns the room, shift/right drag or two fingers move it, pinch zooms
  const move = (e: React.PointerEvent) => {
    const last = pointers.current.get(e.pointerId);
    if (!last) return;
    const now = { x: e.clientX, y: e.clientY }, dx = now.x - last.x, dy = now.y - last.y;
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1];
    pointers.current.set(e.pointerId, now);
    moved.current += Math.abs(dx) + Math.abs(dy);
    if (moved.current < 5) return; // still a click
    if (!svg.current!.hasPointerCapture(e.pointerId)) svg.current!.setPointerCapture(e.pointerId);
    const px = BASE.w / zoom / svg.current!.clientWidth; // drawing units per screen pixel
    if (other) {
      const ratio = Math.hypot(now.x - other.x, now.y - other.y) / (Math.hypot(last.x - other.x, last.y - other.y) || 1);
      change(v => ({ ...v, zoom: v.zoom * ratio, x: v.x - dx * px / 2, y: v.y - dy * px / 2 }));
    } else if (e.shiftKey || e.buttons === 2) change(v => ({ ...v, x: v.x - dx * px, y: v.y - dy * px }));
    else change(v => ({ ...v, angle: v.angle + dx * 0.4 }));
  };
  const up = (e: React.PointerEvent) => { pointers.current.delete(e.pointerId); };

  const w = BASE.w / zoom, h = BASE.h / zoom;
  const button = 'w-9 h-9 rounded-md border border-slate-200 bg-white/90 text-slate-700 hover:bg-slate-100';

  return (
    <div className="relative">
      <svg ref={svg} viewBox={`${BASE.x + (BASE.w - w) / 2 + x} ${BASE.y + (BASE.h - h) / 2 + y} ${w} ${h}`}
        className="w-full select-none touch-none cursor-grab active:cursor-grabbing"
        onPointerDown={e => { if (!pointers.current.size) moved.current = 0; pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); }}
        onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onPointerLeave={e => { if (!svg.current!.hasPointerCapture(e.pointerId)) up(e); }}
        onClickCapture={e => { if (e.detail && moved.current >= 5) e.stopPropagation(); }}
        onContextMenu={e => e.preventDefault()}>
        <Scene angle={angle} info={info} onPick={onPick} hidden={hidden} flash={flash} />
      </svg>
      <div className="absolute right-1 top-1 flex gap-1">
        <button type="button" className={button} aria-label="หมุนซ้าย" title="หมุนซ้าย" onClick={() => change(v => ({ ...v, angle: v.angle - 15 }))}>⟲</button>
        <button type="button" className={button} aria-label="หมุนขวา" title="หมุนขวา" onClick={() => change(v => ({ ...v, angle: v.angle + 15 }))}>⟳</button>
        <button type="button" className={button} aria-label="ซูมเข้า" title="ซูมเข้า" onClick={() => change(v => ({ ...v, zoom: v.zoom * 1.25 }))}>+</button>
        <button type="button" className={button} aria-label="ซูมออก" title="ซูมออก" onClick={() => change(v => ({ ...v, zoom: v.zoom / 1.25 }))}>−</button>
        <button type="button" className={`${button} flex items-center justify-center`} aria-label="รีเซ็ต" title="รีเซ็ต" onClick={() => setView(HOME)}><House className="w-4 h-4" /></button>
      </div>
    </div>
  );
}
