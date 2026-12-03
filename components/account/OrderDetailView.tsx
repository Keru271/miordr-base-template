'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Package, Truck } from 'lucide-react';
import { formatPrice } from '@/lib/currency';
import { healProductImageUrl, DEFAULT_PRODUCT_FALLBACK } from '@/components/ui/SafeImage';
import {
  getCustomerOrder,
  type CustomerOrder,
  type CustomerOrderItem,
} from '@/lib/api/customer';

interface Props {
  orderId: string;
}

export default function OrderDetailView({ orderId }: Props) {
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCustomerOrder(orderId).then((data) => {
      setOrder(data);
      setLoading(false);
    });
  }, [orderId]);

  if (loading) {
    return (
      <div className="py-6 text-sm" style={{ color: 'var(--sf-text-muted)' }}>
        Loading order details...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="py-6 space-y-4">
        <Link href="/account/orders" className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline" style={{ color: 'var(--sf-primary)' }}>
          <ArrowLeft size={14} /> Back to My Orders
        </Link>
        <div className="p-6 rounded-2xl border" style={{ backgroundColor: 'var(--sf-surface)', borderColor: 'var(--sf-border)' }}>
          <h1 className="text-lg font-bold" style={{ color: 'var(--sf-text)' }}>Order not found</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--sf-text-muted)' }}>
            Sign in with the customer account associated with order #{orderId}.
          </p>
        </div>
      </div>
    );
  }

  let items: CustomerOrderItem[] = Array.isArray(order.items) ? order.items : [];
  if (items.length === 0 && order.itemsJson) {
    try {
      const parsed = JSON.parse(order.itemsJson);
      if (Array.isArray(parsed)) items = parsed;
    } catch {}
  }

  const total = Number(order.totalAmount ?? order.total ?? 0);

  return (
    <div className="py-4 space-y-6">
      <Link href="/account/orders" className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline" style={{ color: 'var(--sf-primary)' }}>
        <ArrowLeft size={14} /> Back to My Orders
      </Link>

      <div className="p-6 rounded-2xl border space-y-6" style={{ backgroundColor: 'var(--sf-surface)', borderColor: 'var(--sf-border)' }}>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--sf-border)' }}>
          <div className="flex items-center gap-3">
            <Package size={20} style={{ color: 'var(--sf-primary)' }} />
            <div>
              <span className="text-xs block" style={{ color: 'var(--sf-text-muted)' }}>Order Reference</span>
              <h1 className="text-lg font-bold" style={{ color: 'var(--sf-text)' }}>
                #{order.orderNumber || order.id}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ backgroundColor: 'color-mix(in srgb, var(--sf-primary) 15%, transparent)', color: 'var(--sf-primary)' }}>
              {order.status}
            </span>
            <span className="font-bold text-base" style={{ color: 'var(--sf-text)' }}>
              {formatPrice(total, order.currency || 'USD')}
            </span>
          </div>
        </div>

        {order.trackingNumber && (
          <div className="p-4 rounded-xl border flex items-center gap-3 text-sm" style={{ borderColor: 'var(--sf-border)', backgroundColor: 'var(--sf-bg)' }}>
            <Truck size={18} style={{ color: 'var(--sf-primary)' }} />
            <span>
              {order.courierName ? `${order.courierName} · ` : ''}Tracking: <strong>{order.trackingNumber}</strong>
            </span>
          </div>
        )}

        <div className="divide-y" style={{ borderColor: 'var(--sf-border)' }}>
          {items.map((item, idx) => (
            <div key={idx} className="py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src={healProductImageUrl(item.image || undefined)}
                  alt={item.name}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = DEFAULT_PRODUCT_FALLBACK;
                  }}
                  className="w-12 h-12 rounded-lg object-cover border"
                  style={{ borderColor: 'var(--sf-border)' }}
                />
                <div>
                  <p className="text-sm font-semibold" style={{ color: 'var(--sf-text)' }}>{item.name}</p>
                  <p className="text-xs" style={{ color: 'var(--sf-text-muted)' }}>
                    Qty {item.quantity || 1} × {formatPrice(Number(item.price || 0), order.currency || 'USD')}
                  </p>
                </div>
              </div>
              <span className="font-semibold text-sm" style={{ color: 'var(--sf-text)' }}>
                {formatPrice(Number(item.price || 0) * (item.quantity || 1), order.currency || 'USD')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
