import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  try {
    const { status } = await request.json();
    
    if (status !== 'COMPLETED' && status !== 'REJECTED') {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const transaction = db.prepare('SELECT * FROM transactions WHERE id = ?').get(id) as any;
    if (!transaction) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }

    if (transaction.status === 'COMPLETED') {
      return NextResponse.json({ error: 'Transaction is already completed' }, { status: 400 });
    }

    const dbTransaction = db.transaction(() => {
      db.prepare('UPDATE transactions SET status = ? WHERE id = ?').run(status, id);

      if (status === 'COMPLETED' && transaction.type === 'RECEIVE') {
        // Update stock
        db.prepare('UPDATE materials SET current_stock = current_stock + ? WHERE id = ?').run(transaction.quantity, transaction.material_id);
        
        // We don't have the cost in the transactions table!
        // Wait, cost is not saved in transactions. It's only deducted from the project balance at the time of receive.
        // Let's check if we can add cost to transactions.
      }

      // Log activity
      const ip = request.headers.get('x-forwarded-for') || 'unknown';
      db.prepare('INSERT INTO activity_logs (user_id, action_type, description, ip_address) VALUES (?, ?, ?, ?)').run(
        session.id, 'UPDATE_TRANSACTION', `Updated transaction ${id} status to ${status}`, ip
      );
    });

    dbTransaction();

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
