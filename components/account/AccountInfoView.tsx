'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { User, Mail, Phone, Lock, Bell, LogIn } from 'lucide-react';
import type { ThemeConfig } from '@/lib/api/types';
import { useToast } from '@/context/ToastContext';
import {
  getCustomerProfile,
  updateCustomerProfile,
  type CustomerProfile,
} from '@/lib/api/customer';

interface Props {
  theme: ThemeConfig;
}

export default function AccountInfoView({}: Props) {
  const { show } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [marketingEmails, setMarketingEmails] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    getCustomerProfile().then((profile) => {
      if (profile) {
        setCustomer(profile);
        setName(profile.name || '');
        setEmail(profile.email || '');
        setPhone(profile.phone || '');
        setMarketingEmails(Boolean(profile.acceptsMarketing));
      }
      setLoading(false);
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateCustomerProfile({
        name: name.trim(),
        phone: phone.trim(),
        acceptsMarketing: marketingEmails,
        ...(newPassword ? { currentPassword, newPassword } : {}),
      });
      setCustomer(res.customer);
      setCurrentPassword('');
      setNewPassword('');
      show(res.message || 'Account information updated successfully!', 'success');
    } catch (err: any) {
      show(err?.message || 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-8 text-sm" style={{ color: 'var(--sf-text-muted)' }}>
        Loading profile...
      </div>
    );
  }

  if (!customer) {
    return (
      <div
        className="p-8 rounded-2xl border space-y-4"
        style={{ backgroundColor: 'var(--sf-surface)', borderColor: 'var(--sf-border)' }}
      >
        <h2 className="text-lg font-bold" style={{ color: 'var(--sf-text)' }}>
          Sign in to view your profile
        </h2>
        <p className="text-sm" style={{ color: 'var(--sf-text-muted)' }}>
          Please sign in with your customer account to view and edit personal information.
        </p>
        <Link href="/auth/login" className="sf-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold">
          <LogIn size={16} /> Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1
          className="text-2xl sm:text-3xl font-bold tracking-tight"
          style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}
        >
          Personal Information
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--sf-text-muted)' }}>
          Manage your personal profile, contact information, and preferences.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div
          className="p-6 rounded-2xl border space-y-5"
          style={{
            backgroundColor: 'var(--sf-surface)',
            borderColor: 'var(--sf-border)',
          }}
        >
          <h2 className="text-base font-bold flex items-center gap-2" style={{ color: 'var(--sf-text)' }}>
            <User size={18} style={{ color: 'var(--sf-primary)' }} />
            Profile Details
          </h2>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--sf-text-muted)' }}>
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none border transition-colors"
              style={{
                backgroundColor: 'var(--sf-bg)',
                borderColor: 'var(--sf-border)',
                color: 'var(--sf-text)',
              }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--sf-text-muted)' }}>
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  disabled
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none border opacity-75"
                  style={{
                    backgroundColor: 'var(--sf-bg)',
                    borderColor: 'var(--sf-border)',
                    color: 'var(--sf-text)',
                  }}
                />
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--sf-text-muted)' }} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--sf-text-muted)' }}>
                Phone Number
              </label>
              <div className="relative">
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none border transition-colors"
                  style={{
                    backgroundColor: 'var(--sf-bg)',
                    borderColor: 'var(--sf-border)',
                    color: 'var(--sf-text)',
                  }}
                />
                <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--sf-text-muted)' }} />
              </div>
            </div>
          </div>
        </div>

        <div
          className="p-6 rounded-2xl border space-y-4"
          style={{
            backgroundColor: 'var(--sf-surface)',
            borderColor: 'var(--sf-border)',
          }}
        >
          <h2 className="text-base font-bold flex items-center gap-2" style={{ color: 'var(--sf-text)' }}>
            <Lock size={18} style={{ color: 'var(--sf-primary)' }} />
            Change Password
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--sf-text-muted)' }}>
                Current Password
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Required to set new password"
                className="w-full px-4 py-2.5 rounded-xl text-sm outline-none border"
                style={{
                  backgroundColor: 'var(--sf-bg)',
                  borderColor: 'var(--sf-border)',
                  color: 'var(--sf-text)',
                }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--sf-text-muted)' }}>
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Leave blank to keep current"
                className="w-full px-4 py-2.5 rounded-xl text-sm outline-none border"
                style={{
                  backgroundColor: 'var(--sf-bg)',
                  borderColor: 'var(--sf-border)',
                  color: 'var(--sf-text)',
                }}
              />
            </div>
          </div>
        </div>

        <div
          className="p-6 rounded-2xl border space-y-4"
          style={{
            backgroundColor: 'var(--sf-surface)',
            borderColor: 'var(--sf-border)',
          }}
        >
          <h2 className="text-base font-bold flex items-center gap-2" style={{ color: 'var(--sf-text)' }}>
            <Bell size={18} style={{ color: 'var(--sf-primary)' }} />
            Communication Preferences
          </h2>

          <label
            className="flex items-center justify-between p-3 rounded-xl border cursor-pointer hover:opacity-90"
            style={{ backgroundColor: 'var(--sf-bg)', borderColor: 'var(--sf-border)' }}
          >
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--sf-text)' }}>
                Marketing &amp; Promotions
              </p>
              <p className="text-xs" style={{ color: 'var(--sf-text-muted)' }}>
                Receive email updates on new drops and store promotions.
              </p>
            </div>
            <input
              type="checkbox"
              checked={marketingEmails}
              onChange={(e) => setMarketingEmails(e.target.checked)}
              className="w-4 h-4 rounded"
            />
          </label>
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={saving} className="sf-btn-primary px-8 py-3 text-sm font-semibold">
            {saving ? 'Saving Changes...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
