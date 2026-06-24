import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const projects = db.prepare('SELECT * FROM projects').all();
  return NextResponse.json(projects);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { project_name, funding_source, budget_amount, start_date, end_date } = await request.json();
    
    const result = db.prepare(`
      INSERT INTO projects (project_name, funding_source, budget_amount, current_balance, start_date, end_date) 
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(project_name, funding_source, budget_amount, budget_amount, start_date, end_date);

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    db.prepare('INSERT INTO activity_logs (user_id, action_type, description, ip_address) VALUES (?, ?, ?, ?)').run(
      session.id, 'CREATE_PROJECT', `Created project ${project_name}`, ip
    );

    return NextResponse.json({ success: true, id: result.lastInsertRowid });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
