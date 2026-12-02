import { NextRequest, NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2';
import { getPool, TABLES } from '@/lib/db';
import type { OrderItem, OrderStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const rawId = decodeURIComponent(id).trim();
    const pool = getPool();

    const isNumeric = /^\d+$/.test(rawId);
    const [orderRows] = await pool.query<RowDataPacket[]>(
      isNumeric
        ? `SELECT id, order_number, customer_name, customer_phone, note, status, total_price, created_at, updated_at
           FROM ${TABLES.order} WHERE id = ?`
        : `SELECT id, order_number, customer_name, customer_phone, note, status, total_price, created_at, updated_at
           FROM ${TABLES.order} WHERE order_number = ?`,
      [isNumeric ? Number(rawId) : rawId.toUpperCase()]
    );

    if (orderRows.length === 0) {
      return NextResponse.json(
        { error: 'ไม่พบหมายเลขออเดอร์นี้ในระบบ' },
        { status: 404 }
      );
    }

    const order = orderRows[0];
    const [itemRows] = await pool.query<RowDataPacket[]>(
      `SELECT id, order_id, food_id, food_name, unit_price, quantity, line_total, special_notes
       FROM ${TABLES.orderItem}
       WHERE order_id = ?
       ORDER BY id ASC`,
      [order.id]
    );

    const items: OrderItem[] = itemRows.map((item) => ({
      id: Number(item.id),
      order_id: Number(item.order_id),
      food_id: String(item.food_id),
      food_name: String(item.food_name),
      unit_price: Number(item.unit_price),
      quantity: Number(item.quantity),
      line_total: Number(item.line_total),
      special_notes: item.special_notes || '',
    }));

    return NextResponse.json({
      order: {
        id: Number(order.id),
        order_number: String(order.order_number),
        customer_name: String(order.customer_name),
        customer_phone: order.customer_phone || '',
        note: order.note || '',
        status: order.status as OrderStatus,
        total_price: Number(order.total_price),
        created_at: order.created_at,
        updated_at: order.updated_at,
        items,
      },
    });
  } catch (error) {
    console.error('Error fetching order detail:', error);
    return NextResponse.json(
      { error: 'ไม่สามารถดึงรายละเอียดออเดอร์ได้' },
      { status: 500 }
    );
  }
}
