import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();
  const { barcode, name, category, unit, location_note, min_stock } = body;

  try {
    const material = db.prepare('SELECT name FROM materials WHERE id = ?').get(id) as any;
    if (!material) {
      return NextResponse.json({ error: 'Material not found' }, { status: 404 });
    }

    db.prepare(`
      UPDATE materials 
      SET barcode = ?, name = ?, category = ?, unit = ?, location_note = ?, min_stock = ?
      WHERE id = ?
    `).run(barcode, name, category, unit, location_note, min_stock, id);

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    db.prepare('INSERT INTO activity_logs (user_id, action_type, description, ip_address) VALUES (?, ?, ?, ?)').run(
      session.id, 'UPDATE_MATERIAL', `Updated material ${name}`, ip
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return NextResponse.json({ error: 'Barcode already exists' }, { status: 400 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  try {
    const material = db.prepare('SELECT name FROM materials WHERE id = ?').get(id) as any;
    if (!material) {
      return NextResponse.json({ error: 'Material not found' }, { status: 404 });
    }

    db.prepare('DELETE FROM materials WHERE id = ?').run(id);

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    db.prepare('INSERT INTO activity_logs (user_id, action_type, description, ip_address) VALUES (?, ?, ?, ?)').run(
      session.id, 'DELETE_MATERIAL', `Deleted material ${material.name}`, ip
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
      return NextResponse.json({ error: 'Cannot delete material with existing transactions' }, { status: 400 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
