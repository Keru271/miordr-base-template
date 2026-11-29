'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Trash2, ShoppingCart, Truck, Banknote, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { ThemeConfig, CheckoutSummary } from '@/lib/api/types';
import { useCart } from '@/context/CartContext';
import { formatPrice } from '@/lib/currency';
import { fetchCheckoutSummary } from '@/lib/api/checkout';

interface Props { theme: ThemeConfig; }

export default function CartView({ theme }: Props) {
  const { cart, remove, updateQty } = useCart();
  const currency = theme.currency || 'INR';

  const [summary, setSummary] = useState<CheckoutSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (cart.items.length === 0) {
      setSummary(null);
      return;
    }

    let isMounted = true;
    setIsLoading(true);

    const itemsPayload = cart.items.map((item) => ({
      productId: item.productId,
      variantId: item.variantId || undefined,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      sku: item.slug,
      image: item.image || undefined,
    }));

    fetchCheckoutSummary({ items: itemsPayload, country: 'India' })
      .then((res) => {
        if (isMounted) setSummary(res);
      })
      .catch((err) => {
        console.warn('Could not fetch cart summary:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [cart.items]);

  if (cart.items.length === 0) {
    return (
      <div className="sf-container py-24 text-center">
        <ShoppingCart size={48} className="mx-auto mb-4" style={{ color: 'var(--sf-border-strong)' }} />
        <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--sf-text)' }}>Your cart is empty</h2>
        <p className="mb-6" style={{ color: 'var(--sf-text-muted)' }}>Add products to get started.</p>
        <Link href="/products" className="sf-btn-primary">Browse Products</Link>
      </div>
    );
  }

  const cod = summary?.cod;
  const isCodEligible = cod?.eligible;

  return (
    <div className="sf-container py-10 px-4 max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold mb-8" style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}>Your Cart</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 flex flex-col gap-4">
          {cart.items.map(item => (
            <div key={item.id} className="flex gap-4 p-4 rounded-xl" style={{ backgroundColor: 'var(--sf-surface)', border: '1px solid var(--sf-border)' }}>
              <div className="relative w-20 h-20 rounded-lg overflow-hidden shrink-0" style={{ backgroundColor: 'var(--sf-surface-alt)' }}>
                {item.image && <Image src={item.image} alt={item.name} fill className="object-cover" />}
              </div>
              <div className="flex-1">
                <Link href={`/products/${item.slug}`} className="text-sm font-medium line-clamp-2" style={{ color: 'var(--sf-text)' }}>{item.name}</Link>
                <p className="text-sm font-bold mt-1" style={{ color: 'var(--sf-text)' }}>{formatPrice(item.price, currency)}</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center rounded-lg overflow-hidden" style={{ border: '1px solid var(--sf-border)' }}>
                  <button onClick={() => updateQty(item.id, item.quantity - 1)} className="px-2 py-1 text-sm" style={{ color: 'var(--sf-text)' }}>−</button>
                  <span className="px-3 py-1 text-sm" style={{ color: 'var(--sf-text)' }}>{item.quantity}</span>
                  <button onClick={() => updateQty(item.id, item.quantity + 1)} className="px-2 py-1 text-sm" style={{ color: 'var(--sf-text)' }}>+</button>
                </div>
                <button onClick={() => remove(item.id)} className="p-1.5 rounded hover:opacity-70" style={{ color: 'var(--sf-error)' }}><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
        <div className="p-6 rounded-2xl h-fit space-y-4" style={{ backgroundColor: 'var(--sf-surface)', border: '1px solid var(--sf-border)' }}>
          <h2 className="text-lg font-bold pb-2 border-b" style={{ color: 'var(--sf-text)', borderColor: 'var(--sf-border)' }}>Order Summary</h2>
          
          <div className="space-y-2 text-sm">
            <div className="flex justify-between" style={{ color: 'var(--sf-text-muted)' }}>
              <span>Subtotal</span>
              <span className="font-semibold" style={{ color: 'var(--sf-text)' }}>{formatPrice(summary?.subtotal ?? cart.subtotal, currency)}</span>
            </div>

            <div className="flex justify-between" style={{ color: 'var(--sf-text-muted)' }}>
              <span className="flex items-center gap-1.5">
                <Truck size={14} style={{ color: 'var(--sf-primary)' }} /> Delivery Fee
              </span>
              <span className="font-semibold" style={{ color: 'var(--sf-text)' }}>
                {summary?.shippingFee === 0 ? (
                  <span className="text-emerald-600 font-bold">FREE</span>
                ) : (
                  formatPrice(summary?.shippingFee ?? 49, currency)
                )}
              </span>
            </div>

            {summary && summary.taxAmount > 0 && (
              <div className="flex justify-between" style={{ color: 'var(--sf-text-muted)' }}>
                <span>Estimated GST ({summary.taxRate}%)</span>
                <span className="font-semibold" style={{ color: 'var(--sf-text)' }}>{formatPrice(summary.taxAmount, currency)}</span>
              </div>
            )}
          </div>

          {/* COD Info Callout */}
          {cod && cod.enabled && (
            <div
              className="p-3 rounded-xl text-xs space-y-1"
              style={{
                backgroundColor: isCodEligible ? 'rgba(16, 185, 129, 0.08)' : 'rgba(245, 158, 11, 0.08)',
                border: `1px solid ${isCodEligible ? 'rgba(16, 185, 129, 0.25)' : 'rgba(245, 158, 11, 0.25)'}`,
                color: isCodEligible ? '#065f46' : '#92400e',
              }}
            >
              <div className="flex items-center gap-1.5 font-bold">
                <Banknote size={14} />
                <span>Cash on Delivery (COD)</span>
                {isCodEligible ? (
                  <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-emerald-700">
                    <CheckCircle2 size={12} /> Eligible (+{formatPrice(cod.fee, currency)})
                  </span>
                ) : (
                  <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-amber-700">
                    <AlertCircle size={12} /> Min {formatPrice(cod.minLimit, currency)}
                  </span>
                )}
              </div>
              <p className="text-[11px] opacity-90">
                {isCodEligible
                  ? `Pay cash upon receipt at doorstep with ₹${cod.fee} handling fee.`
                  : cod.reason || `Available for orders between ${formatPrice(cod.minLimit, currency)} and ${formatPrice(cod.maxLimit, currency)}.`}
              </p>
            </div>
          )}

          <div className="pt-4 border-t" style={{ borderColor: 'var(--sf-border)' }}>
            <div className="flex justify-between font-bold text-base mb-4" style={{ color: 'var(--sf-text)' }}>
              <span>Estimated Total</span>
              <span style={{ color: 'var(--sf-primary)' }}>
                {isLoading ? '...' : formatPrice(summary?.grandTotal ?? cart.total, currency)}
              </span>
            </div>
            <Link href="/checkout" className="sf-btn-primary w-full text-center block py-3 rounded-xl font-bold">
              Proceed to Checkout
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
