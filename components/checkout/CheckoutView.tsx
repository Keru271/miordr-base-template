'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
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
} from 'lucide-react';
import type { ThemeConfig, CheckoutSummary, PaymentMethodsResponse } from '@/lib/api/types';
import { useCart } from '@/context/CartContext';
import { formatPrice } from '@/lib/currency';
import {
  fetchCheckoutSummary,
  fetchPaymentMethods,
  submitCheckoutPayment,
} from '@/lib/api/checkout';

interface Props {
  theme: ThemeConfig;
}

export default function CheckoutView({ theme }: Props) {
  const router = useRouter();
  const { cart, clear } = useCart();
  const currency = theme.currency || 'INR';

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

  // Async state
  const [summary, setSummary] = useState<CheckoutSummary | null>(null);
  const [paymentConfig, setPaymentConfig] = useState<PaymentMethodsResponse | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
        couponCode: appliedCouponInput || undefined,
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

  return (
    <div className="sf-container py-10 px-4 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="mb-8 pb-5 border-b" style={{ borderColor: 'var(--sf-border)' }}>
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
                      </div>
                      <span className="text-xs" style={{ color: 'var(--sf-text-muted)' }}>
                        Estimated delivery: 3–5 business days
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold" style={{ color: 'var(--sf-text)' }}>
                      {summary?.shippingFee === 0 ? 'FREE' : formatPrice(summary?.shippingFee || 49, currency)}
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
                          Express Air Shipping
                        </span>
                      </div>
                      <span className="text-xs" style={{ color: 'var(--sf-text-muted)' }}>
                        Estimated delivery: 1–2 business days
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold" style={{ color: 'var(--sf-text)' }}>
                      {formatPrice(89, currency)}
                    </span>
                  </div>
                </label>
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
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-[#003087]">Pay<span className="text-[#0079C1]">Pal</span></span>
                          <span className="text-sm font-bold" style={{ color: 'var(--sf-text)' }}>
                            PayPal / International Cards
                          </span>
                          {(paymentConfig?.primaryGateway === 'PAYPAL' || paymentConfig?.gateways?.paypal?.isPrimary) && (
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-800">
                              Primary Driver
                            </span>
                          )}
                        </div>
                        <p className="text-xs mt-1" style={{ color: 'var(--sf-text-muted)' }}>
                          Fast, secure global payment via PayPal Wallet, Pay in 4 (BNPL), and Credit/Debit Cards.
                        </p>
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
                      <div>
                        <div className="flex items-center gap-2">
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
                        <p className="text-xs mt-1" style={{ color: 'var(--sf-text-muted)' }}>
                          Instant, secure payments via Google Pay, PhonePe, Paytm, Debit/Credit Card.
                        </p>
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
                        <Image src={item.image} alt={item.name} fill className="object-cover" />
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

              {/* Coupon Form */}
              <div className="pt-2">
                {appliedCouponInput ? (
                  <div
                    className="flex items-center justify-between p-3 rounded-xl text-xs font-semibold"
                    style={{
                      backgroundColor: 'rgba(16, 185, 129, 0.1)',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      color: '#059669',
                    }}
                  >
                    <span>Coupon &quot;{appliedCouponInput}&quot; applied</span>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-red-500 hover:underline font-bold"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="Promo / Coupon code"
                      className="flex-1 px-3 py-2 text-xs rounded-xl outline-none"
                      style={{
                        backgroundColor: 'var(--sf-surface-alt)',
                        border: '1px solid var(--sf-border)',
                        color: 'var(--sf-text)',
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="px-4 py-2 text-xs font-bold rounded-xl transition"
                      style={{
                        backgroundColor: 'var(--sf-primary)',
                        color: '#fff',
                      }}
                    >
                      Apply
                    </button>
                  </div>
                )}
              </div>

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

                {/* COD Handling Fee (when COD is selected) */}
                {paymentMethod === 'COD' && (
                  <div className="flex justify-between items-center" style={{ color: 'var(--sf-text-muted)' }}>
                    <span className="flex items-center gap-1 text-amber-700 font-medium">
                      <Banknote size={13} /> COD Handling Fee
                    </span>
                    <span className="font-bold text-amber-700">
                      {isCodEligible ? (
                        formatPrice(summary?.codFee ?? codFee, currency)
                      ) : (
                        <span className="text-[10px] text-amber-600 font-normal">Requires min {formatPrice(codMinLimit, currency)}</span>
                      )}
                    </span>
                  </div>
                )}

                {/* GST / Taxes */}
                <div className="flex justify-between" style={{ color: 'var(--sf-text-muted)' }}>
                  <span>Estimated Tax (GST {summary?.taxRate || 18}%)</span>
                  <span className="font-semibold" style={{ color: 'var(--sf-text)' }}>
                    {formatPrice(summary?.taxAmount ?? 0, currency)}
                  </span>
                </div>

                {/* Discount */}
                {(summary?.discountSavings ?? 0) > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Discount Savings</span>
                    <span>−{formatPrice(summary?.discountSavings || 0, currency)}</span>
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
