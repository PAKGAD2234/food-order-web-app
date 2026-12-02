'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UtensilsCrossed, SearchCheck, ChefHat } from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();

  const navLinks = [
    {
      href: '/',
      label: 'สั่งอาหาร (Customer)',
      shortLabel: 'สั่งอาหาร',
      icon: UtensilsCrossed,
      active: pathname === '/',
    },
    {
      href: '/track',
      label: 'ติดตามออเดอร์',
      shortLabel: 'ติดตามคิว',
      icon: SearchCheck,
      active: pathname.startsWith('/track'),
    },
    {
      href: '/vendor',
      label: 'หน้าร้านค้า (Vendor)',
      shortLabel: 'ร้านค้า',
      icon: ChefHat,
      active: pathname.startsWith('/vendor'),
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-red-500 text-white shadow-sm shadow-orange-500/20 transition-transform group-hover:scale-105">
            <UtensilsCrossed className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-stone-900 sm:text-lg">
                ครัวตามสั่งออนไลน์
              </span>
              <span className="hidden rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-medium text-orange-700 border border-orange-200 sm:inline-block">
                รหัส 029
              </span>
            </div>
            <p className="hidden text-xs text-stone-500 sm:block">
              สั่งอาหารง่าย ไม่ต้องยืนรอคิวหน้าร้าน
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2">
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-all sm:px-3.5 sm:text-sm ${
                  item.active
                    ? 'bg-orange-600 text-white shadow-sm shadow-orange-600/25'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline">{item.label}</span>
                <span className="md:hidden">{item.shortLabel}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
