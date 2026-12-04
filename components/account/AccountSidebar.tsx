'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  User,
  Package,
  MapPin,
  Heart,
  Wallet,
  LogOut,
  LogIn,
  ChevronRight,
} from 'lucide-react';
import type { ThemeConfig } from '@/lib/api/types';
import { useWishlist } from '@/context/WishlistContext';
import { getCustomerProfile, logoutCustomer, type CustomerProfile } from '@/lib/api/customer';

interface Props {
  theme: ThemeConfig;
}

export default function AccountSidebar({}: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const { wishlist } = useWishlist();
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    getCustomerProfile().then((profile) => {
      if (active) {
        setCustomer(profile);
        setLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, [pathname]);

  const handleLogout = async () => {
    await logoutCustomer();
    setCustomer(null);
    router.push('/auth/login');
    router.refresh();
  };

  const initials = customer?.name
    ? customer.name
        .split(/\s+/)
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'GU';

  const navItems = [
    {
      label: 'Personal Info',
      href: '/account/info',
      icon: User,
      active: pathname === '/account' || pathname === '/account/info',
    },
    {
      label: 'My Orders',
      href: '/account/orders',
      icon: Package,
      active: pathname.startsWith('/account/orders'),
    },
    {
      label: 'My Addresses',
      href: '/account/addresses',
      icon: MapPin,
      active: pathname === '/account/addresses',
    },
    {
      label: 'Wishlist',
      href: '/account/wishlist',
      icon: Heart,
      active: pathname === '/account/wishlist',
      badge: wishlist.length > 0 ? wishlist.length : undefined,
    },
    {
      label: 'Gift Cards & Spend',
      href: '/account/wallet',
      icon: Wallet,
      active: pathname === '/account/wallet',
    },
  ];

  return (
    <aside className="w-full lg:w-64 shrink-0">
      <div
        className="p-5 rounded-2xl mb-4 flex items-center gap-3.5 border"
        style={{
          backgroundColor: 'var(--sf-surface)',
          borderColor: 'var(--sf-border)',
        }}
      >
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-base shrink-0 shadow-sm"
          style={{
            backgroundColor: 'var(--sf-primary)',
            color: 'var(--sf-text-inverse)',
          }}
        >
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          {!loaded ? (
            <p className="text-xs" style={{ color: 'var(--sf-text-muted)' }}>
              Loading account...
            </p>
          ) : customer ? (
            <>
              <h3
                className="text-sm font-bold truncate"
                style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}
              >
                {customer.name}
              </h3>
              <p className="text-xs truncate" style={{ color: 'var(--sf-text-muted)' }}>
                {customer.email}
              </p>
              {customer.group && (
                <span
                  className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--sf-primary) 12%, transparent)',
                    color: 'var(--sf-primary)',
                  }}
                >
                  {customer.group}
                </span>
              )}
            </>
          ) : (
            <>
              <h3 className="text-sm font-bold" style={{ color: 'var(--sf-text)' }}>
                Guest Session
              </h3>
              <Link href="/auth/login" className="text-xs font-semibold hover:underline" style={{ color: 'var(--sf-primary)' }}>
                Sign In →
              </Link>
            </>
          )}
        </div>
      </div>

      <nav
        className="rounded-2xl border overflow-hidden divide-y"
        style={{
          backgroundColor: 'var(--sf-surface)',
          borderColor: 'var(--sf-border)',
        }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center justify-between px-4 py-3.5 text-sm font-medium transition-colors hover:opacity-80"
              style={{
                backgroundColor: item.active
                  ? 'color-mix(in srgb, var(--sf-primary) 10%, transparent)'
                  : 'transparent',
                color: item.active ? 'var(--sf-primary)' : 'var(--sf-text)',
                borderColor: 'var(--sf-border)',
              }}
            >
              <div className="flex items-center gap-3">
                <Icon size={17} />
                <span>{item.label}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {item.badge !== undefined && (
                  <span
                    className="text-[11px] font-bold px-2 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: 'var(--sf-primary)' }}
                  >
                    {item.badge}
                  </span>
                )}
                <ChevronRight size={14} style={{ color: 'var(--sf-text-muted)' }} />
              </div>
            </Link>
          );
        })}

        {customer ? (
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center gap-3 px-4 py-3.5 text-sm font-medium text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <LogOut size={17} />
            <span>Sign Out</span>
          </button>
        ) : (
          <Link
            href="/auth/login"
            className="flex items-center gap-3 px-4 py-3.5 text-sm font-medium"
            style={{ color: 'var(--sf-primary)' }}
          >
            <LogIn size={17} />
            <span>Sign In</span>
          </Link>
        )}
      </nav>
    </aside>
  );
}
