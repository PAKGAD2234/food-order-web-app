import { Suspense } from 'react';
import Navbar from '@/components/Navbar';
import TrackOrderClient from '@/components/TrackOrderClient';

export default function TrackPage() {
  return (
    <div className="min-h-screen flex flex-col bg-stone-50">
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-stone-500">
              กำลังโหลดหน้าติดตามออเดอร์...
            </div>
          }
        >
          <TrackOrderClient />
        </Suspense>
      </main>
    </div>
  );
}
