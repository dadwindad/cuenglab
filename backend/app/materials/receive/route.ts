import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';
import { writeFile } from 'fs/promises';
import path from 'path';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const material_id = formData.get('material_id') as string;
    let project_id = formData.get('project_id') as string | null;
    if (project_id === 'none') project_id = null;
    
    const quantity = parseInt(formData.get('quantity') as string);
    const cost = parseFloat(formData.get('cost') as string);
    const status = formData.get('status') as string || 'COMPLETED';
    const receiptFile = formData.get('receipt') as File | null;

    let receipt_url = null;
    if (receiptFile) {
      const bytes = await receiptFile.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const filename = `${Date.now()}-${receiptFile.name}`;
      const uploadDir = path.join(process.cwd(), 'public', 'uploads');
      
      // Ensure directory exists
      const fs = require('fs');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      
      await writeFile(path.join(uploadDir, filename), buffer);
      receipt_url = `/uploads/${filename}`;
    }

    const transaction = db.transaction(() => {
      // Update stock
      if (status === 'COMPLETED') {
        db.prepare('UPDATE materials SET current_stock = current_stock + ? WHERE id = ?').run(quantity, material_id);
      }
      
      // Update project budget
      if (project_id && cost && status === 'COMPLETED') {
        db.prepare('UPDATE projects SET current_balance = current_balance - ? WHERE id = ?').run(cost, project_id);
      }

      // Record transaction
      db.prepare(`
        INSERT INTO transactions (material_id, project_id, user_id, type, quantity, receipt_url, status) 
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(material_id, project_id || null, session.id, 'RECEIVE', quantity, receipt_url, status);

      // Log activity
      const ip = request.headers.get('x-forwarded-for') || 'unknown';
      db.prepare('INSERT INTO activity_logs (user_id, action_type, description, ip_address) VALUES (?, ?, ?, ?)').run(
        session.id, 'RECEIVE_MATERIAL', `Received ${quantity} of material ID ${material_id}`, ip
      );
    });

    transaction();

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
