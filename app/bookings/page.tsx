import ThemeHeader from '@/components/theme/Header';
import ThemeFooter from '@/components/theme/Footer';
import BookingsView from '@/components/bookings/BookingsView';
import { getProducts } from '@/lib/api/products';

export const dynamic = 'force-dynamic';

export default async function BookingsPage() {
  const productsRes = await getProducts({ limit: 12 }).catch(() => ({ data: [] as any[] }));
  const services = Array.isArray(productsRes) ? productsRes : productsRes?.data || [];

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--sf-bg)' }}>
      <ThemeHeader />
      <main className="flex-1">
        <BookingsView services={services} />
      </main>
      <ThemeFooter />
    </div>
  );
}
