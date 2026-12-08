export interface StorefrontBooking {
  id: string;
  productId: string;
  customerName: string;
  customerEmail: string;
  scheduledAt: string;
  durationMin: number;
  status: string;
}

export interface CreateBookingPayload {
  productId: string;
  customerName: string;
  customerEmail: string;
  scheduledAt: string;
  durationMin?: number;
}

function getApiBase(): string {
  return (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001').replace(/\/+$/, '');
}

function getClientHeaders(): Record<string, string> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (process.env.NEXT_PUBLIC_STORE_ID) h['x-store-id'] = process.env.NEXT_PUBLIC_STORE_ID;
  if (process.env.NEXT_PUBLIC_STORE_SLUG) h['x-store-slug'] = process.env.NEXT_PUBLIC_STORE_SLUG;
  return h;
}

export async function createStorefrontBooking(payload: CreateBookingPayload): Promise<StorefrontBooking> {
  const res = await fetch(`${getApiBase()}/api/bookings`, {
    method: 'POST',
    headers: getClientHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to schedule service booking');
  }
  return data.booking;
}
