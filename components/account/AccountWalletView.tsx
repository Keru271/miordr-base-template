'use client';

import React, { useEffect, useState } from 'react';
import { Wallet, Gift, CheckCircle2 } from 'lucide-react';
import type { ThemeConfig } from '@/lib/api/types';
import { useToast } from '@/context/ToastContext';
import { formatPrice } from '@/lib/currency';
import {
  checkGiftCardBalance,
  getCustomerProfile,
  type CustomerProfile,
  type GiftCardLookupResult,
} from '@/lib/api/customer';

export default function AccountWalletView({ theme }: { theme: ThemeConfig }) {
  const { show } = useToast();
  const currency = theme.currency || 'USD';
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [voucherCode, setVoucherCode] = useState('');
  const [checking, setChecking] = useState(false);
  const [cardResult, setCardResult] = useState<GiftCardLookupResult | null>(null);

  useEffect(() => {
    getCustomerProfile().then((profile) => {
      if (profile) setCustomer(profile);
    });
  }, []);

  const handleCheckCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherCode.trim()) return;

    setChecking(true);
    setCardResult(null);
    try {
      const res = await checkGiftCardBalance(voucherCode.trim());
      setCardResult(res);
      show('Gift card balance retrieved.', 'success');
    } catch (err: any) {
      show(err?.message || 'Gift card not found.', 'error');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1
          className="text-2xl sm:text-3xl font-bold tracking-tight"
          style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}
        >
          Gift Cards &amp; Account Summary
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--sf-text-muted)' }}>
          Check real gift card balances and review your lifetime order spend.
        </p>
      </div>

      <div
        className="p-8 rounded-3xl border relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-sm"
        style={{
          background: `linear-gradient(135deg,
            var(--sf-surface) 0%,
            color-mix(in srgb, var(--sf-primary) 12%, var(--sf-surface)) 100%)`,
          borderColor: 'var(--sf-border)',
        }}
      >
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl text-white" style={{ backgroundColor: 'var(--sf-primary)' }}>
              <Wallet size={20} />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--sf-text-muted)' }}>
              Total Lifetime Spend
            </span>
          </div>

          <div
            className="text-4xl sm:text-5xl font-extrabold tracking-tight"
            style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}
          >
            {formatPrice(customer?.totalSpent ?? 0, currency)}
          </div>

          <p className="text-xs pt-1" style={{ color: 'var(--sf-text-muted)' }}>
            {customer
              ? `${customer.totalOrders} ${customer.totalOrders === 1 ? 'order' : 'orders'}`
              : 'Sign in to view your lifetime order spend'}
          </p>
        </div>

        <div
          className="p-4 rounded-2xl border max-w-sm w-full"
          style={{
            backgroundColor: 'var(--sf-bg)',
            borderColor: 'var(--sf-border)',
          }}
        >
          <div className="flex items-center gap-2 mb-2">
            <Gift size={16} style={{ color: 'var(--sf-primary)' }} />
            <span className="text-xs font-bold" style={{ color: 'var(--sf-text)' }}>
              Check Gift Card Balance
            </span>
          </div>

          <form onSubmit={handleCheckCard} className="flex gap-2">
            <input
              type="text"
              placeholder="Enter gift card code"
              value={voucherCode}
              onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
              className="flex-1 px-3 py-2 rounded-xl text-xs font-mono border outline-none uppercase"
              style={{
                backgroundColor: 'var(--sf-surface)',
                borderColor: 'var(--sf-border)',
                color: 'var(--sf-text)',
              }}
            />
            <button
              type="submit"
              disabled={checking || !voucherCode.trim()}
              className="sf-btn-primary px-4 py-2 text-xs font-semibold"
            >
              {checking ? 'Checking...' : 'Check'}
            </button>
          </form>

          {cardResult?.valid && (
            <div className="mt-3 pt-3 border-t text-xs flex items-center justify-between" style={{ borderColor: 'var(--sf-border)' }}>
              <span className="inline-flex items-center gap-1 font-medium" style={{ color: 'var(--sf-success)' }}>
                <CheckCircle2 size={14} /> {cardResult.maskedCode || voucherCode}
              </span>
              <span className="font-bold">
                {formatPrice(Number(cardResult.balance ?? 0), cardResult.currency || currency)}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
