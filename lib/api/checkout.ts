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
  if (typeof window !== 'undefined') {
    try {
      const token = localStorage.getItem('sf_access_token');
      if (token) h['Authorization'] = `Bearer ${token}`;
    } catch {}
  }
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
  checkout_url?: string;
  is_checkout_redirection?: boolean;
  allow_guest_checkout: boolean;
  allow_cod: boolean;
  allow_coupons: boolean;
}

const DEFAULT_CHECKOUT_CONFIG_SECRET = 'omnistore-checkout-config-key-2026';

function decodeBase64Bytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function decryptCheckoutConfigPayload(
  encrypted: string
): Promise<{ checkout_url: string; is_checkout_redirection: boolean } | null> {
  try {
    const parts = encrypted.split('.');
    if (parts.length !== 2 || typeof crypto === 'undefined' || !crypto.subtle) {
      return null;
    }
    const [ivB64, combinedB64] = parts;
    const iv = decodeBase64Bytes(ivB64);
    const combined = decodeBase64Bytes(combinedB64);

    const secret =
      process.env.NEXT_PUBLIC_CHECKOUT_CONFIG_SECRET || DEFAULT_CHECKOUT_CONFIG_SECRET;
    const keyHash = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(secret)
    );
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      keyHash,
      { name: 'AES-GCM' },
      false,
      ['decrypt']
    );

    const decryptedBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: new Uint8Array(iv) },
      cryptoKey,
      new Uint8Array(combined)
    );
    const parsed = JSON.parse(new TextDecoder().decode(decryptedBuf));
    return {
      checkout_url: String(parsed?.checkout_url || '').replace(/\/$/, ''),
      is_checkout_redirection: Boolean(parsed?.is_checkout_redirection),
    };
  } catch {
    return null;
  }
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
  const baseData: UnifiedCheckoutConfig = json.data || {};
  if (typeof json.encrypted === 'string' && json.encrypted) {
    const decrypted = await decryptCheckoutConfigPayload(json.encrypted);
    if (decrypted) {
      return {
        ...baseData,
        checkout_url: decrypted.checkout_url,
        checkout_base_url: decrypted.checkout_url,
        is_checkout_redirection: decrypted.is_checkout_redirection,
        checkout_mode: decrypted.is_checkout_redirection ? 'HOSTED' : 'HEADLESS',
        checkout_enabled: decrypted.is_checkout_redirection,
      };
    }
  }
  return baseData;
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
