import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search');

  let materials;
  if (search) {
    materials = db.prepare('SELECT * FROM materials WHERE name LIKE ? OR barcode LIKE ?').all(`%${search}%`, `%${search}%`);
  } else {
    materials = db.prepare('SELECT * FROM materials').all();
  }

  return NextResponse.json(materials);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { barcode, name, category, unit, min_stock, location_note } = await request.json();
    
    const result = db.prepare(`
      INSERT INTO materials (barcode, name, category, unit, min_stock, location_note) 
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(barcode, name, category, unit, min_stock, location_note);

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    db.prepare('INSERT INTO activity_logs (user_id, action_type, description, ip_address) VALUES (?, ?, ?, ?)').run(
      session.id, 'CREATE_MATERIAL', `Created material ${name}`, ip
    );

    return NextResponse.json({ success: true, id: result.lastInsertRowid });
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return NextResponse.json({ error: 'Barcode already exists' }, { status: 400 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
