import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const materials = db.prepare('SELECT * FROM materials ORDER BY current_stock ASC').all();
  
  // Also get recent withdrawals to show "in-use"
  const recentWithdrawals = db.prepare(`
    SELECT t.*, m.name as material_name, u.name as user_name 
    FROM transactions t 
    JOIN materials m ON t.material_id = m.id 
    JOIN users u ON t.user_id = u.id 
    WHERE t.type = 'WITHDRAW' 
    ORDER BY t.timestamp DESC 
    LIMIT 50
  `).all();

  return NextResponse.json({ materials, recentWithdrawals });
}
