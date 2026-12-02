import { NextRequest, NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2';
import { getPool, TABLES } from '@/lib/db';
import { STATUS_FLOW, type OrderStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

const VALID_STATUSES: OrderStatus[] = ['PENDING', 'PREPARING', 'READY', 'COMPLETED'];

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    const { id } = await params;
    const rawId = decodeURIComponent(id).trim();
    const body = await request.json();
    const nextStatus = String(body.status || '').toUpperCase() as OrderStatus;

    if (!VALID_STATUSES.includes(nextStatus)) {
      return NextResponse.json(
        { error: 'สถานะที่ระบุไม่ถูกต้อง' },
        { status: 400 }
      );
    }

    const isNumeric = /^\d+$/.test(rawId);

    await connection.beginTransaction();

    const [rows] = await connection.query<RowDataPacket[]>(
      isNumeric
        ? `SELECT id, order_number, status FROM ${TABLES.order} WHERE id = ? FOR UPDATE`
        : `SELECT id, order_number, status FROM ${TABLES.order} WHERE order_number = ? FOR UPDATE`,
      [isNumeric ? Number(rawId) : rawId.toUpperCase()]
    );

    if (rows.length === 0) {
      await connection.rollback();
      return NextResponse.json(
        { error: 'ไม่พบออเดอร์ที่ต้องการอัปเดต' },
        { status: 404 }
      );
    }

    const currentOrder = rows[0];
    const currentStatus = currentOrder.status as OrderStatus;
    const allowedNext = STATUS_FLOW[currentStatus];

    if (allowedNext === null) {
      await connection.rollback();
      return NextResponse.json(
        { error: `ออเดอร์ ${currentOrder.order_number} อยู่ในสถานะ Completed แล้ว ไม่สามารถเปลี่ยนสถานะได้อีก` },
        { status: 400 }
      );
    }

    if (nextStatus !== allowedNext) {
      await connection.rollback();
      return NextResponse.json(
        {
          error: `การเปลี่ยนสถานะต้องเป็นไปตามลำดับ ห้ามข้ามขั้นตอนหรือย้อนสถานะ (${currentStatus} ต้องเปลี่ยนเป็น ${allowedNext} เท่านั้น)`,
        },
        { status: 400 }
      );
    }

    await connection.query(
      `UPDATE ${TABLES.order} SET status = ? WHERE id = ?`,
      [nextStatus, currentOrder.id]
    );

    await connection.commit();

    const [updatedRows] = await connection.query<RowDataPacket[]>(
      `SELECT id, order_number, customer_name, customer_phone, note, status, total_price, created_at, updated_at
       FROM ${TABLES.order} WHERE id = ?`,
      [currentOrder.id]
    );

    const updated = updatedRows[0];

    return NextResponse.json({
      order: {
        id: Number(updated.id),
        order_number: String(updated.order_number),
        customer_name: String(updated.customer_name),
        customer_phone: updated.customer_phone || '',
        note: updated.note || '',
        status: updated.status as OrderStatus,
        total_price: Number(updated.total_price),
        created_at: updated.created_at,
        updated_at: updated.updated_at,
      },
    });
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // ignore rollback errors
    }
    console.error('Error updating order status:', error);
    return NextResponse.json(
      { error: 'ไม่สามารถอัปเดตสถานะออเดอร์ได้' },
      { status: 500 }
    );
  } finally {
    connection.release();
  }
}
