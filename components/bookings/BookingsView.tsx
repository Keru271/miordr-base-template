'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Calendar, Clock, CheckCircle2, ArrowRight, Sparkles } from 'lucide-react';
import { createStorefrontBooking, type StorefrontBooking } from '@/lib/api/bookings';
import { useTheme } from '@/components/shared/ThemeProvider';
import type { Product } from '@/lib/api/types';

interface Props {
  services?: Product[];
}

const DEFAULT_SERVICES = [
  { id: 'service-consultation', label: '1-on-1 Product Consultation' },
  { id: 'custom-fitting', label: 'Custom Sizing & Fitting Session' },
  { id: 'repair-maintenance', label: 'Product Care & Maintenance' },
];

export default function BookingsView({ services = [] }: Props) {
  const { theme } = useTheme();
  const [productId, setProductId] = useState(
    services[0]?.slug || services[0]?.id || DEFAULT_SERVICES[0].id
  );
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [durationMin, setDurationMin] = useState(60);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<StorefrontBooking | null>(null);

  const serviceOptions =
    services.length > 0
      ? [
          ...services.slice(0, 12).map((p) => ({
            id: p.slug || p.id,
            label: p.name || 'Store Service',
          })),
          ...DEFAULT_SERVICES,
        ]
      : DEFAULT_SERVICES;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const booking = await createStorefrontBooking({
        productId,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        scheduledAt: new Date(scheduledAt).toISOString(),
        durationMin,
      });
      setConfirmed(booking);
      setCustomerName('');
      setCustomerEmail('');
      setScheduledAt('');
    } catch (err: any) {
      setError(err?.message || 'Unable to confirm your booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="sf-container py-12 max-w-3xl mx-auto px-4">
      <div className="text-center mb-8 space-y-2">
        <span
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
          style={{ backgroundColor: 'var(--sf-surface-alt)', color: 'var(--sf-primary)' }}
        >
          <Sparkles size={13} /> Service Appointments
        </span>
        <h1
          className="text-3xl font-bold tracking-tight"
          style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}
        >
          Book a Service Session
        </h1>
        <p className="text-sm max-w-xl mx-auto" style={{ color: 'var(--sf-text-muted)' }}>
          Schedule a consultation, custom fitting, or care appointment directly with our team.
        </p>
      </div>

      {theme.serviceBookingsEnabled === false ? (
        <div
          className="rounded-2xl p-8 text-center space-y-4 border"
          style={{ backgroundColor: 'var(--sf-surface)', borderColor: 'var(--sf-border)' }}
        >
          <h2 className="text-xl font-bold" style={{ color: 'var(--sf-text)' }}>
            Service Bookings Unavailable
          </h2>
          <p className="text-sm" style={{ color: 'var(--sf-text-muted)' }}>
            Online service appointment booking is currently disabled by this store.
          </p>
          <Link href="/products" className="sf-btn-primary px-5 py-2.5 rounded-xl inline-flex items-center gap-1.5 text-sm font-semibold">
            Browse Products <ArrowRight size={15} />
          </Link>
        </div>
      ) : confirmed ? (
        <div
          className="rounded-2xl p-8 text-center space-y-4 border"
          style={{ backgroundColor: 'var(--sf-surface)', borderColor: 'var(--sf-border)' }}
        >
          <div
            className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
            style={{ backgroundColor: 'var(--sf-surface-alt)', color: 'var(--sf-primary)' }}
          >
            <CheckCircle2 size={30} />
          </div>
          <h2 className="text-xl font-bold" style={{ color: 'var(--sf-text)' }}>
            Booking Confirmed
          </h2>
          <p className="text-sm" style={{ color: 'var(--sf-text-muted)' }}>
            Thank you, <strong>{confirmed.customerName}</strong>. Your appointment for{' '}
            <strong>{confirmed.productId}</strong> is scheduled for{' '}
            <strong>{new Date(confirmed.scheduledAt).toLocaleString()}</strong> ({confirmed.durationMin} min).
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setConfirmed(null)}
              className="sf-btn-primary px-5 py-2.5 rounded-xl text-sm font-semibold"
            >
              Book Another Session
            </button>
            <Link
              href="/products"
              className="px-5 py-2.5 rounded-xl text-sm font-semibold border inline-flex items-center gap-1.5"
              style={{ borderColor: 'var(--sf-border)', color: 'var(--sf-text)' }}
            >
              Browse Products <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl p-6 sm:p-8 border space-y-5"
          style={{ backgroundColor: 'var(--sf-surface)', borderColor: 'var(--sf-border)' }}
        >
          {error && (
            <div className="px-4 py-3 rounded-xl text-xs font-semibold border border-rose-500/30 bg-rose-500/10 text-rose-500">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-xs font-semibold" style={{ color: 'var(--sf-text)' }}>
                Select Service
              </label>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none"
                style={{
                  borderColor: 'var(--sf-border)',
                  backgroundColor: 'var(--sf-bg)',
                  color: 'var(--sf-text)',
                }}
              >
                {serviceOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold" style={{ color: 'var(--sf-text)' }}>
                Your Name *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none"
                style={{
                  borderColor: 'var(--sf-border)',
                  backgroundColor: 'var(--sf-bg)',
                  color: 'var(--sf-text)',
                }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold" style={{ color: 'var(--sf-text)' }}>
                Email Address *
              </label>
              <input
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="jane@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none"
                style={{
                  borderColor: 'var(--sf-border)',
                  backgroundColor: 'var(--sf-bg)',
                  color: 'var(--sf-text)',
                }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--sf-text)' }}>
                <Calendar size={13} /> Preferred Date &amp; Time *
              </label>
              <input
                type="datetime-local"
                required
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none"
                style={{
                  borderColor: 'var(--sf-border)',
                  backgroundColor: 'var(--sf-bg)',
                  color: 'var(--sf-text)',
                }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--sf-text)' }}>
                <Clock size={13} /> Duration
              </label>
              <select
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none"
                style={{
                  borderColor: 'var(--sf-border)',
                  backgroundColor: 'var(--sf-bg)',
                  color: 'var(--sf-text)',
                }}
              >
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
                <option value={90}>90 minutes</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="sf-btn-primary w-full py-3 rounded-xl text-sm font-semibold disabled:opacity-60"
          >
            {submitting ? 'Scheduling...' : 'Confirm Booking'}
          </button>
        </form>
      )}
    </div>
  );
}
