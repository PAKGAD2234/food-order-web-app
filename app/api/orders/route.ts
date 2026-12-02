import { NextRequest, NextResponse } from 'next/server';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { getPool, TABLES } from '@/lib/db';
import type { OrderItem, OrderStats, OrderStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

const VALID_STATUSES: OrderStatus[] = ['PENDING', 'PREPARING', 'READY', 'COMPLETED'];

export async function GET(request: NextRequest) {
  try {
    const pool = getPool();
    const statusParam = (request.nextUrl.searchParams.get('status') || '').toUpperCase();
    const search = (request.nextUrl.searchParams.get('q') || '').trim();
    const orderNumber = (request.nextUrl.searchParams.get('orderNumber') || '').trim();

    // Always compute global status counts for the dashboard summary
    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT status, COUNT(*) AS cnt FROM ${TABLES.order} GROUP BY status`
    );

    const stats: OrderStats = {
      total: 0,
      pending: 0,
      preparing: 0,
      ready: 0,
      completed: 0,
    };

    for (const row of countRows) {
      const cnt = Number(row.cnt || 0);
      stats.total += cnt;
      if (row.status === 'PENDING') stats.pending = cnt;
      if (row.status === 'PREPARING') stats.preparing = cnt;
      if (row.status === 'READY') stats.ready = cnt;
      if (row.status === 'COMPLETED') stats.completed = cnt;
    }

    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (statusParam && VALID_STATUSES.includes(statusParam as OrderStatus)) {
      conditions.push('status = ?');
      params.push(statusParam);
    }

    if (orderNumber) {
      conditions.push('(order_number = ? OR id = ?)');
      const numericId = Number(orderNumber.replace(/\D/g, '')) || -1;
      params.push(orderNumber.toUpperCase(), numericId);
    } else if (search) {
      conditions.push('(order_number LIKE ? OR customer_name LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [orders] = await pool.query<RowDataPacket[]>(
      `SELECT id, order_number, customer_name, customer_phone, note, status, total_price, created_at, updated_at
       FROM ${TABLES.order}
       ${whereClause}
       ORDER BY created_at DESC, id DESC
       LIMIT 100`,
      params
    );

    if (orders.length === 0) {
      return NextResponse.json({ orders: [], stats });
    }

    const orderIds = orders.map((o) => o.id);
    const placeholders = orderIds.map(() => '?').join(', ');
    const [items] = await pool.query<RowDataPacket[]>(
      `SELECT id, order_id, food_id, food_name, unit_price, quantity, line_total, special_notes
       FROM ${TABLES.orderItem}
       WHERE order_id IN (${placeholders})
       ORDER BY id ASC`,
      orderIds
    );

    const itemsByOrder = new Map<number, OrderItem[]>();
    for (const item of items) {
      const orderId = Number(item.order_id);
      if (!itemsByOrder.has(orderId)) {
        itemsByOrder.set(orderId, []);
      }
      itemsByOrder.get(orderId)!.push({
        id: Number(item.id),
        order_id: orderId,
        food_id: String(item.food_id),
        food_name: String(item.food_name),
        unit_price: Number(item.unit_price),
        quantity: Number(item.quantity),
        line_total: Number(item.line_total),
        special_notes: item.special_notes || '',
      });
    }

    const hydratedOrders = orders.map((o) => ({
      id: Number(o.id),
      order_number: String(o.order_number),
      customer_name: String(o.customer_name),
      customer_phone: o.customer_phone || '',
      note: o.note || '',
      status: o.status as OrderStatus,
      total_price: Number(o.total_price),
      created_at: o.created_at,
      updated_at: o.updated_at,
      items: itemsByOrder.get(Number(o.id)) || [],
    }));

    return NextResponse.json({ orders: hydratedOrders, stats });
  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json(
      { error: 'ไม่สามารถดึงข้อมูลออเดอร์ได้' },
      { status: 500 }
    );
  }
}

interface IncomingOrderItem {
  food_id: string;
  quantity: number;
  special_notes?: string;
}

export async function POST(request: NextRequest) {
  const pool = getPool();
  const connection = await pool.getConnection();

  try {
    const body = await request.json();
    const customerName = String(body.customer_name || '').trim();
    const customerPhone = String(body.customer_phone || '').trim();
    const orderNote = String(body.note || '').trim();
    const rawItems: IncomingOrderItem[] = Array.isArray(body.items) ? body.items : [];

    if (!customerName) {
      return NextResponse.json(
        { error: 'กรุณากรอกชื่อลูกค้าก่อนยืนยันคำสั่งซื้อ' },
        { status: 400 }
      );
    }

    if (customerName.length > 100) {
      return NextResponse.json(
        { error: 'ชื่อลูกค้าต้องไม่เกิน 100 ตัวอักษร' },
        { status: 400 }
      );
    }

    if (rawItems.length === 0) {
      return NextResponse.json(
        { error: 'กรุณาเลือกอาหารอย่างน้อย 1 รายการในตะกร้า' },
        { status: 400 }
      );
    }

    // Validate quantities and collect unique food IDs
    const sanitizedItems = rawItems.map((item) => ({
      food_id: String(item.food_id || '').trim(),
      quantity: Math.floor(Number(item.quantity || 0)),
      special_notes: String(item.special_notes || '').trim().slice(0, 255),
    }));

    for (const item of sanitizedItems) {
      if (!item.food_id || item.quantity < 1 || item.quantity > 99) {
        return NextResponse.json(
          { error: 'ข้อมูลรายการอาหารหรือจำนวนไม่ถูกต้อง' },
          { status: 400 }
        );
      }
    }

    const uniqueFoodIds = [...new Set(sanitizedItems.map((i) => i.food_id))];
    const placeholders = uniqueFoodIds.map(() => '?').join(', ');

    await connection.beginTransaction();

    const [foodRows] = await connection.query<RowDataPacket[]>(
      `SELECT id, name, price, is_available FROM ${TABLES.food} WHERE id IN (${placeholders})`,
      uniqueFoodIds
    );

    const foodMap = new Map<string, { id: string; name: string; price: number; is_available: number }>();
    for (const row of foodRows) {
      foodMap.set(String(row.id), {
        id: String(row.id),
        name: String(row.name),
        price: Number(row.price),
        is_available: Number(row.is_available),
      });
    }

    let totalPrice = 0;
    const preparedItems: Omit<OrderItem, 'id' | 'order_id'>[] = [];

    for (const item of sanitizedItems) {
      const food = foodMap.get(item.food_id);
      if (!food || food.is_available !== 1) {
        await connection.rollback();
        return NextResponse.json(
          { error: `ไม่พบรายการอาหารหรือเมนูไม่พร้อมจำหน่าย (${item.food_id})` },
          { status: 400 }
        );
      }
      const lineTotal = Number((food.price * item.quantity).toFixed(2));
      totalPrice = Number((totalPrice + lineTotal).toFixed(2));
      preparedItems.push({
        food_id: food.id,
        food_name: food.name,
        unit_price: food.price,
        quantity: item.quantity,
        line_total: lineTotal,
        special_notes: item.special_notes,
      });
    }

    // Insert temporary order_number, then update to ORD-XXXX using auto_increment id
    const tempOrderNum = `TMP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const [orderResult] = await connection.query<ResultSetHeader>(
      `INSERT INTO ${TABLES.order} (order_number, customer_name, customer_phone, note, status, total_price)
       VALUES (?, ?, ?, ?, 'PENDING', ?)`,
      [tempOrderNum, customerName, customerPhone, orderNote, totalPrice]
    );

    const newOrderId = orderResult.insertId;
    const orderNumber = `ORD-${String(newOrderId).padStart(4, '0')}`;

    await connection.query(
      `UPDATE ${TABLES.order} SET order_number = ? WHERE id = ?`,
      [orderNumber, newOrderId]
    );

    for (const item of preparedItems) {
      await connection.query(
        `INSERT INTO ${TABLES.orderItem} (order_id, food_id, food_name, unit_price, quantity, line_total, special_notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          newOrderId,
          item.food_id,
          item.food_name,
          item.unit_price,
          item.quantity,
          item.line_total,
          item.special_notes || '',
        ]
      );
    }

    await connection.commit();

    const [createdRows] = await connection.query<RowDataPacket[]>(
      `SELECT id, order_number, customer_name, customer_phone, note, status, total_price, created_at, updated_at
       FROM ${TABLES.order} WHERE id = ?`,
      [newOrderId]
    );

    const created = createdRows[0];

    return NextResponse.json(
      {
        order: {
          id: Number(created.id),
          order_number: String(created.order_number),
          customer_name: String(created.customer_name),
          customer_phone: created.customer_phone || '',
          note: created.note || '',
          status: created.status as OrderStatus,
          total_price: Number(created.total_price),
          created_at: created.created_at,
          updated_at: created.updated_at,
          items: preparedItems,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // ignore rollback errors
    }
    console.error('Error creating order:', error);
    return NextResponse.json(
      { error: 'เกิดข้อผิดพลาดในการสร้างคำสั่งซื้อ กรุณาลองใหม่อีกครั้ง' },
      { status: 500 }
    );
  } finally {
    connection.release();
  }
}
