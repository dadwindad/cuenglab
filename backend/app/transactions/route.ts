import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const params = new URL(request.url).searchParams;
  const type = params.get('type');
  const page = Math.max(1, parseInt(params.get('page') || '1') || 1);
  const all = params.get('all') === '1'; // for export; LIMIT -1 means no limit in SQLite
  const pageSize = 10;
  if (type !== 'RECEIVE' && type !== 'WITHDRAW') {
    return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
  }

  const rows = db.prepare(`
    SELECT t.id, t.quantity, t.status, t.timestamp, m.name as material_name, m.unit, u.name as user_name
    FROM transactions t
    JOIN materials m ON t.material_id = m.id
    LEFT JOIN users u ON t.user_id = u.id
    WHERE t.type = ?
    ORDER BY t.timestamp DESC, t.id DESC
    LIMIT ? OFFSET ?
  `).all(type, all ? -1 : pageSize, all ? 0 : (page - 1) * pageSize);

  if (all) return NextResponse.json({ rows });

  const { total } = db.prepare(
    'SELECT COUNT(*) as total FROM transactions t JOIN materials m ON t.material_id = m.id WHERE t.type = ?'
  ).get(type) as { total: number };

  return NextResponse.json({ rows, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
}
