import { NextResponse } from 'next/server';
import db from '@/lib/db';
import bcrypt from 'bcryptjs';
import { getSession } from '@/lib/auth';

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const users = db.prepare('SELECT id, username, name, role, role_digit, created_at FROM users').all();
  return NextResponse.json(users);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { prefix, date, name, role, roleDigit } = await request.json();
    
    // Username: [Prefix][DDMMYYYY]
    const username = `${prefix}${date}`;
    // Password: [DDMMYYYY][RoleDigit]
    const passwordPlain = `${date}${roleDigit}`;
    const hashedPassword = await bcrypt.hash(passwordPlain, 10);

    const result = db.prepare('INSERT INTO users (username, password, name, role, role_digit) VALUES (?, ?, ?, ?, ?)').run(
      username, hashedPassword, name, role, roleDigit
    );

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    db.prepare('INSERT INTO activity_logs (user_id, action_type, description, ip_address) VALUES (?, ?, ?, ?)').run(
      session.id, 'CREATE_USER', `Created user ${username}`, ip
    );

    return NextResponse.json({ success: true, id: result.lastInsertRowid });
  } catch (error: any) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return NextResponse.json({ error: 'Username already exists' }, { status: 400 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
