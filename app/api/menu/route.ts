import { NextRequest, NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2';
import { getPool, TABLES } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const pool = getPool();
    const category = request.nextUrl.searchParams.get('category') || '';
    const query = (request.nextUrl.searchParams.get('q') || '').trim();

    const [categories] = await pool.query<RowDataPacket[]>(
      `SELECT id, name, icon, sort_order FROM ${TABLES.category} ORDER BY sort_order ASC, id ASC`
    );

    const conditions: string[] = ['is_available = 1'];
    const params: (string | number)[] = [];

    if (category && category !== 'all') {
      conditions.push('category_id = ?');
      params.push(category);
    }

    if (query) {
      conditions.push('(name LIKE ? OR description LIKE ?)');
      params.push(`%${query}%`, `%${query}%`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [foods] = await pool.query<RowDataPacket[]>(
      `SELECT id, category_id, name, description, price, image_url, image_emoji, is_available, sort_order
       FROM ${TABLES.food}
       ${whereClause}
       ORDER BY sort_order ASC, id ASC`,
      params
    );

    const normalizedFoods = foods.map((f) => ({
      ...f,
      price: Number(f.price),
      is_available: Number(f.is_available),
      sort_order: Number(f.sort_order),
    }));

    return NextResponse.json({
      categories,
      foods: normalizedFoods,
    });
  } catch (error) {
    console.error('Error fetching menu:', error);
    return NextResponse.json(
      { error: 'ไม่สามารถโหลดรายการอาหารได้' },
      { status: 500 }
    );
  }
}
