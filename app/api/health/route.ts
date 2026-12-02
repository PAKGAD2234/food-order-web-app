import { NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2';
import { getPool, TABLES } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const pool = getPool();
    const [catRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS count FROM ${TABLES.category}`
    );
    const [foodRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS count FROM ${TABLES.food}`
    );
    const [orderRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS count FROM ${TABLES.order}`
    );

    return NextResponse.json({
      ok: true,
      tables: TABLES,
      counts: {
        categories: Number(catRows[0]?.count || 0),
        foods: Number(foodRows[0]?.count || 0),
        orders: Number(orderRows[0]?.count || 0),
      },
    });
  } catch (error) {
    console.error('Health check failed:', error);
    return NextResponse.json(
      { ok: false, error: 'ไม่สามารถเชื่อมต่อฐานข้อมูลได้' },
      { status: 500 }
    );
  }
}
