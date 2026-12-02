export type OrderStatus = 'PENDING' | 'PREPARING' | 'READY' | 'COMPLETED';

export interface Category {
  id: string;
  name: string;
  icon?: string;
  sort_order: number;
}

export interface FoodItem {
  id: string;
  category_id: string;
  name: string;
  description: string;
  price: number;
  image_url: string;
  image_emoji: string;
  is_available: number;
  sort_order: number;
}

export interface CartItem {
  food: FoodItem;
  quantity: number;
  special_notes?: string;
}

export interface OrderItem {
  id?: number;
  order_id?: number;
  food_id: string;
  food_name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  special_notes?: string;
}

export interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone?: string;
  note?: string;
  status: OrderStatus;
  total_price: number;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface OrderStats {
  total: number;
  pending: number;
  preparing: number;
  ready: number;
  completed: number;
}

export const STATUS_FLOW: Record<OrderStatus, OrderStatus | null> = {
  PENDING: 'PREPARING',
  PREPARING: 'READY',
  READY: 'COMPLETED',
  COMPLETED: null,
};

export const STATUS_LABELS: Record<
  OrderStatus,
  { th: string; shortTh: string; desc: string; color: string; bg: string; border: string; dot: string }
> = {
  PENDING: {
    th: 'รอรับออเดอร์ (Pending)',
    shortTh: 'Pending',
    desc: 'ลูกค้ายืนยันคำสั่งซื้อแล้ว',
    color: 'text-amber-700',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
  },
  PREPARING: {
    th: 'กำลังทำอาหาร (Preparing)',
    shortTh: 'Preparing',
    desc: 'ร้านค้ากำลังทำอาหาร',
    color: 'text-blue-700',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    dot: 'bg-blue-500',
  },
  READY: {
    th: 'พร้อมรับอาหาร (Ready)',
    shortTh: 'Ready',
    desc: 'อาหารพร้อมให้ลูกค้ารับแล้ว',
    color: 'text-purple-700',
    bg: 'bg-purple-50',
    border: 'border-purple-200',
    dot: 'bg-purple-500',
  },
  COMPLETED: {
    th: 'เสร็จสิ้น (Completed)',
    shortTh: 'Completed',
    desc: 'ส่งมอบอาหารเรียบร้อยแล้ว',
    color: 'text-emerald-700',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
  },
};
