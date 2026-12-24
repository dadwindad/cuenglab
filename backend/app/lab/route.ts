import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const spots = db.prepare('SELECT * FROM storage_spots ORDER BY id').all();
  // borrowed = what this user still holds (withdrawn minus returned)
  const materials = db.prepare(`
    SELECT m.id, m.name, m.unit, m.current_stock, m.min_stock, m.spot_id,
      MAX(0, COALESCE(SUM(CASE WHEN t.type = 'WITHDRAW' AND t.is_loan = 1 THEN t.quantity WHEN t.type = 'RETURN' THEN -t.quantity END), 0)) AS borrowed
    FROM materials m
    LEFT JOIN transactions t ON t.material_id = m.id AND t.user_id = ?
    GROUP BY m.id
    ORDER BY m.name
  `).all(session.id);

  return NextResponse.json({ spots, materials, isAdmin: session.role === 'ADMIN' });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { name, x, y } = await request.json();
  if (typeof name !== 'string' || !name.trim()) {
    return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  }

  const result = db.prepare('INSERT INTO storage_spots (room_id, name, x, y) VALUES (1, ?, ?, ?)').run(name.trim(), Number(x) || 0, Number(y) || 0);

  return NextResponse.json({ success: true, id: result.lastInsertRowid });
}
