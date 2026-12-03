'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { User, Package, MapPin, Heart, LogIn } from 'lucide-react';
import type { ThemeConfig } from '@/lib/api/types';
import { getCustomerProfile, type CustomerProfile } from '@/lib/api/customer';

export default function AccountView({ theme }: { theme: ThemeConfig }) {
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCustomerProfile().then((profile) => {
      setCustomer(profile);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="sf-container py-10 text-sm" style={{ color: 'var(--sf-text-muted)' }}>
        Loading account...
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="sf-container py-10">
        <div
          className="p-8 rounded-2xl border max-w-lg space-y-4"
          style={{ backgroundColor: 'var(--sf-surface)', borderColor: 'var(--sf-border)' }}
        >
          <h1 className="text-2xl font-bold" style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}>
            Sign in to {theme.storeName || 'your account'}
          </h1>
          <p className="text-sm" style={{ color: 'var(--sf-text-muted)' }}>
            View your orders, manage saved addresses, and update your profile.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/auth/login" className="sf-btn-primary px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2">
              <LogIn size={16} /> Sign In
            </Link>
            <Link
              href="/auth/signup"
              className="px-5 py-2.5 text-sm font-semibold rounded-lg border"
              style={{ borderColor: 'var(--sf-border)', color: 'var(--sf-text)' }}
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="sf-container py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}>
          Welcome back, {customer.name}
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--sf-text-muted)' }}>
          {customer.email} · {customer.totalOrders} {customer.totalOrders === 1 ? 'order' : 'orders'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
        <Link href="/account/info" className="flex items-center gap-3 p-5 rounded-xl transition-shadow hover:shadow-md" style={{ backgroundColor: 'var(--sf-surface)', border: '1px solid var(--sf-border)' }}>
          <User size={20} style={{ color: 'var(--sf-primary)' }} />
          <span className="font-medium" style={{ color: 'var(--sf-text)' }}>Profile</span>
        </Link>
        <Link href="/account/orders" className="flex items-center gap-3 p-5 rounded-xl transition-shadow hover:shadow-md" style={{ backgroundColor: 'var(--sf-surface)', border: '1px solid var(--sf-border)' }}>
          <Package size={20} style={{ color: 'var(--sf-primary)' }} />
          <span className="font-medium" style={{ color: 'var(--sf-text)' }}>Orders ({customer.totalOrders})</span>
        </Link>
        <Link href="/account/addresses" className="flex items-center gap-3 p-5 rounded-xl transition-shadow hover:shadow-md" style={{ backgroundColor: 'var(--sf-surface)', border: '1px solid var(--sf-border)' }}>
          <MapPin size={20} style={{ color: 'var(--sf-primary)' }} />
          <span className="font-medium" style={{ color: 'var(--sf-text)' }}>Addresses ({customer.addresses?.length || 0})</span>
        </Link>
        <Link href="/account/wishlist" className="flex items-center gap-3 p-5 rounded-xl transition-shadow hover:shadow-md" style={{ backgroundColor: 'var(--sf-surface)', border: '1px solid var(--sf-border)' }}>
          <Heart size={20} style={{ color: 'var(--sf-primary)' }} />
          <span className="font-medium" style={{ color: 'var(--sf-text)' }}>Wishlist</span>
        </Link>
      </div>
    </div>
  );
}
