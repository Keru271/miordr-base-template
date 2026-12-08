'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import SafeImage from '@/components/ui/SafeImage';
import { useRouter } from 'next/navigation';
import {
  ShoppingBag,
  Truck,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Lock,
  ArrowRight,
  Info,
  Banknote,
  CreditCard,
  Sparkles,
  Tag,
  Flame,
  Clock,
  Plus,
  Zap,
  Gift,
} from 'lucide-react';
import type { ThemeConfig, CheckoutSummary, PaymentMethodsResponse } from '@/lib/api/types';
import { useCart } from '@/context/CartContext';
import { formatPrice } from '@/lib/currency';
import {
  fetchCheckoutSummary,
  fetchPaymentMethods,
  submitCheckoutPayment,
  fetchUnifiedCheckoutConfig,
  createUnifiedCheckoutSession,
} from '@/lib/api/checkout';
import { getCustomerToken } from '@/lib/api/customer';

interface Props {
  theme: ThemeConfig;
}

export default function CheckoutView({ theme }: Props) {
  const router = useRouter();
  const { cart, clear, add, closeCart } = useCart();
  const currency = theme.currency || 'USD';

  // Cart reservation countdown timer (14:59)
  const [timeLeft, setTimeLeft] = useState(899);
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Address form
  const [address, setAddress] = useState({
    name: '',
    email: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    zip: '',
    country: 'India',
  });

  // Shipping & Payment selection
  const [shippingMethod, setShippingMethod] = useState<'STANDARD' | 'EXPRESS_AIR' | 'PICKUP'>('STANDARD');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'RAZORPAY' | 'PAYPAL'>('COD');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCouponInput, setAppliedCouponInput] = useState('');

  // Check URL params for coupon code
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const couponParam = params.get('coupon');
      if (couponParam) {
        setCouponCode(couponParam);
        setAppliedCouponInput(couponParam);
      }
    }
  }, []);

  // Async state
  const [summary, setSummary] = useState<CheckoutSummary | null>(null);
  const [paymentConfig, setPaymentConfig] = useState<PaymentMethodsResponse | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [unifiedState, setUnifiedState] = useState<'checking' | 'redirecting' | 'disabled' | 'auth_required' | 'headless'>('checking');

  // Check store checkout mode (HOSTED vs HEADLESS) and redirect to centralized checkout in HOSTED mode
  useEffect(() => {
    if (!cart.items || cart.items.length === 0) {
      setUnifiedState('headless');
      return;
    }
    let mounted = true;
    async function initUnifiedCheckout() {
      try {
        const cfg = await fetchUnifiedCheckoutConfig();
        if (!mounted) return;
        if (cfg.allow_guest_checkout === false && !getCustomerToken()) {
          setUnifiedState('auth_required');
          return;
        }
        const shouldRedirect =
          cfg.is_checkout_redirection ??
          (cfg.checkout_enabled && cfg.checkout_mode === 'HOSTED');
        if (shouldRedirect) {
          setUnifiedState('redirecting');
          const session = await createUnifiedCheckoutSession({
            return_url: typeof window !== 'undefined' ? window.location.origin : undefined,
            items: cart.items.map((item) => ({
              productId: item.productId,
              variantId: item.variantId || undefined,
              name: item.name,
              price: item.price,
              quantity: item.quantity,
              sku: item.slug,
              image: item.image || undefined,
            })),
          });
          if (mounted && (session?.checkout_url || session?.checkout_token)) {
            const configuredCheckoutBase = (
              cfg.checkout_url ||
              cfg.checkout_base_url ||
              'https://checkout-miordr.netlify.app'
            ).replace(/\/$/, '');
            const targetUrl =
              session.checkout_token
                ? `${configuredCheckoutBase}/checkout/${session.checkout_token}`
                : session.checkout_url!;
            window.location.href = targetUrl;
          }
          return;
        }
        setUnifiedState('headless');
      } catch {
        if (mounted) setUnifiedState('headless');
      }
    }
    initUnifiedCheckout();
    return () => {
      mounted = false;
    };
  }, [cart.items]);

  // Load payment gateway configurations
  useEffect(() => {
    fetchPaymentMethods('India', currency)
      .then((cfg) => {
        setPaymentConfig(cfg);
        const primary = (cfg.primaryGateway || cfg.recommendedGateway || '').toUpperCase();
        if (primary === 'PAYPAL' && cfg.gateways?.paypal?.enabled) {
          setPaymentMethod('PAYPAL');
        } else if (primary === 'RAZORPAY' && cfg.gateways?.razorpay?.enabled) {
          setPaymentMethod('RAZORPAY');
        } else if (cfg.gateways?.cod?.enabled) {
          setPaymentMethod('COD');
        } else if (cfg.gateways?.paypal?.enabled) {
          setPaymentMethod('PAYPAL');
        } else if (cfg.gateways?.razorpay?.enabled) {
          setPaymentMethod('RAZORPAY');
        }
      })
      .catch((err) => console.warn('Could not load payment gateways:', err));
  }, [currency]);

  // Re-fetch checkout summary
  const loadSummary = useCallback(async () => {
    if (!cart.items || cart.items.length === 0) return;

    setIsLoadingSummary(true);
    setErrorMessage(null);

    try {
      const itemsPayload = cart.items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId || undefined,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        sku: item.slug,
        image: item.image || undefined,
      }));

      const res = await fetchCheckoutSummary({
        items: itemsPayload,
        couponCode: appliedCouponInput || undefined,
        country: address.country || 'India',
        state: address.state || undefined,
        shippingMethod,
        paymentMethod,
        isCod: paymentMethod === 'COD',
      });

      setSummary(res);
    } catch (err: any) {
      console.error('Failed to load checkout summary:', err);
      setErrorMessage(err.message || 'Unable to recalculate checkout summary.');
    } finally {
      setIsLoadingSummary(false);
    }
  }, [cart.items, appliedCouponInput, address.country, address.state, shippingMethod, paymentMethod]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setAppliedCouponInput(couponCode.trim());
  };

  const handleRemoveCoupon = () => {
    setCouponCode('');
    setAppliedCouponInput('');
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Validation
    if (!address.name.trim()) {
      setErrorMessage('Please provide your full name.');
      return;
    }
    if (!address.email.trim() || !address.email.includes('@')) {
      setErrorMessage('Please provide a valid email address.');
      return;
    }
    if (!address.phone.trim() || address.phone.trim().length < 7) {
      setErrorMessage('Please enter a valid phone number (minimum 7 digits).');
      return;
    }
    if (!address.street.trim() || !address.city.trim() || !address.zip.trim()) {
      setErrorMessage('Please complete your full shipping address (Street, City, Pincode).');
      return;
    }

    // COD eligibility enforcement
    if (paymentMethod === 'COD') {
      if (summary?.cod && !summary.cod.eligible) {
        setErrorMessage(
          summary.cod.reason || 'This order does not meet the minimum or maximum limits for Cash on Delivery.'
        );
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const itemsPayload = cart.items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId || undefined,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        sku: item.slug,
        image: item.image || undefined,
      }));

      await submitCheckoutPayment({
        customerName: address.name.trim(),
        customerEmail: address.email.trim(),
        customerPhone: address.phone.trim(),
        shippingAddress: {
          street: address.street.trim(),
          city: address.city.trim(),
          state: address.state.trim() || 'Tamil Nadu',
          zip: address.zip.trim(),
          country: address.country || 'India',
        },
        items: itemsPayload,
        couponCode: appliedCouponInput || summary?.appliedCoupon || undefined,
        paymentMethod,
        shippingMethod,
        shippingFee: summary?.shippingFee,
      });

      // Clear cart on successful order
      clear();
      window.location.href = '/checkout/success';
    } catch (err: any) {
      console.error('Order placement failed:', err);
      setErrorMessage(err.message || 'Failed to place order. Please verify your details and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (unifiedState === 'auth_required') {
    return (
      <div className="sf-container py-24 text-center max-w-xl mx-auto px-4">
        <div
          className="w-20 h-20 rounded-3xl mx-auto mb-6 flex items-center justify-center"
          style={{ backgroundColor: 'var(--sf-surface-alt)', border: '1px solid var(--sf-border)' }}
        >
          <Lock size={34} style={{ color: 'var(--sf-primary)' }} />
        </div>
        <h2 className="text-2xl font-bold mb-3" style={{ color: 'var(--sf-text)' }}>
          Sign In Required to Checkout
        </h2>
        <p className="text-sm mb-8" style={{ color: 'var(--sf-text-muted)' }}>
          Guest checkout is disabled for this store. Please sign in or create an account to complete your purchase. Your cart items are safely saved.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href="/auth/login?redirect=/checkout" className="sf-btn-primary px-6 py-3 rounded-xl inline-flex items-center gap-2">
            Sign In to Continue <ArrowRight size={16} />
          </Link>
          <Link
            href="/cart"
            className="px-6 py-3 rounded-xl text-sm font-semibold border inline-flex items-center gap-2"
            style={{ borderColor: 'var(--sf-border)', color: 'var(--sf-text)' }}
          >
            Back to Cart
          </Link>
        </div>
      </div>
    );
  }

  if (unifiedState === 'disabled') {
    return (
      <div className="sf-container py-24 text-center max-w-xl mx-auto px-4">
        <div
          className="w-20 h-20 rounded-3xl mx-auto mb-6 flex items-center justify-center"
          style={{ backgroundColor: 'var(--sf-surface-alt)', border: '1px solid var(--sf-border)' }}
        >
          <AlertCircle size={36} style={{ color: 'var(--sf-text-muted)' }} />
        </div>
        <h2 className="text-2xl font-bold mb-3" style={{ color: 'var(--sf-text)' }}>
          Checkout is Currently Disabled
        </h2>
        <p className="text-sm mb-8" style={{ color: 'var(--sf-text-muted)' }}>
          This store has temporarily paused new checkout sessions. Your cart items are safely saved.
        </p>
        <Link href="/cart" className="sf-btn-primary px-6 py-3 rounded-xl inline-flex items-center gap-2">
          Return to Cart <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  if (unifiedState === 'redirecting' && cart.items && cart.items.length > 0) {
    return (
      <div className="sf-container py-24 text-center max-w-xl mx-auto px-4">
        <div
          className="w-16 h-16 rounded-2xl mx-auto mb-5 flex items-center justify-center"
          style={{ backgroundColor: 'var(--sf-surface-alt)', border: '1px solid var(--sf-border)' }}
        >
          <Lock size={28} className="animate-pulse" style={{ color: 'var(--sf-primary)' }} />
        </div>
        <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--sf-text)' }}>
          Redirecting to miordr Secure Checkout...
        </h2>
        <p className="text-sm" style={{ color: 'var(--sf-text-muted)' }}>
          Preparing your encrypted checkout session. Please wait a moment.
        </p>
      </div>
    );
  }

  // Empty cart view
  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="sf-container py-24 text-center max-w-xl mx-auto px-4">
        <div
          className="w-20 h-20 rounded-3xl mx-auto mb-6 flex items-center justify-center"
          style={{ backgroundColor: 'var(--sf-surface-alt)', border: '1px solid var(--sf-border)' }}
        >
          <ShoppingBag size={36} style={{ color: 'var(--sf-text-muted)' }} />
        </div>
        <h2 className="text-2xl font-bold mb-3" style={{ color: 'var(--sf-text)' }}>
          Your Cart is Empty
        </h2>
        <p className="text-sm mb-8" style={{ color: 'var(--sf-text-muted)' }}>
          Add your favourite products to checkout and place your order.
        </p>
        <Link href="/products" className="sf-btn-primary inline-flex items-center gap-2">
          Browse Catalog <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  const codConfig = paymentConfig?.gateways?.cod;
  const isCodEligible = summary?.cod?.eligible ?? false;
  const codFee = summary?.cod?.fee ?? codConfig?.fee ?? 0;
  const codMinLimit = summary?.cod?.minLimit ?? codConfig?.minOrderAmount ?? 0;
  const codMaxLimit = summary?.cod?.maxLimit ?? codConfig?.maxOrderAmount ?? 50000;
  const subtotal = summary?.subtotal ?? cart.subtotal;
  const activeDiscountName = appliedCouponInput || summary?.appliedCoupon;
  const discountAmount = summary?.discountSavings ?? 0;
  const hasActiveDiscount = Boolean(activeDiscountName && discountAmount > 0);
  const isAutoDiscount = Boolean(!appliedCouponInput && summary?.appliedCoupon);

  return (
    <div className="sf-container py-10 px-4 max-w-7xl mx-auto">
      {/* Page Header & Urgency Countdown */}
      <div className="mb-6 pb-5 border-b" style={{ borderColor: 'var(--sf-border)' }}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1
              className="text-2xl md:text-3xl font-bold tracking-tight"
              style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}
            >
              Checkout
            </h1>
            <p className="text-xs md:text-sm mt-1" style={{ color: 'var(--sf-text-muted)' }}>
              Review your order summary, specify shipping address, and choose your payment method.
            </p>
          </div>

          {/* Super Intelligence Urgency Reservation Timer */}
          <div
            className="flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-semibold self-start md:self-auto shadow-sm"
            style={{
              backgroundColor: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              color: '#dc2626',
            }}
          >
            <Clock size={15} className="animate-pulse" />
            <span>
              Cart reserved for <strong className="font-mono text-sm">{formatTime(timeLeft)}</strong>
            </span>
          </div>
        </div>

        {/* Free Shipping Intelligence Top Banner */}
        {summary?.freeShipping && (
          <div className="mt-4">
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
                      Your order qualifies for complimentary shipping.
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

      {/* Global Error Banner */}
      {errorMessage && (
        <div
          className="mb-8 p-4 rounded-2xl flex items-start gap-3 text-sm animate-in fade-in"
          style={{
            backgroundColor: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#dc2626',
          }}
        >
          <AlertCircle size={20} className="shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">{errorMessage}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmitOrder}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* ─── LEFT COLUMN: FORM & SELECTIONS (7 cols) ─── */}
          <div className="lg:col-span-7 space-y-8">
            {/* 1. SHIPPING ADDRESS */}
            <div
              className="p-6 md:p-8 rounded-3xl"
              style={{
                backgroundColor: 'var(--sf-surface)',
                border: '1px solid var(--sf-border)',
              }}
            >
              <div className="flex items-center gap-3 mb-6 pb-4 border-b" style={{ borderColor: 'var(--sf-border)' }}>
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold"
                  style={{ backgroundColor: 'var(--sf-primary)', color: '#fff' }}
                >
                  1
                </div>
                <div>
                  <h2 className="text-base font-bold" style={{ color: 'var(--sf-text)' }}>
                    Shipping Address
                  </h2>
                  <p className="text-xs" style={{ color: 'var(--sf-text-muted)' }}>
                    Where should we deliver your order?
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--sf-text)' }}>
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={address.name}
                    onChange={(e) => setAddress({ ...address, name: e.target.value })}
                    placeholder="e.g. Arun Kumar"
                    className="w-full px-4 py-3 text-sm rounded-xl outline-none transition"
                    style={{
                      backgroundColor: 'var(--sf-surface-alt)',
                      border: '1px solid var(--sf-border)',
                      color: 'var(--sf-text)',
                    }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--sf-text)' }}>
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={address.email}
                    onChange={(e) => setAddress({ ...address, email: e.target.value })}
                    placeholder="arun@example.com"
                    className="w-full px-4 py-3 text-sm rounded-xl outline-none transition"
                    style={{
                      backgroundColor: 'var(--sf-surface-alt)',
                      border: '1px solid var(--sf-border)',
                      color: 'var(--sf-text)',
                    }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--sf-text)' }}>
                    Phone Number * (Required for COD)
                  </label>
                  <input
                    type="tel"
                    required
                    value={address.phone}
                    onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                    placeholder="9876543210"
                    className="w-full px-4 py-3 text-sm rounded-xl outline-none transition"
                    style={{
                      backgroundColor: 'var(--sf-surface-alt)',
                      border: '1px solid var(--sf-border)',
                      color: 'var(--sf-text)',
                    }}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--sf-text)' }}>
                    Street Address & Apartment / Landmark *
                  </label>
                  <input
                    type="text"
                    required
                    value={address.street}
                    onChange={(e) => setAddress({ ...address, street: e.target.value })}
                    placeholder="123 Anna Salai, Flat 4B"
                    className="w-full px-4 py-3 text-sm rounded-xl outline-none transition"
                    style={{
                      backgroundColor: 'var(--sf-surface-alt)',
                      border: '1px solid var(--sf-border)',
                      color: 'var(--sf-text)',
                    }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--sf-text)' }}>
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    placeholder="Chennai"
                    className="w-full px-4 py-3 text-sm rounded-xl outline-none transition"
                    style={{
                      backgroundColor: 'var(--sf-surface-alt)',
                      border: '1px solid var(--sf-border)',
                      color: 'var(--sf-text)',
                    }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--sf-text)' }}>
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    value={address.state}
                    onChange={(e) => setAddress({ ...address, state: e.target.value })}
                    placeholder="Tamil Nadu"
                    className="w-full px-4 py-3 text-sm rounded-xl outline-none transition"
                    style={{
                      backgroundColor: 'var(--sf-surface-alt)',
                      border: '1px solid var(--sf-border)',
                      color: 'var(--sf-text)',
                    }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--sf-text)' }}>
                    Pincode / ZIP *
                  </label>
                  <input
                    type="text"
                    required
                    value={address.zip}
                    onChange={(e) => setAddress({ ...address, zip: e.target.value })}
                    placeholder="600001"
                    className="w-full px-4 py-3 text-sm rounded-xl outline-none transition"
                    style={{
                      backgroundColor: 'var(--sf-surface-alt)',
                      border: '1px solid var(--sf-border)',
                      color: 'var(--sf-text)',
                    }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--sf-text)' }}>
                    Country
                  </label>
                  <input
                    type="text"
                    disabled
                    value={address.country}
                    className="w-full px-4 py-3 text-sm rounded-xl opacity-75 cursor-not-allowed"
                    style={{
                      backgroundColor: 'var(--sf-surface-alt)',
                      border: '1px solid var(--sf-border)',
                      color: 'var(--sf-text)',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* 2. DELIVERY METHOD */}
            <div
              className="p-6 md:p-8 rounded-3xl"
              style={{
                backgroundColor: 'var(--sf-surface)',
                border: '1px solid var(--sf-border)',
              }}
            >
              <div className="flex items-center gap-3 mb-6 pb-4 border-b" style={{ borderColor: 'var(--sf-border)' }}>
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold"
                  style={{ backgroundColor: 'var(--sf-primary)', color: '#fff' }}
                >
                  2
                </div>
                <div>
                  <h2 className="text-base font-bold" style={{ color: 'var(--sf-text)' }}>
                    Delivery Method
                  </h2>
                  <p className="text-xs" style={{ color: 'var(--sf-text-muted)' }}>
                    Choose your preferred courier speed
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {/* Standard Surface Delivery */}
                <label
                  className={`flex items-center justify-between p-4 rounded-2xl cursor-pointer border transition ${
                    shippingMethod === 'STANDARD' ? 'ring-2' : ''
                  }`}
                  style={{
                    backgroundColor:
                      shippingMethod === 'STANDARD' ? 'var(--sf-surface-alt)' : 'transparent',
                    borderColor:
                      shippingMethod === 'STANDARD' ? 'var(--sf-primary)' : 'var(--sf-border)',
                  }}
                >
                  <div className="flex items-center gap-3.5">
                    <input
                      type="radio"
                      name="shippingMethod"
                      value="STANDARD"
                      checked={shippingMethod === 'STANDARD'}
                      onChange={() => setShippingMethod('STANDARD')}
                      className="w-4 h-4"
                      style={{ accentColor: 'var(--sf-primary)' }}
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <Truck size={16} style={{ color: 'var(--sf-primary)' }} />
                        <span className="text-sm font-bold" style={{ color: 'var(--sf-text)' }}>
                          Standard Ground Delivery
                        </span>
                        {summary?.shippingFee === 0 && (
                          <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-800">
                            FREE Delivery Unlocked
                          </span>
                        )}
                      </div>
                      <span className="text-xs" style={{ color: 'var(--sf-text-muted)' }}>
                        {summary?.estimatedDeliveryDate || 'Estimated delivery: 3–5 business days'}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold" style={{ color: 'var(--sf-text)' }}>
                      {summary?.shippingFee === 0 ? (
                        <span className="text-emerald-600 font-bold">FREE</span>
                      ) : (
                        formatPrice(summary?.shippingFee || 49, currency)
                      )}
                    </span>
                  </div>
                </label>

                {/* Express Air Delivery */}
                <label
                  className={`flex items-center justify-between p-4 rounded-2xl cursor-pointer border transition ${
                    shippingMethod === 'EXPRESS_AIR' ? 'ring-2' : ''
                  }`}
                  style={{
                    backgroundColor:
                      shippingMethod === 'EXPRESS_AIR' ? 'var(--sf-surface-alt)' : 'transparent',
                    borderColor:
                      shippingMethod === 'EXPRESS_AIR' ? 'var(--sf-primary)' : 'var(--sf-border)',
                  }}
                >
                  <div className="flex items-center gap-3.5">
                    <input
                      type="radio"
                      name="shippingMethod"
                      value="EXPRESS_AIR"
                      checked={shippingMethod === 'EXPRESS_AIR'}
                      onChange={() => setShippingMethod('EXPRESS_AIR')}
                      className="w-4 h-4"
                      style={{ accentColor: 'var(--sf-primary)' }}
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base">✈️</span>
                        <span className="text-sm font-bold" style={{ color: 'var(--sf-text)' }}>
                          Express Air Priority Shipping
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-amber-100 text-amber-800">
                          ⚡ Priority Handling
                        </span>
                      </div>
                      <span className="text-xs" style={{ color: 'var(--sf-text-muted)' }}>
                        Estimated delivery: Next Day / 1–2 business days
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold" style={{ color: 'var(--sf-text)' }}>
                      {formatPrice(89, currency)}
                    </span>
                  </div>
                </label>

                {/* In-Store Pickup (when enabled in CMS Shipping Studio) */}
                {theme.pickupEnabled && (
                  <label
                    className={`flex items-start justify-between p-4 rounded-2xl cursor-pointer border transition ${
                      shippingMethod === 'PICKUP' ? 'ring-2' : ''
                    }`}
                    style={{
                      backgroundColor:
                        shippingMethod === 'PICKUP' ? 'var(--sf-surface-alt)' : 'transparent',
                      borderColor:
                        shippingMethod === 'PICKUP' ? 'var(--sf-primary)' : 'var(--sf-border)',
                    }}
                  >
                    <div className="flex items-start gap-3.5">
                      <input
                        type="radio"
                        name="shippingMethod"
                        value="PICKUP"
                        checked={shippingMethod === 'PICKUP'}
                        onChange={() => setShippingMethod('PICKUP')}
                        className="w-4 h-4 mt-1"
                        style={{ accentColor: 'var(--sf-primary)' }}
                      />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <ShoppingBag size={16} style={{ color: 'var(--sf-primary)' }} />
                          <span className="text-sm font-bold" style={{ color: 'var(--sf-text)' }}>
                            In-Store Pickup
                          </span>
                          <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-800">
                            Ready in 2–4 hrs
                          </span>
                        </div>
                        {theme.pickupAddress && (
                          <p className="text-xs font-medium" style={{ color: 'var(--sf-text)' }}>
                            Pickup Location: {theme.pickupAddress}
                          </p>
                        )}
                        {theme.pickupInstructions && (
                          <p className="text-xs" style={{ color: 'var(--sf-text-muted)' }}>
                            {theme.pickupInstructions}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-bold text-emerald-600">FREE</span>
                    </div>
                  </label>
                )}
              </div>
            </div>

            {/* 3. PAYMENT METHOD */}
            <div
              className="p-6 md:p-8 rounded-3xl"
              style={{
                backgroundColor: 'var(--sf-surface)',
                border: '1px solid var(--sf-border)',
              }}
            >
              <div className="flex items-center gap-3 mb-6 pb-4 border-b" style={{ borderColor: 'var(--sf-border)' }}>
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold"
                  style={{ backgroundColor: 'var(--sf-primary)', color: '#fff' }}
                >
                  3
                </div>
                <div>
                  <h2 className="text-base font-bold" style={{ color: 'var(--sf-text)' }}>
                    Payment Method
                  </h2>
                  <p className="text-xs" style={{ color: 'var(--sf-text-muted)' }}>
                    Select how you want to pay for this order
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {/* 💵 CASH ON DELIVERY (COD) CARD */}
                <div
                  className={`p-5 rounded-2xl border transition ${
                    paymentMethod === 'COD' ? 'ring-2' : ''
                  }`}
                  style={{
                    backgroundColor:
                      paymentMethod === 'COD' ? 'var(--sf-surface-alt)' : 'transparent',
                    borderColor:
                      paymentMethod === 'COD' ? 'var(--sf-primary)' : 'var(--sf-border)',
                  }}
                >
                  <label className="flex items-start justify-between cursor-pointer">
                    <div className="flex items-start gap-3.5">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="COD"
                        checked={paymentMethod === 'COD'}
                        onChange={() => setPaymentMethod('COD')}
                        className="w-4 h-4 mt-1"
                        style={{ accentColor: 'var(--sf-primary)' }}
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <Banknote size={18} className="text-amber-600" />
                          <span className="text-sm font-bold" style={{ color: 'var(--sf-text)' }}>
                            Cash on Delivery (COD)
                          </span>
                          {codFee > 0 && (
                            <span
                              className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                              style={{
                                backgroundColor: 'rgba(217, 119, 6, 0.1)',
                                color: '#d97706',
                              }}
                            >
                              +{formatPrice(codFee, currency)} Delivery Fee
                            </span>
                          )}
                        </div>
                        <p className="text-xs mt-1" style={{ color: 'var(--sf-text-muted)' }}>
                          Pay cash to the delivery agent when your package arrives at your doorstep.
                        </p>
                      </div>
                    </div>
                  </label>

                  {/* COD Limits & Status Banner */}
                  <div
                    className="mt-4 pt-3.5 border-t text-xs space-y-2"
                    style={{ borderColor: 'var(--sf-border)' }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5" style={{ color: 'var(--sf-text-muted)' }}>
                        <Info size={14} />
                        <span>
                          Cart Limits: {formatPrice(codMinLimit, currency)} — {formatPrice(codMaxLimit, currency)}
                        </span>
                      </div>

                      {isCodEligible ? (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                          <CheckCircle2 size={14} /> Eligible for COD
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                          <AlertCircle size={14} /> COD Not Eligible
                        </span>
                      )}
                    </div>

                    {!isCodEligible && summary?.cod?.reason && (
                      <div
                        className="p-3 rounded-xl text-xs flex items-start gap-2"
                        style={{
                          backgroundColor: 'rgba(245, 158, 11, 0.1)',
                          border: '1px solid rgba(245, 158, 11, 0.3)',
                          color: '#b45309',
                        }}
                      >
                        <AlertCircle size={16} className="shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold">{summary.cod.reason}</p>
                          {subtotal < codMinLimit && (
                            <p className="mt-0.5 text-[11px]">
                              Add {formatPrice(codMinLimit - subtotal, currency)} more to your cart to enable Cash on Delivery.
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* 🅿️ PAYPAL (If active) */}
                {paymentConfig?.gateways?.paypal?.enabled && (
                  <label
                    className={`flex items-start justify-between p-5 rounded-2xl cursor-pointer border transition ${
                      paymentMethod === 'PAYPAL' ? 'ring-2' : ''
                    }`}
                    style={{
                      backgroundColor:
                        paymentMethod === 'PAYPAL' ? 'var(--sf-surface-alt)' : 'transparent',
                      borderColor:
                        paymentMethod === 'PAYPAL' ? 'var(--sf-primary)' : 'var(--sf-border)',
                    }}
                  >
                    <div className="flex items-start gap-3.5">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="PAYPAL"
                        checked={paymentMethod === 'PAYPAL'}
                        onChange={() => setPaymentMethod('PAYPAL')}
                        className="w-4 h-4 mt-1"
                        style={{ accentColor: 'var(--sf-primary)' }}
                      />
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-[#003087] text-base">Pay<span className="text-[#0079C1]">Pal</span></span>
                          <span className="text-sm font-bold" style={{ color: 'var(--sf-text)' }}>
                            PayPal Global & BNPL
                          </span>
                          {(paymentConfig?.primaryGateway === 'PAYPAL' || paymentConfig?.gateways?.paypal?.isPrimary) && (
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1">
                              ⭐ Recommended Primary Driver
                            </span>
                          )}
                        </div>
                        <p className="text-xs" style={{ color: 'var(--sf-text-muted)' }}>
                          Fast, secure global payment via PayPal Wallet, Pay in 4 (BNPL), and Credit/Debit Cards.
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-blue-700 dark:text-blue-400 font-medium">
                          <span className="px-2 py-0.5 rounded-md bg-blue-500/10 border border-blue-500/20">
                            💳 Pay in 4 interest-free installments
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                            🛡️ PayPal Buyer Protection
                          </span>
                        </div>
                      </div>
                    </div>
                  </label>
                )}

                {/* 💳 DIGITAL / RAZORPAY / CARDS (Only if active) */}
                {paymentConfig?.gateways?.razorpay?.enabled && (
                  <label
                    className={`flex items-start justify-between p-5 rounded-2xl cursor-pointer border transition ${
                      paymentMethod === 'RAZORPAY' ? 'ring-2' : ''
                    }`}
                    style={{
                      backgroundColor:
                        paymentMethod === 'RAZORPAY' ? 'var(--sf-surface-alt)' : 'transparent',
                      borderColor:
                        paymentMethod === 'RAZORPAY' ? 'var(--sf-primary)' : 'var(--sf-border)',
                    }}
                  >
                    <div className="flex items-start gap-3.5">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="RAZORPAY"
                        checked={paymentMethod === 'RAZORPAY'}
                        onChange={() => setPaymentMethod('RAZORPAY')}
                        className="w-4 h-4 mt-1"
                        style={{ accentColor: 'var(--sf-primary)' }}
                      />
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <CreditCard size={18} style={{ color: 'var(--sf-primary)' }} />
                          <span className="text-sm font-bold" style={{ color: 'var(--sf-text)' }}>
                            Online Payment (UPI, Cards, NetBanking)
                          </span>
                          {(paymentConfig?.primaryGateway === 'RAZORPAY' || paymentConfig?.gateways?.razorpay?.isPrimary) && (
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-800">
                              Primary Driver
                            </span>
                          )}
                        </div>
                        <p className="text-xs" style={{ color: 'var(--sf-text-muted)' }}>
                          Instant, secure payments via Google Pay, PhonePe, Paytm, Debit/Credit Card.
                        </p>
                        <div className="flex items-center gap-2 pt-1 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20">
                            ⚡ 0% MDR on UPI & RuPay
                          </span>
                        </div>
                      </div>
                    </div>
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* ─── RIGHT COLUMN: CHECKOUT SUMMARY (5 cols) ─── */}
          <div className="lg:col-span-5 sticky top-24">
            <div
              className="p-6 md:p-8 rounded-3xl space-y-6"
              style={{
                backgroundColor: 'var(--sf-surface)',
                border: '1px solid var(--sf-border)',
                boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
              }}
            >
              <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: 'var(--sf-border)' }}>
                <h2 className="text-lg font-bold" style={{ color: 'var(--sf-text)' }}>
                  Checkout Summary
                </h2>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ backgroundColor: 'var(--sf-surface-alt)', color: 'var(--sf-text-muted)' }}>
                  {cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'}
                </span>
              </div>

              {/* Items Preview */}
              <div className="space-y-3.5 max-h-60 overflow-y-auto pr-1">
                {cart.items.map((item) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <div
                      className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0"
                      style={{
                        backgroundColor: 'var(--sf-surface-alt)',
                        border: '1px solid var(--sf-border)',
                      }}
                    >
                      {item.image ? (
                        <SafeImage src={item.image} alt={item.name} fill className="object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                          📦
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold truncate" style={{ color: 'var(--sf-text)' }}>
                        {item.name}
                      </p>
                      <p className="text-[11px]" style={{ color: 'var(--sf-text-muted)' }}>
                        Qty: {item.quantity} × {formatPrice(item.price, currency)}
                      </p>
                    </div>
                    <div className="text-xs font-bold" style={{ color: 'var(--sf-text)' }}>
                      {formatPrice(item.price * item.quantity, currency)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon Form & Available Smart Coupons */}
              <div className="pt-2 space-y-2.5">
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
                        <Tag size={14} />
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-extrabold text-emerald-900 text-xs tracking-wide">
                            🏷️ {activeDiscountName}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-200/80 text-emerald-900">
                            {isAutoDiscount ? 'AUTOMATIC DISCOUNT' : 'COUPON APPLIED'}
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
                        onClick={handleRemoveCoupon}
                        className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer ml-2"
                      >
                        Remove
                      </button>
                    ) : (
                      <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-100/90 px-2.5 py-1 rounded-lg border border-emerald-300">
                        ACTIVE
                      </span>
                    )}
                  </div>
                )}

                {/* Promo Code Input */}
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
                      onClick={handleApplyCoupon}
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

                {/* 1-Click Smart Coupon Selector */}
                {summary?.availableCoupons &&
                  summary.availableCoupons.filter(
                    (c) => c.code !== activeDiscountName && c.title !== activeDiscountName
                  ).length > 0 &&
                  !appliedCouponInput && (
                    <div className="pt-1">
                      <p
                        className="text-[11px] font-semibold mb-1.5 flex items-center gap-1"
                        style={{ color: 'var(--sf-text-muted)' }}
                      >
                        <Tag size={12} className="text-emerald-600" />
                        <span>Available Coupons (Click to apply):</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5">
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
                    </div>
                  )}
              </div>

              {/* Super Intelligence: Deals on Sale Widget */}
              {summary?.dealProducts && summary.dealProducts.length > 0 && (
                <div
                  className="p-3.5 rounded-2xl space-y-2.5"
                  style={{
                    backgroundColor: 'rgba(244, 63, 94, 0.05)',
                    border: '1px solid rgba(244, 63, 94, 0.2)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Flame size={15} className="text-rose-500 fill-rose-500" />
                      <span className="text-xs font-bold text-rose-950 dark:text-rose-200">
                        Special Discount Deals for You
                      </span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600">
                      Discounts Active
                    </span>
                  </div>
                  <div className="space-y-2">
                    {summary.dealProducts.slice(0, 3).map((deal) => (
                      <div
                        key={deal.id}
                        className="flex items-center justify-between p-2 rounded-xl border bg-white/80 dark:bg-slate-900/60 gap-2.5"
                        style={{ borderColor: 'var(--sf-border)' }}
                      >
                        <div className="relative w-11 h-11 rounded-lg overflow-hidden shrink-0" style={{ backgroundColor: 'var(--sf-surface-alt)' }}>
                          {deal.image ? (
                            <SafeImage src={deal.image} alt={deal.name} fill className="object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs">🛍️</div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold truncate" style={{ color: 'var(--sf-text)' }}>
                            {deal.name}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-xs font-bold text-rose-600">
                              {formatPrice(deal.price, currency)}
                            </span>
                            {deal.compareAtPrice && deal.compareAtPrice > deal.price && (
                              <span className="text-[10px] line-through text-slate-400">
                                {formatPrice(deal.compareAtPrice, currency)}
                              </span>
                            )}
                            <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-rose-100 text-rose-700">
                              {deal.discountBadge}
                            </span>
                          </div>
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
                          className="shrink-0 px-2 py-1 text-xs font-bold rounded-lg transition flex items-center gap-1 shadow-sm hover:opacity-90"
                          style={{ backgroundColor: 'var(--sf-primary)', color: '#fff' }}
                        >
                          <Plus size={12} /> Add
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Super Intelligence: Relevant / Frequently Bought Together Widget */}
              {summary?.relevantProducts && summary.relevantProducts.length > 0 && (
                <div
                  className="p-3.5 rounded-2xl space-y-2.5"
                  style={{
                    backgroundColor: 'var(--sf-surface-alt)',
                    border: '1px solid var(--sf-border)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Sparkles size={15} className="text-amber-500 fill-amber-500" />
                      <span className="text-xs font-bold" style={{ color: 'var(--sf-text)' }}>
                        Frequently Bought Together
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                      AI Recommended
                    </span>
                  </div>
                  <div className="space-y-2">
                    {summary.relevantProducts.slice(0, 2).map((rel) => (
                      <div
                        key={rel.id}
                        className="flex items-center justify-between p-2 rounded-xl border bg-white/70 dark:bg-slate-900/40 gap-2.5"
                        style={{ borderColor: 'var(--sf-border)' }}
                      >
                        <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0" style={{ backgroundColor: 'var(--sf-surface-alt)' }}>
                          {rel.image ? (
                            <SafeImage src={rel.image} alt={rel.name} fill className="object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs">📦</div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate" style={{ color: 'var(--sf-text)' }}>{rel.name}</p>
                          <div className="flex items-center gap-1 mt-0.5">
                            <span className="text-xs font-bold" style={{ color: 'var(--sf-text)' }}>
                              {formatPrice(rel.price, currency)}
                            </span>
                            <span className="text-[10px] text-slate-500 truncate">• {rel.reason}</span>
                          </div>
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
                          className="shrink-0 p-1.5 text-xs font-bold rounded-lg transition hover:opacity-80"
                          style={{ backgroundColor: 'var(--sf-surface)', border: '1px solid var(--sf-border)', color: 'var(--sf-text)' }}
                          title="Add to order"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Total Savings Banner Celebration */}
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
                    <Sparkles size={15} />
                    <span>Total Super Savings on this Order:</span>
                  </div>
                  <span className="text-sm font-extrabold">
                    −{formatPrice(summary?.totalSavings || 0, currency)}
                  </span>
                </div>
              )}

              {/* Calculation Breakdown */}
              <div
                className="space-y-3 pt-4 border-t text-xs"
                style={{ borderColor: 'var(--sf-border)' }}
              >
                <div className="flex justify-between" style={{ color: 'var(--sf-text-muted)' }}>
                  <span>Cart Subtotal</span>
                  <span className="font-semibold" style={{ color: 'var(--sf-text)' }}>
                    {formatPrice(summary?.subtotal ?? cart.subtotal, currency)}
                  </span>
                </div>

                {/* Delivery Fee */}
                <div className="flex justify-between" style={{ color: 'var(--sf-text-muted)' }}>
                  <span>Delivery / Shipping Fee</span>
                  <span className="font-semibold" style={{ color: 'var(--sf-text)' }}>
                    {summary?.shippingFee === 0 ? (
                      <span className="text-emerald-600 font-bold">FREE</span>
                    ) : (
                      formatPrice(summary?.shippingFee ?? 49, currency)
                    )}
                  </span>
                </div>

                {/* COD Handling / Delivery Fee (when COD is selected) */}
                {paymentMethod === 'COD' && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center" style={{ color: 'var(--sf-text-muted)' }}>
                      <span className="flex items-center gap-1 text-amber-700 font-medium">
                        <Banknote size={13} /> COD Delivery Fee
                      </span>
                      <span className="font-bold text-amber-700">
                        {isCodEligible ? (
                          formatPrice(summary?.codFee ?? codFee, currency)
                        ) : (
                          <span className="text-[10px] text-amber-600 font-semibold">
                            {subtotal > codMaxLimit
                              ? `Max cart ${formatPrice(codMaxLimit, currency)}`
                              : `Min cart ${formatPrice(codMinLimit, currency)}`}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[11px]" style={{ color: 'var(--sf-text-muted)' }}>
                      <span>COD Cart Range</span>
                      <span>
                        {formatPrice(codMinLimit, currency)} – {formatPrice(codMaxLimit, currency)}
                      </span>
                    </div>
                  </div>
                )}

                {/* GST / Taxes */}
                <div className="flex justify-between" style={{ color: 'var(--sf-text-muted)' }}>
                  <span>Estimated Tax (GST {summary?.taxRate || 18}%)</span>
                  <span className="font-semibold" style={{ color: 'var(--sf-text)' }}>
                    {summary && summary.taxAmount > 0
                      ? formatPrice(summary.taxAmount, currency)
                      : 'Included'}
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

                {/* Final Total */}
                <div
                  className="flex justify-between pt-4 border-t text-base font-bold"
                  style={{ borderColor: 'var(--sf-border)', color: 'var(--sf-text)' }}
                >
                  <span>Total Amount</span>
                  <span style={{ color: 'var(--sf-primary)' }}>
                    {isLoadingSummary
                      ? '...'
                      : formatPrice(summary?.finalPayable ?? summary?.grandTotal ?? cart.total, currency)}
                  </span>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting || (paymentMethod === 'COD' && !isCodEligible)}
                className="w-full py-3.5 px-6 rounded-2xl text-sm font-bold shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  backgroundColor: paymentMethod === 'PAYPAL' ? '#0070ba' : 'var(--sf-primary)',
                  color: '#fff',
                }}
              >
                {isSubmitting ? (
                  <>Processing Order...</>
                ) : paymentMethod === 'PAYPAL' ? (
                  <>
                    <Lock size={16} /> Continue with PayPal (
                    {formatPrice(summary?.finalPayable ?? summary?.grandTotal ?? cart.total, currency)})
                  </>
                ) : paymentMethod === 'RAZORPAY' ? (
                  <>
                    <CreditCard size={16} /> Continue with Razorpay (
                    {formatPrice(summary?.finalPayable ?? summary?.grandTotal ?? cart.total, currency)})
                  </>
                ) : (
                  <>
                    <Lock size={16} /> Place Order (
                    {formatPrice(summary?.finalPayable ?? summary?.grandTotal ?? cart.total, currency)})
                  </>
                )}
              </button>

              {paymentMethod === 'COD' && !isCodEligible && (
                <p className="text-[11px] text-center text-amber-600 font-medium">
                  {summary?.cod?.reason || 'Order not eligible for COD. Switch to Online Payment or adjust cart value.'}
                </p>
              )}

              {/* Trust & Guarantees */}
              <div
                className="pt-4 border-t flex items-center justify-center gap-4 text-[11px]"
                style={{ borderColor: 'var(--sf-border)', color: 'var(--sf-text-muted)' }}
              >
                <div className="flex items-center gap-1">
                  <ShieldCheck size={14} className="text-emerald-600" />
                  <span>Secure 256-Bit SSL</span>
                </div>
                <span>•</span>
                <div className="flex items-center gap-1">
                  <Truck size={14} style={{ color: 'var(--sf-primary)' }} />
                  <span>Tracked Delivery</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
