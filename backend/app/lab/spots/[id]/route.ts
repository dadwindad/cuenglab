import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';

type Params = { params: Promise<{ id: string }> };

// Rename / move a spot, or put a material in it ({ material_id }) or take one out ({ material_id, remove: true })
export async function PUT(request: Request, { params }: Params) {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const spot = db.prepare('SELECT * FROM storage_spots WHERE id = ?').get(id) as any;
  if (!spot) {
    return NextResponse.json({ error: 'Spot not found' }, { status: 404 });
  }

  const { name, x, y, material_id, remove } = await request.json();

  if (material_id) {
    db.prepare('UPDATE materials SET spot_id = ? WHERE id = ?').run(remove ? null : spot.id, material_id);
  } else {
    db.prepare('UPDATE storage_spots SET name = ?, x = ?, y = ? WHERE id = ?').run(
      (typeof name === 'string' && name.trim()) || spot.name,
      Number.isInteger(x) ? x : spot.x,
      Number.isInteger(y) ? y : spot.y,
      spot.id
    );
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request, { params }: Params) {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  db.transaction(() => {
    db.prepare('UPDATE materials SET spot_id = NULL WHERE spot_id = ?').run(id);
    db.prepare('DELETE FROM storage_spots WHERE id = ?').run(id);
  })();

  return NextResponse.json({ success: true });
}
