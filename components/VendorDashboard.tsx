'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChefHat,
  Clock,
  Flame,
  BellRing,
  CheckCircle2,
  RefreshCw,
  Search,
  ArrowRight,
  User,
  Phone,
  Radio,
  ListFilter,
} from 'lucide-react';
import OrderStatusStepper from '@/components/OrderStatusStepper';
import {
  STATUS_FLOW,
  STATUS_LABELS,
  type Order,
  type OrderStats,
  type OrderStatus,
} from '@/lib/types';

type FilterTab = 'ALL' | OrderStatus;

function formatBaht(value: number): string {
  return `฿${Number(value).toLocaleString('th-TH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatThaiTime(value: string): string {
  try {
    return new Date(value).toLocaleString('th-TH', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return value;
  }
}

const NEXT_ACTION_CONFIG: Record<
  Exclude<OrderStatus, 'COMPLETED'>,
  { label: string; sublabel: string; btnClass: string; icon: typeof Flame }
> = {
  PENDING: {
    label: 'รับออเดอร์ & เริ่มทำอาหาร',
    sublabel: 'Pending → Preparing',
    btnClass:
      'bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20',
    icon: Flame,
  },
  PREPARING: {
    label: 'ทำอาหารเสร็จแล้ว พร้อมเสิร์ฟ',
    sublabel: 'Preparing → Ready',
    btnClass:
      'bg-purple-600 hover:bg-purple-700 text-white shadow-sm shadow-purple-600/20',
    icon: BellRing,
  },
  READY: {
    label: 'ส่งมอบอาหารเรียบร้อย',
    sublabel: 'Ready → Completed',
    btnClass:
      'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/20',
    icon: CheckCircle2,
  },
};

export default function VendorDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<OrderStats>({
    total: 0,
    pending: 0,
    preparing: 0,
    ready: 0,
    completed: 0,
  });
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [lastUpdated, setLastUpdated] = useState<string>('');

  const fetchOrders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/orders', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'โหลดรายการออเดอร์ไม่สำเร็จ');
      setOrders(data.orders || []);
      if (data.stats) setStats(data.stats);
      setLastUpdated(
        new Date().toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการโหลดข้อมูล'
      );
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initOrders() {
      try {
        const res = await fetch('/api/orders', { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'โหลดรายการออเดอร์ไม่สำเร็จ');
        if (!cancelled) {
          setOrders(data.orders || []);
          if (data.stats) setStats(data.stats);
          setErrorMsg('');
          setLastUpdated(
            new Date().toLocaleTimeString('th-TH', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })
          );
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการโหลดข้อมูล'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void initOrders();
    const interval = setInterval(() => {
      void fetchOrders(true);
    }, 5000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [fetchOrders]);

  const handleAdvanceStatus = async (order: Order) => {
    const nextStatus = STATUS_FLOW[order.status];
    if (!nextStatus) return;

    setUpdatingOrderId(order.id);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/orders/${order.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'ไม่สามารถเปลี่ยนสถานะออเดอร์ได้');
      }
      await fetchOrders(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการอัปเดตสถานะ'
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesTab = activeTab === 'ALL' || order.status === activeTab;
      const matchesSearch =
        !q ||
        order.order_number.toLowerCase().includes(q) ||
        order.customer_name.toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });
  }, [orders, activeTab, searchQuery]);

  const summaryCards: {
    key: FilterTab;
    title: string;
    subtitle: string;
    count: number;
    icon: typeof Clock;
    activeRing: string;
    iconBg: string;
    countColor: string;
  }[] = [
    {
      key: 'ALL',
      title: 'ออเดอร์ทั้งหมด',
      subtitle: 'All Orders',
      count: stats.total,
      icon: ListFilter,
      activeRing: 'ring-2 ring-stone-800 border-stone-800',
      iconBg: 'bg-stone-100 text-stone-700',
      countColor: 'text-stone-900',
    },
    {
      key: 'PENDING',
      title: 'รอรับออเดอร์',
      subtitle: 'Pending',
      count: stats.pending,
      icon: Clock,
      activeRing: 'ring-2 ring-amber-500 border-amber-400',
      iconBg: 'bg-amber-100 text-amber-700',
      countColor: 'text-amber-700',
    },
    {
      key: 'PREPARING',
      title: 'กำลังทำอาหาร',
      subtitle: 'Preparing',
      count: stats.preparing,
      icon: Flame,
      activeRing: 'ring-2 ring-blue-500 border-blue-400',
      iconBg: 'bg-blue-100 text-blue-700',
      countColor: 'text-blue-700',
    },
    {
      key: 'READY',
      title: 'พร้อมให้ลูกค้ารับ',
      subtitle: 'Ready',
      count: stats.ready,
      icon: BellRing,
      activeRing: 'ring-2 ring-purple-500 border-purple-400',
      iconBg: 'bg-purple-100 text-purple-700',
      countColor: 'text-purple-700',
    },
    {
      key: 'COMPLETED',
      title: 'ส่งมอบเสร็จสิ้น',
      subtitle: 'Completed',
      count: stats.completed,
      icon: CheckCircle2,
      activeRing: 'ring-2 ring-emerald-500 border-emerald-400',
      iconBg: 'bg-emerald-100 text-emerald-700',
      countColor: 'text-emerald-700',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-600 text-white shadow-md shadow-orange-600/20">
            <ChefHat className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-stone-900 sm:text-2xl">
              หน้าร้านค้า (Vendor Dashboard)
            </h1>
            <p className="text-xs text-stone-500 sm:text-sm">
              จัดการคิวและเปลี่ยนสถานะตามลำดับ: Pending → Preparing → Ready → Completed
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            ซิงค์สดทุก 5 วินาที {lastUpdated ? `• ${lastUpdated}` : ''}
          </div>
          <button
            type="button"
            onClick={() => fetchOrders()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            รีเฟรช
          </button>
        </div>
      </div>

      {/* Status Summary Cards (Requirement B.8) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const isActive = activeTab === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setActiveTab(card.key)}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 ${
                isActive ? card.activeRing : 'border-stone-200 hover:border-stone-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-stone-500">
                  {card.subtitle}
                </span>
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-xl ${card.iconBg}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                <p className={`text-2xl font-extrabold ${card.countColor}`}>
                  {card.count}
                </p>
                <p className="text-xs font-medium text-stone-700">{card.title}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filter Bar & Search */}
      <div className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {summaryCards.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                activeTab === tab.key
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {tab.subtitle === 'All Orders' ? 'ทั้งหมด' : tab.subtitle} ({tab.count})
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหาหมายเลขออเดอร์ / ชื่อลูกค้า..."
            className="w-full rounded-xl border border-stone-200 bg-stone-50/70 py-2 pl-10 pr-4 text-xs text-stone-900 placeholder:text-stone-400 focus:border-orange-500 focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Orders List */}
      {loading && orders.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[...Array(4)].map((_, idx) => (
            <div
              key={idx}
              className="animate-pulse rounded-3xl border border-stone-200 bg-white p-6 space-y-4"
            >
              <div className="flex justify-between">
                <div className="h-6 w-32 rounded bg-stone-200" />
                <div className="h-6 w-24 rounded-full bg-stone-200" />
              </div>
              <div className="h-20 rounded-xl bg-stone-100" />
              <div className="h-10 rounded-xl bg-stone-200" />
            </div>
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-3xl border border-stone-200 bg-white p-14 text-center">
          <p className="text-4xl mb-2">📋</p>
          <p className="text-base font-bold text-stone-800">
            ยังไม่มีออเดอร์ในหมวดนี้
          </p>
          <p className="mt-1 text-sm text-stone-500">
            เมื่อลูกค้ายืนยันคำสั่งซื้อ ออเดอร์จะแสดงที่นี่โดยอัตโนมัติ
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filteredOrders.map((order) => {
            const statusInfo = STATUS_LABELS[order.status];
            const isUpdating = updatingOrderId === order.id;
            const nextAction =
              order.status !== 'COMPLETED'
                ? NEXT_ACTION_CONFIG[order.status]
                : null;
            const ActionIcon = nextAction?.icon;

            return (
              <div
                key={order.id}
                className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-5 shadow-sm transition-all hover:shadow-md"
              >
                <div className="space-y-4">
                  {/* Top row: Order Number, Customer, Status */}
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-stone-100 pb-3.5">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-xl font-extrabold text-stone-900">
                          {order.order_number}
                        </span>
                        <span className="text-xs font-medium text-stone-400">
                          {formatThaiTime(order.created_at)}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-stone-700">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <User className="h-3.5 w-3.5 text-orange-600" />
                          {order.customer_name}
                        </span>
                        {order.customer_phone && (
                          <span className="inline-flex items-center gap-1 text-xs text-stone-500">
                            <Phone className="h-3 w-3" />
                            {order.customer_phone}
                          </span>
                        )}
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${statusInfo.bg} ${statusInfo.color} ${statusInfo.border}`}
                    >
                      <span className={`h-2 w-2 rounded-full ${statusInfo.dot}`} />
                      {statusInfo.th}
                    </span>
                  </div>

                  {/* Mini Progress Stepper */}
                  <OrderStatusStepper status={order.status} compact />

                  {/* Food Items */}
                  <div className="rounded-2xl border border-stone-100 bg-stone-50/80 p-3.5 space-y-2">
                    {order.items?.map((item, idx) => (
                      <div
                        key={item.id || idx}
                        className="flex items-start justify-between gap-2 text-sm"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-stone-900">
                            {item.food_name}
                          </span>{' '}
                          <span className="inline-block rounded-md bg-orange-100 px-1.5 py-0.5 text-xs font-bold text-orange-700">
                            x{item.quantity}
                          </span>
                          {item.special_notes && (
                            <p className="mt-0.5 text-xs text-rose-600 font-medium">
                              * {item.special_notes}
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 font-semibold text-stone-700">
                          {formatBaht(item.line_total)}
                        </span>
                      </div>
                    ))}

                    {order.note && (
                      <div className="border-t border-stone-200/80 pt-2 text-xs text-stone-600">
                        <span className="font-semibold">หมายเหตุรวม:</span> {order.note}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom row: Total + Next Sequential Action */}
                <div className="mt-4 flex flex-col gap-3 border-t border-stone-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <span className="text-xs text-stone-500">ยอดรวมออเดอร์</span>
                    <p className="text-xl font-extrabold text-orange-600">
                      {formatBaht(order.total_price)}
                    </p>
                  </div>

                  {nextAction && ActionIcon ? (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleAdvanceStatus(order)}
                      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition active:scale-[0.99] disabled:opacity-60 sm:text-sm ${nextAction.btnClass}`}
                    >
                      {isUpdating ? (
                        <RefreshCw className="h-4 w-4 animate-spin" />
                      ) : (
                        <ActionIcon className="h-4 w-4" />
                      )}
                      <span className="text-left">
                        <span className="block leading-tight">{nextAction.label}</span>
                        <span className="block text-[10px] font-medium opacity-90">
                          {nextAction.sublabel}
                        </span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0" />
                    </button>
                  ) : (
                    <div className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      ส่งมอบอาหารแล้ว (Completed)
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
