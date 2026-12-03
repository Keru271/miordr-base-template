'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Package, ChevronRight, ShoppingBag, LogIn } from 'lucide-react';
import { formatPrice } from '@/lib/currency';
import { healProductImageUrl, DEFAULT_PRODUCT_FALLBACK } from '@/components/ui/SafeImage';
import {
  getCustomerOrders,
  type CustomerOrder,
  type CustomerOrderItem,
} from '@/lib/api/customer';

function parseOrderItems(order: CustomerOrder): CustomerOrderItem[] {
  if (Array.isArray(order.items)) return order.items;
  if (order.itemsJson) {
    try {
      const parsed = JSON.parse(order.itemsJson);
      if (Array.isArray(parsed)) return parsed;
    } catch {}
  }
  return [];
}

export default function OrderListView() {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);
  const [filter, setFilter] = useState<'all' | 'active' | 'delivered'>('all');

  useEffect(() => {
    getCustomerOrders().then((data) => {
      if (!data) {
        setUnauthorized(true);
      } else {
        setOrders(data);
      }
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="py-8 text-sm" style={{ color: 'var(--sf-text-muted)' }}>
        Loading orders...
      </div>
    );
  }

  if (unauthorized) {
    return (
      <div className="p-8 rounded-2xl border space-y-4" style={{ backgroundColor: 'var(--sf-surface)', borderColor: 'var(--sf-border)' }}>
        <h2 className="text-lg font-bold" style={{ color: 'var(--sf-text)' }}>Sign in to view your orders</h2>
        <p className="text-sm" style={{ color: 'var(--sf-text-muted)' }}>
          Sign in with the email used at checkout to view your order history.
        </p>
        <Link href="/auth/login" className="sf-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold">
          <LogIn size={16} /> Sign In
        </Link>
      </div>
    );
  }

  const filtered = orders.filter((o) => {
    const status = (o.status || '').toUpperCase();
    if (filter === 'all') return true;
    if (filter === 'delivered') return status === 'DELIVERED';
    return status !== 'DELIVERED' && status !== 'CANCELLED';
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl sm:text-3xl font-bold tracking-tight"
            style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}
          >
            My Orders
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--sf-text-muted)' }}>
            Track deliveries, view itemized receipts, and order history.
          </p>
        </div>

        <div
          className="flex gap-1.5 p-1 rounded-xl border bg-slate-900/10 shrink-0"
          style={{ borderColor: 'var(--sf-border)' }}
        >
          {(['all', 'active', 'delivered'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all"
              style={{
                backgroundColor: filter === tab ? 'var(--sf-primary)' : 'transparent',
                color: filter === tab ? 'var(--sf-text-inverse)' : 'var(--sf-text-muted)',
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          className="p-10 text-center rounded-2xl border space-y-4"
          style={{ backgroundColor: 'var(--sf-surface)', borderColor: 'var(--sf-border)' }}
        >
          <Package size={32} className="mx-auto" style={{ color: 'var(--sf-text-muted)' }} />
          <div>
            <h3 className="font-bold text-base" style={{ color: 'var(--sf-text)' }}>
              No orders found
            </h3>
            <p className="text-xs mt-1" style={{ color: 'var(--sf-text-muted)' }}>
              {orders.length === 0 ? 'You have not placed any orders yet.' : 'No orders match this filter.'}
            </p>
          </div>
          <Link href="/products" className="sf-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold">
            <ShoppingBag size={14} /> Browse Products
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const isDelivered = (order.status || '').toUpperCase() === 'DELIVERED';
            const items = parseOrderItems(order);
            const total = Number(order.totalAmount ?? order.total ?? 0);
            const displayDate = order.createdAt
              ? new Date(order.createdAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : '';

            return (
              <div
                key={order.id}
                className="p-5 sm:p-6 rounded-2xl border space-y-4 transition-shadow hover:shadow-md"
                style={{
                  backgroundColor: 'var(--sf-surface)',
                  borderColor: 'var(--sf-border)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: 'var(--sf-border)' }}>
                  <div className="flex items-center gap-3">
                    <Package size={18} style={{ color: 'var(--sf-primary)' }} />
                    <div>
                      <span className="font-bold text-sm" style={{ color: 'var(--sf-text)' }}>
                        Order #{order.orderNumber || order.id.slice(0, 8).toUpperCase()}
                      </span>
                      {displayDate && (
                        <span className="text-xs block" style={{ color: 'var(--sf-text-muted)' }}>
                          Placed on {displayDate}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className="text-xs font-bold px-2.5 py-1 rounded-full"
                      style={{
                        backgroundColor: isDelivered
                          ? 'color-mix(in srgb, var(--sf-success) 15%, transparent)'
                          : 'color-mix(in srgb, var(--sf-accent) 15%, transparent)',
                        color: isDelivered ? 'var(--sf-success)' : 'var(--sf-accent)',
                      }}
                    >
                      {order.status}
                    </span>
                    <span className="font-bold text-sm" style={{ color: 'var(--sf-text)' }}>
                      {formatPrice(total, order.currency || 'USD')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 overflow-x-auto">
                    {items.slice(0, 4).map((item, i) => (
                      <img
                        key={i}
                        src={healProductImageUrl(item.image || undefined)}
                        alt={item.name}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = DEFAULT_PRODUCT_FALLBACK;
                        }}
                        className="w-12 h-12 rounded-lg object-cover border shrink-0"
                        style={{ borderColor: 'var(--sf-border)' }}
                      />
                    ))}
                    <div>
                      <p className="text-sm font-medium" style={{ color: 'var(--sf-text)' }}>
                        {items[0]?.name || 'Order'}
                        {items.length > 1 ? ` + ${items.length - 1} more` : ''}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--sf-text-muted)' }}>
                        {items.reduce((sum, it) => sum + (it.quantity || 1), 0)} item(s)
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/account/orders/${order.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold hover:underline shrink-0"
                    style={{ color: 'var(--sf-primary)' }}
                  >
                    Details <ChevronRight size={14} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
