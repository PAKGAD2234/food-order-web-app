'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Search,
  CheckCircle2,
  ArrowRight,
  User,
  Phone,
  FileText,
  Sparkles,
  RefreshCw,
  X,
  Clock,
} from 'lucide-react';
import FoodImage from '@/components/FoodImage';
import OrderStatusStepper from '@/components/OrderStatusStepper';
import {
  STATUS_LABELS,
  type CartItem,
  type Category,
  type FoodItem,
  type Order,
} from '@/lib/types';

const RECENT_ORDERS_KEY = 'food_app_029_recent_orders';

function formatBaht(value: number): string {
  return `฿${Number(value).toLocaleString('th-TH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export default function CustomerApp() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loadingMenu, setLoadingMenu] = useState<boolean>(true);
  const [menuError, setMenuError] = useState<string>('');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [mobileCartOpen, setMobileCartOpen] = useState<boolean>(false);

  // Checkout form
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [orderNote, setOrderNote] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string>('');

  // Confirmed & live tracked order
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [recentOrderNumbers, setRecentOrderNumbers] = useState<string[]>([]);

  const fetchMenu = useCallback(async () => {
    setLoadingMenu(true);
    setMenuError('');
    try {
      const res = await fetch('/api/menu', { cache: 'no-store' });
      if (!res.ok) throw new Error('โหลดเมนูอาหารไม่สำเร็จ');
      const data = await res.json();
      setCategories(data.categories || []);
      setFoods(data.foods || []);
    } catch (err) {
      setMenuError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการโหลดเมนู');
    } finally {
      setLoadingMenu(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialData() {
      try {
        const res = await fetch('/api/menu', { cache: 'no-store' });
        if (!res.ok) throw new Error('โหลดเมนูอาหารไม่สำเร็จ');
        const data = await res.json();
        if (!cancelled) {
          setCategories(data.categories || []);
          setFoods(data.foods || []);
          setMenuError('');
        }
      } catch (err) {
        if (!cancelled) {
          setMenuError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการโหลดเมนู');
        }
      } finally {
        if (!cancelled) setLoadingMenu(false);
      }

      try {
        const saved = localStorage.getItem(RECENT_ORDERS_KEY);
        if (saved && !cancelled) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setRecentOrderNumbers(parsed);
        }
      } catch {
        // ignore localStorage read errors
      }
    }

    loadInitialData();
    return () => {
      cancelled = true;
    };
  }, []);

  // Poll live status when confirmedOrder modal is open and not yet COMPLETED
  useEffect(() => {
    if (!confirmedOrder || confirmedOrder.status === 'COMPLETED') return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/${confirmedOrder.order_number}`, {
          cache: 'no-store',
        });
        if (res.ok) {
          const data = await res.json();
          if (data.order) {
            setConfirmedOrder(data.order);
          }
        }
      } catch {
        // silent retry
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [confirmedOrder]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((c) => map.set(c.id, c));
    return map;
  }, [categories]);

  const filteredFoods = useMemo(() => {
    return foods.filter((food) => {
      const matchesCat =
        selectedCategory === 'all' || food.category_id === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        food.name.toLowerCase().includes(q) ||
        food.description.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [foods, selectedCategory, searchQuery]);

  const cartTotalQty = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartTotalPrice = useMemo(
    () => cart.reduce((sum, item) => sum + item.food.price * item.quantity, 0),
    [cart]
  );

  const getCartQuantity = (foodId: string): number => {
    return cart.find((item) => item.food.id === foodId)?.quantity || 0;
  };

  const addToCart = (food: FoodItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.food.id === food.id);
      if (existing) {
        return prev.map((i) =>
          i.food.id === food.id ? { ...i, quantity: Math.min(99, i.quantity + 1) } : i
        );
      }
      return [...prev, { food, quantity: 1, special_notes: '' }];
    });
  };

  const updateCartQuantity = (foodId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.food.id === foodId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const updateCartItemNote = (foodId: string, note: string) => {
    setCart((prev) =>
      prev.map((item) =>
        item.food.id === foodId ? { ...item, special_notes: note } : item
      )
    );
  };

  const removeFromCart = (foodId: string) => {
    setCart((prev) => prev.filter((item) => item.food.id !== foodId));
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (cart.length === 0) {
      setSubmitError('กรุณาเลือกอาหารลงตะกร้าก่อนสั่งซื้อ');
      return;
    }

    if (!customerName.trim()) {
      setSubmitError('กรุณากรอกชื่อลูกค้าเพื่อใช้เรียกคิวรับอาหาร');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          note: orderNote.trim(),
          items: cart.map((item) => ({
            food_id: item.food.id,
            quantity: item.quantity,
            special_notes: item.special_notes || '',
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'ไม่สามารถยืนยันคำสั่งซื้อได้');
      }

      const createdOrder: Order = data.order;
      setConfirmedOrder(createdOrder);
      setCart([]);
      setOrderNote('');
      setMobileCartOpen(false);

      // Persist recent order numbers in localStorage
      setRecentOrderNumbers((prev) => {
        const next = [
          createdOrder.order_number,
          ...prev.filter((n) => n !== createdOrder.order_number),
        ].slice(0, 5);
        try {
          localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการส่งคำสั่งซื้อ'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const refreshConfirmedOrder = async () => {
    if (!confirmedOrder) return;
    try {
      const res = await fetch(`/api/orders/${confirmedOrder.order_number}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.order) setConfirmedOrder(data.order);
      }
    } catch {
      // ignore
    }
  };

  const renderCartContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-stone-900">ตะกร้าสินค้าของคุณ</h2>
            <p className="text-xs text-stone-500">
              {cartTotalQty > 0 ? `ทั้งหมด ${cartTotalQty} รายการ` : 'ยังไม่มีอาหารในตะกร้า'}
            </p>
          </div>
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={() => setCart([])}
            className="text-xs font-medium text-rose-600 hover:text-rose-700 hover:underline"
          >
            ล้างตะกร้า
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 max-h-[380px] lg:max-h-[420px]">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-stone-100 text-3xl">
              🛒
            </div>
            <p className="text-sm font-medium text-stone-700">ยังไม่มีรายการอาหาร</p>
            <p className="mt-1 text-xs text-stone-400">
              กดปุ่ม &ldquo;เพิ่มลงตะกร้า&rdquo; ที่เมนูอาหารด้านซ้ายได้เลย
            </p>
          </div>
        ) : (
          cart.map((item) => (
            <div
              key={item.food.id}
              className="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-3 transition-colors hover:border-orange-200"
            >
              <div className="flex items-start gap-3">
                <FoodImage
                  src={item.food.image_url}
                  alt={item.food.name}
                  emoji={item.food.image_emoji}
                  className="h-14 w-14 shrink-0 rounded-xl border border-stone-200"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate text-sm font-semibold text-stone-900">
                      {item.food.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.food.id)}
                      className="rounded-lg p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                      title="ลบรายการนี้"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-xs text-stone-500">
                    {formatBaht(item.food.price)} / จาน
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-1.5 py-1">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.food.id, -1)}
                        className="flex h-6 w-6 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100"
                        aria-label="ลดจำนวน"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold text-stone-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.food.id, 1)}
                        className="flex h-6 w-6 items-center justify-center rounded-lg text-orange-600 hover:bg-orange-50"
                        aria-label="เพิ่มจำนวน"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-orange-600">
                      {formatBaht(item.food.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
              <input
                type="text"
                value={item.special_notes || ''}
                onChange={(e) => updateCartItemNote(item.food.id, e.target.value)}
                placeholder="หมายเหตุจานนี้ (เช่น ไม่ใส่พริก, ไข่เจียว)"
                className="mt-2.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-700 placeholder:text-stone-400 focus:border-orange-400 focus:outline-none"
              />
            </div>
          ))
        )}
      </div>

      <form onSubmit={handlePlaceOrder} className="border-t border-stone-200 bg-white p-5 space-y-3.5">
        <div className="flex items-center justify-between rounded-xl bg-orange-50/70 px-4 py-3 border border-orange-100">
          <span className="text-sm font-medium text-stone-700">ยอดรวมทั้งหมด</span>
          <span className="text-xl font-bold text-orange-600">
            {formatBaht(cartTotalPrice)}
          </span>
        </div>

        <div className="space-y-2.5">
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-stone-700">
              <User className="h-3.5 w-3.5 text-orange-600" />
              ชื่อลูกค้า <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="กรอกชื่อเล่นหรือชื่อจริง (เช่น คุณสมชาย)"
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-stone-600">
                <Phone className="h-3.5 w-3.5 text-stone-400" />
                เบอร์ติดต่อ (ไม่บังคับ)
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="08x-xxx-xxxx"
                className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2 text-xs text-stone-800 placeholder:text-stone-400 focus:border-orange-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-stone-600">
                <FileText className="h-3.5 w-3.5 text-stone-400" />
                หมายเหตุเพิ่มเติมถึงร้าน (ไม่บังคับ)
              </label>
              <input
                type="text"
                value={orderNote}
                onChange={(e) => setOrderNote(e.target.value)}
                placeholder="เช่น ทานที่ร้าน / กลับบ้าน"
                className="w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3 py-2 text-xs text-stone-800 placeholder:text-stone-400 focus:border-orange-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {submitError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {submitError}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || cart.length === 0}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-red-500 px-4 py-3 text-sm font-bold text-white shadow-md shadow-orange-600/25 transition-all hover:from-orange-500 hover:to-red-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              กำลังส่งคำสั่งซื้อ...
            </>
          ) : (
            <>
              ยืนยันคำสั่งซื้อ ({formatBaht(cartTotalPrice)})
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 pb-28 lg:pb-10">
      {/* Hero Banner */}
      <section className="mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-orange-600 via-orange-500 to-amber-500 p-6 text-white shadow-lg shadow-orange-500/20 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-medium backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              สั่งอาหารออนไลน์ ไม่ต้องต่อคิวหน้าร้าน
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              เลือกเมนูจานโปรด แล้วรอรับคิวได้เลย
            </h1>
            <p className="mt-1.5 text-sm text-orange-50 sm:text-base">
              สั่งอาหาร กรอกชื่อ รับหมายเลขออเดอร์ และติดตามสถานะสดๆ ตั้งแต่กำลังปรุงจนพร้อมเสิร์ฟ
            </p>
          </div>

          {recentOrderNumbers.length > 0 && (
            <div className="rounded-2xl bg-white/15 p-4 backdrop-blur-md border border-white/20">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-orange-50">
                <Clock className="h-3.5 w-3.5" />
                ออเดอร์ล่าสุดของคุณ (กดเพื่อติดตามสถานะ)
              </p>
              <div className="flex flex-wrap gap-2">
                {recentOrderNumbers.map((orderNo) => (
                  <Link
                    key={orderNo}
                    href={`/track?order=${encodeURIComponent(orderNo)}`}
                    className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-orange-600 shadow-sm transition hover:bg-orange-50"
                  >
                    {orderNo} →
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Categories + Menu */}
        <div className="lg:col-span-8 space-y-5">
          {/* Search and Category Filter */}
          <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm space-y-3.5">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อเมนูอาหาร หรือวัตถุดิบ (เช่น กะเพรา, กุ้ง, ชาไทย)..."
                className="w-full rounded-xl border border-stone-200 bg-stone-50/70 py-2.5 pl-10 pr-4 text-sm text-stone-900 placeholder:text-stone-400 focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
                  selectedCategory === 'all'
                    ? 'bg-orange-600 text-white shadow-sm shadow-orange-600/20'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                🍽️ ทั้งหมด ({foods.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
                    selectedCategory === cat.id
                      ? 'bg-orange-600 text-white shadow-sm shadow-orange-600/20'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {cat.icon ? `${cat.icon} ` : ''}
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Menu Grid */}
          {loadingMenu ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[...Array(6)].map((_, idx) => (
                <div
                  key={idx}
                  className="animate-pulse rounded-2xl border border-stone-200 bg-white p-4"
                >
                  <div className="h-44 w-full rounded-xl bg-stone-200" />
                  <div className="mt-3 h-5 w-2/3 rounded bg-stone-200" />
                  <div className="mt-2 h-4 w-full rounded bg-stone-100" />
                  <div className="mt-4 flex justify-between">
                    <div className="h-6 w-16 rounded bg-stone-200" />
                    <div className="h-9 w-28 rounded-xl bg-stone-200" />
                  </div>
                </div>
              ))}
            </div>
          ) : menuError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
              <p className="text-sm font-medium text-rose-700">{menuError}</p>
              <button
                type="button"
                onClick={fetchMenu}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                ลองโหลดใหม่อีกครั้ง
              </button>
            </div>
          ) : filteredFoods.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center">
              <p className="text-3xl mb-2">🔍</p>
              <p className="text-base font-semibold text-stone-800">
                ไม่พบเมนูที่ค้นหา
              </p>
              <p className="mt-1 text-sm text-stone-500">
                ลองเปลี่ยนคำค้นหา หรือเลือกหมวดหมู่ &ldquo;ทั้งหมด&rdquo;
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filteredFoods.map((food) => {
                const qtyInCart = getCartQuantity(food.id);
                const category = categoryMap.get(food.category_id);

                return (
                  <div
                    key={food.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md"
                  >
                    <div className="relative h-48 w-full overflow-hidden bg-stone-100">
                      <FoodImage
                        src={food.image_url}
                        alt={food.name}
                        emoji={food.image_emoji}
                        className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                      />
                      {category && (
                        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-stone-700 shadow-sm backdrop-blur-sm">
                          {category.icon} {category.name}
                        </span>
                      )}
                      {qtyInCart > 0 && (
                        <span className="absolute right-3 top-3 rounded-full bg-orange-600 px-2.5 py-1 text-xs font-bold text-white shadow-md">
                          ในตะกร้า {qtyInCart}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <h3 className="text-base font-bold text-stone-900 line-clamp-1">
                          {food.name}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-stone-500 line-clamp-2">
                          {food.description}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 pt-2 border-t border-stone-100">
                        <div>
                          <span className="text-lg font-bold text-orange-600">
                            {formatBaht(food.price)}
                          </span>
                        </div>

                        {qtyInCart === 0 ? (
                          <button
                            type="button"
                            onClick={() => addToCart(food)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-50 px-3.5 py-2 text-xs font-bold text-orange-700 border border-orange-200 transition hover:bg-orange-600 hover:text-white hover:border-orange-600"
                          >
                            <Plus className="h-4 w-4" />
                            เพิ่มลงตะกร้า
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 p-1">
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(food.id, -1)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-stone-700 shadow-sm hover:bg-stone-100"
                              aria-label="ลดจำนวน"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-6 text-center text-xs font-bold text-orange-800">
                              {qtyInCart}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(food.id, 1)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-600 text-white shadow-sm hover:bg-orange-700"
                              aria-label="เพิ่มจำนวน"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Desktop Sticky Cart */}
        <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-20">
          <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
            {renderCartContent()}
          </div>
        </aside>
      </div>

      {/* Mobile Floating Cart Button */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 p-3 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => setMobileCartOpen(true)}
          className="flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-orange-600 to-red-500 px-5 py-3.5 text-white shadow-lg shadow-orange-600/25"
        >
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5" />
            <span className="text-sm font-bold">
              ดูตะกร้าสินค้า ({cartTotalQty} รายการ)
            </span>
          </div>
          <span className="text-base font-bold">{formatBaht(cartTotalPrice)}</span>
        </button>
      </div>

      {/* Mobile Cart Drawer */}
      {mobileCartOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs lg:hidden">
          <div className="relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileCartOpen(false)}
              className="absolute right-4 top-4 z-10 rounded-full bg-stone-100 p-2 text-stone-600 hover:bg-stone-200"
              aria-label="ปิดตะกร้า"
            >
              <X className="h-4 w-4" />
            </button>
            {renderCartContent()}
          </div>
        </div>
      )}

      {/* Order Confirmation + Live Tracker Modal */}
      {confirmedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={() => setConfirmedOrder(null)}
              className="absolute right-5 top-5 rounded-full bg-stone-100 p-2 text-stone-500 hover:bg-stone-200 hover:text-stone-800"
              aria-label="ปิดหน้าต่าง"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                ยืนยันคำสั่งซื้อเรียบร้อยแล้ว
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-stone-900 sm:text-3xl">
                หมายเลขออเดอร์ {confirmedOrder.order_number}
              </h2>
              <p className="mt-1 text-sm text-stone-600">
                คุณ <span className="font-semibold text-stone-900">{confirmedOrder.customer_name}</span>{' '}
                • สถานะปัจจุบัน:{' '}
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    STATUS_LABELS[confirmedOrder.status].bg
                  } ${STATUS_LABELS[confirmedOrder.status].color}`}
                >
                  {STATUS_LABELS[confirmedOrder.status].th}
                </span>
              </p>
            </div>

            {confirmedOrder.status === 'READY' && (
              <div className="mt-4 rounded-2xl border border-purple-200 bg-purple-50 p-4 text-center">
                <p className="text-sm font-bold text-purple-900">
                  🔔 อาหารของคุณทำเสร็จพร้อมรับแล้ว! กรุณามารับอาหารที่หน้าร้านได้เลย
                </p>
              </div>
            )}

            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-500">
                  ติดตามสถานะออเดอร์แบบเรียลไทม์ (อัปเดตอัตโนมัติ)
                </span>
                <button
                  type="button"
                  onClick={refreshConfirmedOrder}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline"
                >
                  <RefreshCw className="h-3 w-3" />
                  รีเฟรช
                </button>
              </div>
              <OrderStatusStepper status={confirmedOrder.status} />
            </div>

            <div className="mt-6 rounded-2xl border border-stone-200 bg-stone-50 p-4">
              <h3 className="mb-3 text-sm font-bold text-stone-800">รายการอาหารที่สั่ง</h3>
              <div className="space-y-2">
                {confirmedOrder.items?.map((item, i) => (
                  <div
                    key={item.id || i}
                    className="flex items-start justify-between text-sm"
                  >
                    <div>
                      <span className="font-medium text-stone-800">
                        {item.food_name}
                      </span>{' '}
                      <span className="text-stone-500">x{item.quantity}</span>
                      {item.special_notes && (
                        <p className="text-xs text-stone-500">
                          หมายเหตุ: {item.special_notes}
                        </p>
                      )}
                    </div>
                    <span className="font-semibold text-stone-900">
                      {formatBaht(item.line_total)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-stone-200 pt-3">
                <span className="text-sm font-bold text-stone-700">ยอดรวมสุทธิ</span>
                <span className="text-lg font-extrabold text-orange-600">
                  {formatBaht(confirmedOrder.total_price)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Link
                href={`/track?order=${encodeURIComponent(confirmedOrder.order_number)}`}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-sm font-bold text-white hover:bg-orange-700"
              >
                เปิดหน้าติดตามออเดอร์เต็มจอ
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setConfirmedOrder(null)}
                className="flex-1 rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50"
              >
                กลับไปสั่งอาหารเพิ่ม
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
