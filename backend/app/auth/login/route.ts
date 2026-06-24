import { NextResponse } from 'next/server';
import db from '@/lib/db';
import bcrypt from 'bcryptjs';
import { signToken } from '@/lib/auth';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    const user = db.prepare('SELECT * FROM users WHERE UPPER(username) = UPPER(?)').get(username) as any;

    if (!user) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const token = signToken({
      id: user.id,
      username: user.username,
      role: user.role,
      name: user.name
    });

    const cookieStore = await cookies();
    cookieStore.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 // 1 day
    });

    // Log activity
    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    db.prepare('INSERT INTO activity_logs (user_id, action_type, description, ip_address) VALUES (?, ?, ?, ?)').run(
      user.id, 'LOGIN', 'User logged in', ip
    );

    return NextResponse.json({ success: true, user: { id: user.id, username: user.username, role: user.role, name: user.name } });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
