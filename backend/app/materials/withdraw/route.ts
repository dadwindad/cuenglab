import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { material_id, quantity, project_id, loan } = await request.json();
    
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return NextResponse.json({ error: 'Invalid quantity' }, { status: 400 });
    }

    const material = db.prepare('SELECT current_stock, name FROM materials WHERE id = ?').get(material_id) as any;
    
    if (!material) {
      return NextResponse.json({ error: 'Material not found' }, { status: 404 });
    }

    if (material.current_stock < quantity) {
      return NextResponse.json({ error: `Insufficient stock. Only ${material.current_stock} available.` }, { status: 400 });
    }

    const transaction = db.transaction(() => {
      // Update stock
      db.prepare('UPDATE materials SET current_stock = current_stock - ? WHERE id = ?').run(quantity, material_id);
      
      // Record transaction
      db.prepare(`
        INSERT INTO transactions (material_id, project_id, user_id, type, quantity, is_loan) 
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(material_id, project_id || null, session.id, 'WITHDRAW', quantity, loan === true ? 1 : 0);

      // Log activity
      const ip = request.headers.get('x-forwarded-for') || 'unknown';
      db.prepare('INSERT INTO activity_logs (user_id, action_type, description, ip_address) VALUES (?, ?, ?, ?)').run(
        session.id, 'WITHDRAW_MATERIAL', `${loan === true ? 'Borrowed' : 'Withdrew'} ${quantity} of ${material.name}`, ip
      );
    });

    transaction();

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
