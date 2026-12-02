import Navbar from '@/components/Navbar';
import VendorDashboard from '@/components/VendorDashboard';

export default function VendorPage() {
  return (
    <div className="min-h-screen flex flex-col bg-stone-50">
      <Navbar />
      <main className="flex-1">
        <VendorDashboard />
      </main>
    </div>
  );
}
