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
  const { project_code, project_name, total_budget, current_balance, start_date, end_date } = body;

  try {
    const project = db.prepare('SELECT project_name FROM projects WHERE id = ?').get(id) as any;
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    db.prepare(`
      UPDATE projects 
      SET project_code = ?, project_name = ?, total_budget = ?, current_balance = ?, start_date = ?, end_date = ?
      WHERE id = ?
    `).run(project_code, project_name, total_budget, current_balance, start_date, end_date, id);

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    db.prepare('INSERT INTO activity_logs (user_id, action_type, description, ip_address) VALUES (?, ?, ?, ?)').run(
      session.id, 'UPDATE_PROJECT', `Updated project ${project_name}`, ip
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return NextResponse.json({ error: 'Project code already exists' }, { status: 400 });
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
    const project = db.prepare('SELECT project_name FROM projects WHERE id = ?').get(id) as any;
    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    db.prepare('DELETE FROM projects WHERE id = ?').run(id);

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    db.prepare('INSERT INTO activity_logs (user_id, action_type, description, ip_address) VALUES (?, ?, ?, ?)').run(
      session.id, 'DELETE_PROJECT', `Deleted project ${project.project_name}`, ip
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
      return NextResponse.json({ error: 'Cannot delete project with existing transactions' }, { status: 400 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
