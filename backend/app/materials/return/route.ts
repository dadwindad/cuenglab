import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { material_id, quantity } = await request.json();

    if (!Number.isInteger(quantity) || quantity <= 0) {
      return NextResponse.json({ error: 'Invalid quantity' }, { status: 400 });
    }

    const material = db.prepare('SELECT name FROM materials WHERE id = ?').get(material_id) as any;
    if (!material) {
      return NextResponse.json({ error: 'Material not found' }, { status: 404 });
    }

    const { borrowed } = db.prepare(`
      SELECT COALESCE(SUM(CASE WHEN type = 'WITHDRAW' AND is_loan = 1 THEN quantity WHEN type = 'RETURN' THEN -quantity END), 0) AS borrowed
      FROM transactions WHERE material_id = ? AND user_id = ?
    `).get(material_id, session.id) as { borrowed: number };

    if (quantity > borrowed) {
      return NextResponse.json({ error: `You can return at most ${Math.max(0, borrowed)}.` }, { status: 400 });
    }

    db.transaction(() => {
      db.prepare('UPDATE materials SET current_stock = current_stock + ? WHERE id = ?').run(quantity, material_id);
      db.prepare('INSERT INTO transactions (material_id, user_id, type, quantity) VALUES (?, ?, ?, ?)').run(
        material_id, session.id, 'RETURN', quantity
      );
      const ip = request.headers.get('x-forwarded-for') || 'unknown';
      db.prepare('INSERT INTO activity_logs (user_id, action_type, description, ip_address) VALUES (?, ?, ?, ?)').run(
        session.id, 'RETURN_MATERIAL', `Returned ${quantity} of ${material.name}`, ip
      );
    })();

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
