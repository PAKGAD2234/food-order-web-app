import Navbar from '@/components/Navbar';
import CustomerApp from '@/components/CustomerApp';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-stone-50">
      <Navbar />
      <main className="flex-1">
        <CustomerApp />
      </main>
    </div>
  );
}
