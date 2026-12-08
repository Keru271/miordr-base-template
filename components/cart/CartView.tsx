'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import SafeImage from '@/components/ui/SafeImage';
import {
  Trash2,
  ShoppingCart,
  Truck,
  Banknote,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Flame,
  Plus,
  ArrowRight,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import type { ThemeConfig, CheckoutSummary } from '@/lib/api/types';
import { useCart } from '@/context/CartContext';
import { formatPrice } from '@/lib/currency';
import { fetchCheckoutSummary } from '@/lib/api/checkout';

interface Props {
  theme: ThemeConfig;
}

export default function CartView({ theme }: Props) {
  const { cart, remove, updateQty, add, closeCart } = useCart();
  const currency = theme.currency || 'INR';

  const [summary, setSummary] = useState<CheckoutSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCouponInput, setAppliedCouponInput] = useState('');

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

    fetchCheckoutSummary({
      items: itemsPayload,
      couponCode: appliedCouponInput || undefined,
      country: 'India',
    })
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
  }, [cart.items, appliedCouponInput]);

  if (cart.items.length === 0) {
    return (
      <div className="sf-container py-24 text-center">
        <ShoppingCart size={48} className="mx-auto mb-4" style={{ color: 'var(--sf-border-strong)' }} />
        <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--sf-text)' }}>
          Your cart is empty
        </h2>
        <p className="mb-6" style={{ color: 'var(--sf-text-muted)' }}>
          Add products to get started.
        </p>
        <Link href="/products" className="sf-btn-primary">
          Browse Products
        </Link>
      </div>
    );
  }

  const cod = summary?.cod;
  const isCodEligible = cod?.eligible;
  const subtotal = summary?.subtotal ?? cart.subtotal;
  const activeDiscountName = appliedCouponInput || summary?.appliedCoupon;
  const discountAmount = summary?.discountSavings ?? 0;
  const hasActiveDiscount = Boolean(activeDiscountName && discountAmount > 0);
  const isAutoDiscount = Boolean(!appliedCouponInput && summary?.appliedCoupon);

  return (
    <div className="sf-container py-10 px-4 max-w-7xl mx-auto">
      {/* Title & Free Shipping Intelligence Header Bar */}
      <div className="mb-8">
        <h1
          className="text-2xl md:text-3xl font-bold mb-4"
          style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}
        >
          Your Shopping Cart
        </h1>

        {/* Free Shipping Intelligence Meter */}
        {summary?.freeShipping && (
          <div>
            {summary.freeShipping.unlocked ? (
              <div
                className="p-3.5 rounded-2xl flex items-center justify-between text-xs font-semibold animate-in fade-in"
                style={{
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  color: '#065f46',
                }}
              >
                <div className="flex items-center gap-2.5">
                  <span className="p-1.5 rounded-xl bg-emerald-600 text-white shadow-sm">
                    <Truck size={15} />
                  </span>
                  <div>
                    <span className="font-bold text-emerald-800">🎉 FREE Delivery Unlocked!</span>
                    <span className="hidden sm:inline text-emerald-700 ml-1.5">
                      Your order qualifies for complimentary standard shipping.
                    </span>
                  </div>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-200/80 text-emerald-900">
                  SAVED {formatPrice(49, currency)}
                </span>
              </div>
            ) : (
              <div
                className="p-3.5 rounded-2xl text-xs space-y-2 animate-in fade-in"
                style={{
                  backgroundColor: 'rgba(245, 158, 11, 0.08)',
                  border: '1px solid rgba(245, 158, 11, 0.28)',
                  color: '#92400e',
                }}
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="flex items-center gap-1.5">
                    <Truck size={15} className="text-amber-600" />
                    <span>{summary.freeShipping.message}</span>
                  </span>
                  <span className="text-[11px] text-amber-800">
                    {formatPrice(subtotal, currency)} / {formatPrice(summary.freeShipping.threshold, currency)} ({summary.freeShipping.progressPercent}%)
                  </span>
                </div>
                <div className="w-full bg-amber-200/60 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-amber-500 to-emerald-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(5, summary.freeShipping.progressPercent))}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT COLUMN: Cart Items & Super Intelligence Widgets */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Cart Items List */}
          <div className="flex flex-col gap-3">
            {cart.items.map((item) => (
              <div
                key={item.id}
                className="flex gap-4 p-4 rounded-2xl items-center"
                style={{ backgroundColor: 'var(--sf-surface)', border: '1px solid var(--sf-border)' }}
              >
                <div
                  className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0"
                  style={{ backgroundColor: 'var(--sf-surface-alt)' }}
                >
                  {item.image ? (
                    <SafeImage src={item.image} alt={item.name} fill className="object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">📦</div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/products/${item.slug}`}
                    className="text-sm font-bold line-clamp-1 hover:underline"
                    style={{ color: 'var(--sf-text)' }}
                  >
                    {item.name}
                  </Link>
                  <p className="text-sm font-semibold mt-1" style={{ color: 'var(--sf-text)' }}>
                    {formatPrice(item.price, currency)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div
                    className="flex items-center rounded-xl overflow-hidden"
                    style={{ border: '1px solid var(--sf-border)', backgroundColor: 'var(--sf-surface-alt)' }}
                  >
                    <button
                      onClick={() => updateQty(item.id, item.quantity - 1)}
                      className="px-2.5 py-1 text-sm font-bold hover:opacity-70"
                      style={{ color: 'var(--sf-text)' }}
                    >
                      −
                    </button>
                    <span className="px-3 py-1 text-sm font-semibold" style={{ color: 'var(--sf-text)' }}>
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQty(item.id, item.quantity + 1)}
                      className="px-2.5 py-1 text-sm font-bold hover:opacity-70"
                      style={{ color: 'var(--sf-text)' }}
                    >
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => remove(item.id)}
                    className="p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-500 transition"
                    title="Remove item"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Super Intelligence: Deals on Sale Widget */}
          {summary?.dealProducts && summary.dealProducts.length > 0 && (
            <div
              className="p-5 rounded-3xl space-y-3.5"
              style={{
                backgroundColor: 'rgba(244, 63, 94, 0.04)',
                border: '1px solid rgba(244, 63, 94, 0.2)',
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-rose-500 flex items-center justify-center text-white">
                    <Flame size={16} className="fill-white" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-rose-950 dark:text-rose-200">
                      Exclusive Discount Deals on Sale
                    </h3>
                    <p className="text-[11px] text-rose-800/80 dark:text-rose-300">
                      Shoppers also take advantage of these active markdowns & automatic discounts:
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-600">
                  ⚡ Active Offers
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {summary.dealProducts.map((deal) => (
                  <div
                    key={deal.id}
                    className="flex items-center justify-between p-3 rounded-2xl border bg-white/80 dark:bg-slate-900/60 gap-3"
                    style={{ borderColor: 'var(--sf-border)' }}
                  >
                    <div
                      className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0"
                      style={{ backgroundColor: 'var(--sf-surface-alt)' }}
                    >
                      {deal.image ? (
                        <SafeImage src={deal.image} alt={deal.name} fill className="object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-sm">🛍️</div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold truncate" style={{ color: 'var(--sf-text)' }}>
                        {deal.name}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-xs font-bold text-rose-600">
                          {formatPrice(deal.price, currency)}
                        </span>
                        {deal.compareAtPrice && deal.compareAtPrice > deal.price && (
                          <span className="text-[10px] line-through text-slate-400">
                            {formatPrice(deal.compareAtPrice, currency)}
                          </span>
                        )}
                      </div>
                      <span className="inline-block mt-0.5 text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-rose-100 text-rose-700">
                        {deal.discountBadge}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        add({
                          productId: deal.id,
                          name: deal.name,
                          price: deal.price,
                          quantity: 1,
                          image: deal.image,
                          slug: deal.slug,
                        });
                        closeCart();
                      }}
                      className="shrink-0 px-3 py-1.5 text-xs font-bold rounded-xl transition flex items-center gap-1 shadow-sm hover:opacity-90 cursor-pointer"
                      style={{ backgroundColor: 'var(--sf-primary)', color: '#fff' }}
                    >
                      <Plus size={13} /> Add
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Super Intelligence: Relevant Products Widget ("Frequently Bought Together") */}
          {summary?.relevantProducts && summary.relevantProducts.length > 0 && (
            <div
              className="p-5 rounded-3xl space-y-3.5"
              style={{
                backgroundColor: 'var(--sf-surface)',
                border: '1px solid var(--sf-border)',
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-white"
                    style={{ backgroundColor: 'var(--sf-primary)' }}
                  >
                    <Sparkles size={16} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold" style={{ color: 'var(--sf-text)' }}>
                      Frequently Bought Together
                    </h3>
                    <p className="text-[11px]" style={{ color: 'var(--sf-text-muted)' }}>
                      Products carefully matched with items in your cart
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full">
                  ✨ Smart Match
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {summary.relevantProducts.map((rel) => (
                  <div
                    key={rel.id}
                    className="flex items-center justify-between p-3 rounded-2xl border gap-3"
                    style={{
                      backgroundColor: 'var(--sf-surface-alt)',
                      borderColor: 'var(--sf-border)',
                    }}
                  >
                    <div
                      className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0"
                      style={{ backgroundColor: 'var(--sf-surface)' }}
                    >
                      {rel.image ? (
                        <SafeImage src={rel.image} alt={rel.name} fill className="object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs">📦</div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate" style={{ color: 'var(--sf-text)' }}>
                        {rel.name}
                      </p>
                      <p className="text-xs font-bold mt-0.5" style={{ color: 'var(--sf-text)' }}>
                        {formatPrice(rel.price, currency)}
                      </p>
                      <span className="text-[10px] text-slate-500 truncate block">
                        {rel.reason}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        add({
                          productId: rel.id,
                          name: rel.name,
                          price: rel.price,
                          quantity: 1,
                          image: rel.image,
                          slug: rel.slug,
                        });
                        closeCart();
                      }}
                      className="shrink-0 p-2 text-xs font-bold rounded-xl transition hover:opacity-80 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--sf-surface)',
                        border: '1px solid var(--sf-border)',
                        color: 'var(--sf-text)',
                      }}
                      title="Add to cart"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Order Summary Card */}
        <div
          className="p-6 rounded-3xl h-fit space-y-5 sticky top-24"
          style={{
            backgroundColor: 'var(--sf-surface)',
            border: '1px solid var(--sf-border)',
            boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
          }}
        >
          <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--sf-border)' }}>
            <h2 className="text-lg font-bold" style={{ color: 'var(--sf-text)' }}>
              Order Summary
            </h2>
            <span
              className="text-xs font-semibold px-2.5 py-1 rounded-full"
              style={{ backgroundColor: 'var(--sf-surface-alt)', color: 'var(--sf-text-muted)' }}
            >
              {cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'}
            </span>
          </div>

          {/* Applied Discount & Promo Code Form */}
          <div className="space-y-2.5">
            {hasActiveDiscount && (
              <div
                className="p-3.5 rounded-2xl flex items-center justify-between text-xs font-semibold animate-in fade-in"
                style={{
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                  color: '#065f46',
                }}
              >
                <div className="flex items-center gap-2.5">
                  <span className="p-1.5 rounded-xl bg-emerald-600 text-white shadow-sm shrink-0">
                    <Tag size={13} />
                  </span>
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-extrabold text-emerald-900 text-xs">
                        🏷️ {activeDiscountName}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold bg-emerald-200/80 text-emerald-900">
                        {isAutoDiscount ? 'AUTOMATIC' : 'COUPON'}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-emerald-700 mt-0.5">
                      Saved {formatPrice(discountAmount, currency)}
                    </p>
                  </div>
                </div>
                {appliedCouponInput ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCouponCode('');
                      setAppliedCouponInput('');
                    }}
                    className="text-xs font-bold text-rose-600 hover:text-rose-700 underline cursor-pointer ml-2"
                  >
                    Remove
                  </button>
                ) : (
                  <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-100/90 px-2 py-0.5 rounded-md">
                    ACTIVE
                  </span>
                )}
              </div>
            )}

            {!appliedCouponInput && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="ADD PROMO CODE"
                  className="flex-1 px-3.5 py-2.5 text-xs rounded-xl outline-none"
                  style={{
                    backgroundColor: 'var(--sf-surface-alt)',
                    border: '1px solid var(--sf-border)',
                    color: 'var(--sf-text)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (couponCode.trim()) setAppliedCouponInput(couponCode.trim());
                  }}
                  className="px-4 py-2.5 text-xs font-bold rounded-xl transition cursor-pointer hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--sf-primary)',
                    color: '#fff',
                  }}
                >
                  Apply
                </button>
              </div>
            )}

            {summary?.availableCoupons &&
              summary.availableCoupons.filter(
                (c) => c.code !== activeDiscountName && c.title !== activeDiscountName
              ).length > 0 &&
              !appliedCouponInput && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {summary.availableCoupons
                    .filter((c) => c.code !== activeDiscountName && c.title !== activeDiscountName)
                    .map((coupon) => (
                      <button
                        key={coupon.id}
                        type="button"
                        onClick={() => {
                          setCouponCode(coupon.code);
                          setAppliedCouponInput(coupon.code);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition hover:scale-105 cursor-pointer"
                        style={{
                          backgroundColor: 'rgba(16, 185, 129, 0.08)',
                          borderColor: 'rgba(16, 185, 129, 0.3)',
                          color: '#059669',
                        }}
                      >
                        <span>🏷️ {coupon.code}</span>
                        <span className="text-[10px] px-1 py-0.2 rounded bg-emerald-200/60 text-emerald-900 font-extrabold">
                          {coupon.badge}
                        </span>
                      </button>
                    ))}
                </div>
              )}
          </div>

          <div className="space-y-3 text-xs pt-2 border-t" style={{ borderColor: 'var(--sf-border)' }}>
            <div className="flex justify-between" style={{ color: 'var(--sf-text-muted)' }}>
              <span>Subtotal</span>
              <span className="font-semibold text-sm" style={{ color: 'var(--sf-text)' }}>
                {formatPrice(summary?.subtotal ?? cart.subtotal, currency)}
              </span>
            </div>

            {/* Discount */}
            {hasActiveDiscount && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span className="flex items-center gap-1">
                  <Tag size={13} />
                  <span>Discount ({activeDiscountName})</span>
                </span>
                <span>−{formatPrice(discountAmount, currency)}</span>
              </div>
            )}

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

            <div className="flex justify-between" style={{ color: 'var(--sf-text-muted)' }}>
              <span>Estimated GST ({summary?.taxRate || 18}%)</span>
              <span className="font-semibold" style={{ color: 'var(--sf-text)' }}>
                {summary && summary.taxAmount > 0
                  ? formatPrice(summary.taxAmount, currency)
                  : 'Included'}
              </span>
            </div>

            {/* Total Savings Celebration */}
            {(summary?.totalSavings ?? 0) > 0 && (
              <div
                className="p-3 rounded-2xl flex items-center justify-between text-xs font-bold animate-in fade-in"
                style={{
                  backgroundColor: 'rgba(16, 185, 129, 0.12)',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                  color: '#047857',
                }}
              >
                <div className="flex items-center gap-1.5">
                  <Sparkles size={14} />
                  <span>Total Super Savings:</span>
                </div>
                <span className="text-sm font-extrabold">
                  −{formatPrice(summary?.totalSavings || 0, currency)}
                </span>
              </div>
            )}
          </div>

          {/* COD Info Callout */}
          {cod && cod.enabled && (
            <div
              className="p-3.5 rounded-2xl text-xs space-y-1.5"
              style={{
                backgroundColor: isCodEligible ? 'rgba(16, 185, 129, 0.08)' : 'rgba(245, 158, 11, 0.08)',
                border: `1px solid ${isCodEligible ? 'rgba(16, 185, 129, 0.25)' : 'rgba(245, 158, 11, 0.25)'}`,
                color: isCodEligible ? '#065f46' : '#92400e',
              }}
            >
              <div className="flex items-center gap-1.5 font-bold">
                <Banknote size={15} />
                <span>Cash on Delivery (COD)</span>
                {isCodEligible ? (
                  <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-emerald-700 font-bold">
                    <CheckCircle2 size={13} /> Eligible (+{formatPrice(cod.fee, currency)})
                  </span>
                ) : (
                  <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-amber-700 font-bold">
                    <AlertCircle size={13} /> Shortfall
                  </span>
                )}
              </div>
              <p className="text-[11px] opacity-90 leading-relaxed">
                {isCodEligible
                  ? `Pay cash upon receipt at doorstep with ${formatPrice(cod.fee, currency)} handling fee.`
                  : cod.reason ||
                  `Available for orders between ${formatPrice(cod.minLimit, currency)} and ${formatPrice(cod.maxLimit, currency)}.`}
              </p>
            </div>
          )}

          {/* Final Payable */}
          <div className="pt-4 border-t" style={{ borderColor: 'var(--sf-border)' }}>
            <div className="flex justify-between items-center mb-4">
              <span className="font-bold text-sm" style={{ color: 'var(--sf-text)' }}>
                Estimated Total
              </span>
              <span className="text-xl font-bold" style={{ color: 'var(--sf-primary)' }}>
                {isLoading ? '...' : formatPrice(summary?.finalPayable ?? summary?.grandTotal ?? cart.total, currency)}
              </span>
            </div>

            <Link
              href={appliedCouponInput ? `/checkout?coupon=${encodeURIComponent(appliedCouponInput)}` : '/checkout'}
              className="sf-btn-primary w-full text-center flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm shadow-lg hover:opacity-95 transition"
            >
              Go to checkout <ArrowRight size={16} />
            </Link>
          </div>

          {/* Guarantees */}
          <div
            className="pt-3 border-t flex items-center justify-center gap-3 text-[11px]"
            style={{ borderColor: 'var(--sf-border)', color: 'var(--sf-text-muted)' }}
          >
            <div className="flex items-center gap-1">
              <ShieldCheck size={13} className="text-emerald-600" />
              <span>SSL Protected</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1">
              <Truck size={13} style={{ color: 'var(--sf-primary)' }} />
              <span>Free Delivery Eligible</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
