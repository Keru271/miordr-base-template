import type { CheckoutSummary, PaymentMethodsResponse } from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';
const STORE_ID = process.env.NEXT_PUBLIC_STORE_ID || '';
const STORE_SLUG = process.env.NEXT_PUBLIC_STORE_SLUG || '';

function getHeaders(): Record<string, string> {
  const h: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (STORE_ID) h['x-store-id'] = STORE_ID;
  if (STORE_SLUG) h['x-store-slug'] = STORE_SLUG;
  return h;
}

export interface CheckoutSummaryPayload {
  items: Array<{
    productId: string;
    variantId?: string;
    name: string;
    price: number;
    quantity: number;
    sku?: string;
    image?: string;
  }>;
  couponCode?: string;
  giftCardCode?: string;
  country?: string;
  state?: string;
  shippingMethod?: string;
  shippingFee?: number;
  paymentMethod?: string;
  isCod?: boolean;
}

export interface PlaceOrderPayload {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    street: string;
    city: string;
    state?: string;
    zip: string;
    country?: string;
  };
  items: Array<{
    productId: string;
    variantId?: string;
    name: string;
    price: number;
    quantity: number;
    sku?: string;
    image?: string;
  }>;
  couponCode?: string;
  giftCardCode?: string;
  paymentMethod: 'COD' | 'RAZORPAY' | 'PAYPAL' | 'CREDIT_CARD';
  shippingMethod?: string;
  shippingFee?: number;
}

export async function fetchCheckoutSummary(payload: CheckoutSummaryPayload): Promise<CheckoutSummary> {
  const res = await fetch(`${API_BASE}/api/checkout/summary`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
    cache: 'no-store',
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to calculate checkout summary (${res.status})`);
  }

  return res.json();
}

export async function fetchPaymentMethods(country: string = 'India', currency: string = 'INR'): Promise<PaymentMethodsResponse> {
  const query = new URLSearchParams({ country, currency }).toString();
  const res = await fetch(`${API_BASE}/api/checkout/payment-methods?${query}`, {
    method: 'GET',
    headers: getHeaders(),
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`Failed to load payment methods (${res.status})`);
  }

  return res.json();
}

export async function submitCheckoutPayment(payload: PlaceOrderPayload): Promise<{ orderNumber: string; success: boolean; [key: string]: any }> {
  const res = await fetch(`${API_BASE}/api/checkout/payment`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || `Payment processing failed (${res.status})`);
  }

  return res.json();
}

export interface UnifiedCheckoutConfig {
  store_id: string;
  store_slug: string;
  checkout_enabled: boolean;
  checkout_mode: 'HOSTED' | 'HEADLESS';
  checkout_base_url: string;
  allow_guest_checkout: boolean;
  allow_cod: boolean;
  allow_coupons: boolean;
}

export async function fetchUnifiedCheckoutConfig(): Promise<UnifiedCheckoutConfig> {
  const res = await fetch(`${API_BASE}/api/v1/storefront/checkout-config`, {
    headers: getHeaders(),
    cache: 'no-store',
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(json?.error?.message || 'Failed to load checkout config');
  }
  return json.data;
}

export async function createUnifiedCheckoutSession(payload: {
  cart_token?: string;
  return_url?: string;
  items?: Array<{
    productId: string;
    variantId?: string;
    name: string;
    price: number;
    quantity: number;
    sku?: string;
    image?: string;
  }>;
}): Promise<{
  checkout_token: string;
  checkout_url: string;
  mode: 'HOSTED' | 'HEADLESS';
  status: string;
  currency: string;
  expires_at: string;
}> {
  const res = await fetch(`${API_BASE}/api/v1/storefront/checkout-sessions`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
    cache: 'no-store',
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(json?.error?.message || 'Failed to create checkout session');
  }
  return json.data;
}
