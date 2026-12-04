const TOKEN_KEY = 'sf_access_token';

function getApiBase(): string {
  return (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001').replace(/\/+$/, '');
}

export function getCustomerToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setCustomerToken(token: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {}
}

export function clearCustomerToken(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

function buildCustomerHeaders(extra?: Record<string, string>): Record<string, string> {
  const h: Record<string, string> = {
    'Content-Type': 'application/json',
    ...extra,
  };
  if (process.env.NEXT_PUBLIC_STORE_ID) h['x-store-id'] = process.env.NEXT_PUBLIC_STORE_ID;
  if (process.env.NEXT_PUBLIC_STORE_SLUG) h['x-store-slug'] = process.env.NEXT_PUBLIC_STORE_SLUG;
  const token = getCustomerToken();
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}

async function customerRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${getApiBase()}${path}`, {
    ...init,
    credentials: 'include',
    headers: buildCustomerHeaders(init?.headers as Record<string, string> | undefined),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.message || `Request failed (${res.status})`) as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export interface CustomerAddress {
  id: string;
  label: string;
  name?: string;
  phone?: string;
  street: string;
  city: string;
  state?: string;
  zip: string;
  country: string;
  isDefault?: boolean;
}

export interface CustomerOrderItem {
  productId?: string;
  name: string;
  price: number;
  quantity: number;
  image?: string | null;
  sku?: string | null;
}

export interface CustomerOrder {
  id: string;
  orderNumber?: string;
  status: string;
  paymentStatus?: string;
  totalAmount?: number;
  total?: number;
  currency?: string;
  itemsJson?: string | null;
  items?: CustomerOrderItem[];
  shippingAddressJson?: string | null;
  trackingNumber?: string | null;
  courierName?: string | null;
  createdAt: string;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  group?: string;
  address?: CustomerAddress | null;
  addresses?: CustomerAddress[];
  acceptsMarketing?: boolean;
  totalOrders: number;
  totalSpent: number;
  wishlistCount: number;
  recentOrders?: CustomerOrder[];
}

export interface AuthResponse {
  message: string;
  accessToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    storeId?: string | null;
    role: string;
  };
}

export async function loginCustomer(email: string, password: string): Promise<AuthResponse> {
  const data = await customerRequest<AuthResponse>('/api/account/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (data.accessToken) setCustomerToken(data.accessToken);
  return data;
}

export async function registerCustomer(payload: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<AuthResponse> {
  const data = await customerRequest<AuthResponse>('/api/account/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (data.accessToken) setCustomerToken(data.accessToken);
  return data;
}

export async function logoutCustomer(): Promise<void> {
  try {
    await customerRequest('/api/account/logout', { method: 'POST' });
  } catch {
    // ignore network error during logout
  } finally {
    clearCustomerToken();
  }
}

export async function forgotPasswordCustomer(email: string): Promise<{ message: string }> {
  return customerRequest<{ message: string }>('/api/account/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function verifyOtpCustomer(email: string, otp: string): Promise<{ message: string }> {
  return customerRequest<{ message: string }>('/api/account/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ email, otp }),
  });
}

export async function resetPasswordCustomer(
  email: string,
  otp: string,
  newPassword: string,
): Promise<{ message: string }> {
  return customerRequest<{ message: string }>('/api/account/reset-password', {
    method: 'POST',
    body: JSON.stringify({ email, otp, newPassword }),
  });
}

export async function getCustomerProfile(): Promise<CustomerProfile | null> {
  try {
    return await customerRequest<CustomerProfile>('/api/account/me');
  } catch {
    return null;
  }
}

export async function updateCustomerProfile(payload: {
  name?: string;
  phone?: string;
  acceptsMarketing?: boolean;
  currentPassword?: string;
  newPassword?: string;
}): Promise<{ message: string; customer: CustomerProfile }> {
  return customerRequest<{ message: string; customer: CustomerProfile }>('/api/account/me', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function getCustomerAddresses(): Promise<{
  addresses: CustomerAddress[];
  defaultAddress: CustomerAddress | null;
} | null> {
  try {
    return await customerRequest<{ addresses: CustomerAddress[]; defaultAddress: CustomerAddress | null }>(
      '/api/account/addresses',
    );
  } catch {
    return null;
  }
}

export async function addCustomerAddress(
  address: Omit<CustomerAddress, 'id'>,
): Promise<{ addresses: CustomerAddress[] }> {
  return customerRequest<{ addresses: CustomerAddress[] }>('/api/account/addresses', {
    method: 'POST',
    body: JSON.stringify(address),
  });
}

export async function deleteCustomerAddress(id: string): Promise<{ addresses: CustomerAddress[] }> {
  return customerRequest<{ addresses: CustomerAddress[] }>(`/api/account/addresses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function setDefaultCustomerAddress(id: string): Promise<{ addresses: CustomerAddress[] }> {
  return customerRequest<{ addresses: CustomerAddress[] }>(
    `/api/account/addresses/${encodeURIComponent(id)}/default`,
    { method: 'PUT' },
  );
}

export async function getCustomerOrders(): Promise<CustomerOrder[] | null> {
  try {
    return await customerRequest<CustomerOrder[]>('/api/account/orders');
  } catch {
    return null;
  }
}

export async function getCustomerOrder(id: string): Promise<CustomerOrder | null> {
  try {
    return await customerRequest<CustomerOrder>(`/api/account/orders/${encodeURIComponent(id)}`);
  } catch {
    return null;
  }
}

export interface GiftCardLookupResult {
  valid: boolean;
  maskedCode?: string;
  balance?: number;
  initialValue?: number;
  currency?: string;
  expiresAt?: string | null;
  message?: string;
}

export async function checkGiftCardBalance(code: string): Promise<GiftCardLookupResult> {
  return customerRequest<GiftCardLookupResult>('/api/gift-cards/check-balance', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}
