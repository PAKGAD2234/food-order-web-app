'use client';

import { CheckCircle2, Clock, Flame, BellRing, PackageCheck } from 'lucide-react';
import { STATUS_LABELS, type OrderStatus } from '@/lib/types';

interface OrderStatusStepperProps {
  status: OrderStatus;
  compact?: boolean;
}

const STEPS: {
  key: OrderStatus;
  label: string;
  thLabel: string;
  icon: typeof Clock;
}[] = [
  { key: 'PENDING', label: 'Pending', thLabel: 'ยืนยันคำสั่งซื้อแล้ว', icon: Clock },
  { key: 'PREPARING', label: 'Preparing', thLabel: 'ร้านค้ากำลังทำอาหาร', icon: Flame },
  { key: 'READY', label: 'Ready', thLabel: 'พร้อมให้ลูกค้ารับ', icon: BellRing },
  { key: 'COMPLETED', label: 'Completed', thLabel: 'ส่งมอบอาหารแล้ว', icon: PackageCheck },
];

export default function OrderStatusStepper({ status, compact = false }: OrderStatusStepperProps) {
  const currentIndex = STEPS.findIndex((s) => s.key === status);

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        {STEPS.map((step, idx) => {
          const done = idx < currentIndex;
          const active = idx === currentIndex;
          return (
            <div key={step.key} className="flex flex-1 items-center gap-1.5">
              <div
                className={`h-2 w-full rounded-full transition-colors ${
                  done
                    ? 'bg-emerald-500'
                    : active
                    ? 'bg-orange-500 animate-pulse'
                    : 'bg-stone-200'
                }`}
                title={`${step.label}: ${STATUS_LABELS[step.key].desc}`}
              />
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isCompleted = idx < currentIndex || (status === 'COMPLETED' && idx === 3);
          const isCurrent = idx === currentIndex && status !== 'COMPLETED';
          const isFuture = idx > currentIndex;

          return (
            <div
              key={step.key}
              className={`relative flex flex-col items-center rounded-2xl border p-3.5 text-center transition-all ${
                isCompleted
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                  : isCurrent
                  ? 'border-orange-300 bg-orange-50 text-orange-900 shadow-sm ring-2 ring-orange-500/20'
                  : 'border-stone-200 bg-stone-50/60 text-stone-400'
              }`}
            >
              <div
                className={`mb-2 flex h-10 w-10 items-center justify-center rounded-full ${
                  isCompleted
                    ? 'bg-emerald-500 text-white'
                    : isCurrent
                    ? 'bg-orange-500 text-white'
                    : 'bg-stone-200 text-stone-500'
                }`}
              >
                {isCompleted ? <CheckCircle2 className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
              </div>
              <span className="text-xs font-bold uppercase tracking-wider">
                {idx + 1}. {step.label}
              </span>
              <span
                className={`mt-0.5 text-xs ${
                  isFuture ? 'text-stone-400' : 'text-stone-600 font-medium'
                }`}
              >
                {step.thLabel}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
