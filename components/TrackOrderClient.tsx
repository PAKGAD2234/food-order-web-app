'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  RefreshCw,
  BellRing,
  Clock,
  UtensilsCrossed,
  ArrowLeft,
  Radio,
} from 'lucide-react';
import OrderStatusStepper from '@/components/OrderStatusStepper';
import { STATUS_LABELS, type Order } from '@/lib/types';

const RECENT_ORDERS_KEY = 'food_app_029_recent_orders';

function formatBaht(value: number): string {
  return `฿${Number(value).toLocaleString('th-TH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatThaiDateTime(value: string): string {
  try {
    return new Date(value).toLocaleString('th-TH', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return value;
  }
}

export default function TrackOrderClient() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('order') || '';

  const [query, setQuery] = useState<string>(initialQuery);
  const [orders, setOrders] = useState<Order[]>([]);
  const [recentOrders, setRecentOrders] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [lastUpdated, setLastUpdated] = useState<string>('');

  const fetchTrackedOrders = useCallback(async (searchText: string, silent = false) => {
    const trimmed = searchText.trim();
    if (!trimmed) {
      setOrders([]);
      setHasSearched(false);
      return;
    }

    if (!silent) setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(
        `/api/orders?q=${encodeURIComponent(trimmed)}`,
        { cache: 'no-store' }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ค้นหาออเดอร์ไม่สำเร็จ');
      setOrders(data.orders || []);
      setHasSearched(true);
      setLastUpdated(
        new Date().toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการค้นหา');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initTrack() {
      let targetQuery = initialQuery;
      try {
        const saved = localStorage.getItem(RECENT_ORDERS_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && !cancelled) {
            setRecentOrders(parsed);
            if (!targetQuery && parsed.length > 0) {
              targetQuery = parsed[0];
              setQuery(parsed[0]);
            }
          }
        }
      } catch {
        // ignore
      }

      if (targetQuery && !cancelled) {
        await fetchTrackedOrders(targetQuery);
      }
    }

    Promise.resolve().then(() => {
      if (!cancelled) {
        void initTrack();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [initialQuery, fetchTrackedOrders]);

  // Auto-poll every 4 seconds while watching an active query
  useEffect(() => {
    if (!query.trim() || !hasSearched) return;
    const hasActiveOrder = orders.some((o) => o.status !== 'COMPLETED');
    if (!hasActiveOrder && orders.length > 0) return;

    const timer = setInterval(() => {
      fetchTrackedOrders(query, true);
    }, 4000);
    return () => clearInterval(timer);
  }, [query, hasSearched, orders, fetchTrackedOrders]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTrackedOrders(query);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            กลับไปหน้าสั่งอาหาร
          </Link>
          <h1 className="text-2xl font-extrabold text-stone-900 sm:text-3xl">
            ติดตามสถานะออเดอร์ของคุณ
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            กรอกหมายเลขออเดอร์ (เช่น ORD-0001) หรือชื่อลูกค้า เพื่อดูความคืบหน้าแบบเรียลไทม์
          </p>
        </div>

        {hasSearched && (
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            อัปเดตอัตโนมัติ {lastUpdated ? `(${lastUpdated})` : ''}
          </div>
        )}
      </div>

      {/* Search Box */}
      <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm space-y-4">
        <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="กรอกหมายเลขออเดอร์ (เช่น ORD-0001) หรือชื่อลูกค้า..."
              className="w-full rounded-xl border border-stone-300 bg-stone-50/70 py-3 pl-11 pr-4 text-sm text-stone-900 placeholder:text-stone-400 focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-orange-700 disabled:opacity-50"
          >
            {loading ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            ค้นหาออเดอร์
          </button>
        </form>

        {recentOrders.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="flex items-center gap-1 text-xs font-medium text-stone-500">
              <Clock className="h-3.5 w-3.5" />
              ออเดอร์ล่าสุดของคุณ:
            </span>
            {recentOrders.map((orderNo) => (
              <button
                key={orderNo}
                type="button"
                onClick={() => {
                  setQuery(orderNo);
                  fetchTrackedOrders(orderNo);
                }}
                className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                  query.toUpperCase() === orderNo
                    ? 'bg-orange-600 text-white'
                    : 'bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100'
                }`}
              >
                {orderNo}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results */}
      {errorMsg && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {loading && orders.length === 0 && (
        <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center">
          <RefreshCw className="mx-auto h-8 w-8 animate-spin text-orange-500" />
          <p className="mt-3 text-sm font-medium text-stone-600">กำลังค้นหาข้อมูลออเดอร์...</p>
        </div>
      )}

      {!loading && hasSearched && orders.length === 0 && (
        <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center">
          <p className="text-4xl mb-2">🍽️</p>
          <p className="text-base font-bold text-stone-800">
            ไม่พบออเดอร์ที่ตรงกับ &ldquo;{query}&rdquo;
          </p>
          <p className="mt-1 text-sm text-stone-500">
            กรุณาตรวจสอบหมายเลขออเดอร์หรือชื่อลูกค้าอีกครั้ง
          </p>
        </div>
      )}

      <div className="space-y-5">
        {orders.map((order) => {
          const statusInfo = STATUS_LABELS[order.status];
          return (
            <div
              key={order.id}
              className="overflow-hidden rounded-3xl border border-stone-200 bg-white p-6 shadow-sm space-y-5"
            >
              <div className="flex flex-col gap-3 border-b border-stone-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-2xl font-extrabold text-stone-900">
                      {order.order_number}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${statusInfo.bg} ${statusInfo.color} ${statusInfo.border}`}
                    >
                      <span className={`h-2 w-2 rounded-full ${statusInfo.dot}`} />
                      {statusInfo.th}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-stone-600">
                    ลูกค้า: <span className="font-semibold text-stone-900">{order.customer_name}</span>{' '}
                    • สั่งเมื่อ {formatThaiDateTime(order.created_at)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => fetchTrackedOrders(query)}
                  className="inline-flex items-center gap-1.5 self-start rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  อัปเดตสถานะ
                </button>
              </div>

              {order.status === 'READY' && (
                <div className="flex items-center gap-3 rounded-2xl border border-purple-200 bg-purple-50 p-4 text-purple-900">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-600 text-white">
                    <BellRing className="h-5 w-5 animate-bounce" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">อาหารของคุณเสร็จพร้อมรับแล้ว!</p>
                    <p className="text-xs text-purple-700">
                      กรุณาแจ้งหมายเลขออเดอร์ {order.order_number} ที่เคาน์เตอร์ร้านเพื่อรับอาหาร
                    </p>
                  </div>
                </div>
              )}

              <OrderStatusStepper status={order.status} />

              <div className="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-4">
                <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-stone-800">
                  <UtensilsCrossed className="h-4 w-4 text-orange-600" />
                  รายละเอียดรายการอาหาร
                </h3>
                <div className="space-y-2">
                  {order.items?.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="flex items-start justify-between text-sm"
                    >
                      <div>
                        <span className="font-medium text-stone-900">
                          {item.food_name}
                        </span>{' '}
                        <span className="font-semibold text-orange-600">
                          x{item.quantity}
                        </span>
                        {item.special_notes && (
                          <p className="text-xs text-stone-500">
                            หมายเหตุ: {item.special_notes}
                          </p>
                        )}
                      </div>
                      <span className="font-semibold text-stone-800">
                        {formatBaht(item.line_total)}
                      </span>
                    </div>
                  ))}
                </div>

                {order.note && (
                  <p className="mt-3 border-t border-stone-200 pt-2.5 text-xs text-stone-600">
                    หมายเหตุถึงร้าน: <span className="font-medium">{order.note}</span>
                  </p>
                )}

                <div className="mt-3 flex items-center justify-between border-t border-stone-200 pt-3">
                  <span className="text-sm font-bold text-stone-700">ยอดรวมทั้งหมด</span>
                  <span className="text-xl font-extrabold text-orange-600">
                    {formatBaht(order.total_price)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
