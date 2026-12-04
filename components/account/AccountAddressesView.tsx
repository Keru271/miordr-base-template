'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { MapPin, Plus, Trash2, CheckCircle2, X, LogIn } from 'lucide-react';
import type { ThemeConfig } from '@/lib/api/types';
import { useToast } from '@/context/ToastContext';
import {
  getCustomerAddresses,
  addCustomerAddress,
  deleteCustomerAddress,
  setDefaultCustomerAddress,
  type CustomerAddress,
} from '@/lib/api/customer';

export default function AccountAddressesView({}: { theme: ThemeConfig }) {
  const { show } = useToast();
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formName, setFormName] = useState('');
  const [formStreet, setFormStreet] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formState, setFormState] = useState('');
  const [formZip, setFormZip] = useState('');
  const [formCountry, setFormCountry] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [isDefault, setIsDefault] = useState(false);

  useEffect(() => {
    getCustomerAddresses().then((res) => {
      if (!res) {
        setUnauthorized(true);
      } else {
        setAddresses(res.addresses || []);
      }
      setLoading(false);
    });
  }, []);

  const handleDelete = async (id: string) => {
    try {
      const res = await deleteCustomerAddress(id);
      setAddresses(res.addresses || []);
      show('Address deleted successfully.', 'info');
    } catch (err: any) {
      show(err?.message || 'Failed to delete address.', 'error');
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      const res = await setDefaultCustomerAddress(id);
      setAddresses(res.addresses || []);
      show('Default shipping address updated.', 'success');
    } catch (err: any) {
      show(err?.message || 'Failed to update default address.', 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formStreet.trim() || !formCity.trim()) return;
    setSaving(true);
    try {
      const res = await addCustomerAddress({
        label: formName.trim() || 'HOME',
        name: formName.trim() || undefined,
        street: formStreet.trim(),
        city: formCity.trim(),
        state: formState.trim(),
        zip: formZip.trim(),
        country: formCountry.trim() || 'United States',
        phone: formPhone.trim() || undefined,
        isDefault: isDefault || addresses.length === 0,
      });
      setAddresses(res.addresses || []);
      setShowModal(false);
      show('New delivery address saved!', 'success');
      setFormName('');
      setFormStreet('');
      setFormCity('');
      setFormState('');
      setFormZip('');
      setFormCountry('');
      setFormPhone('');
      setIsDefault(false);
    } catch (err: any) {
      show(err?.message || 'Failed to save address.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-8 text-sm" style={{ color: 'var(--sf-text-muted)' }}>
        Loading addresses...
      </div>
    );
  }

  if (unauthorized) {
    return (
      <div className="p-8 rounded-2xl border space-y-4" style={{ backgroundColor: 'var(--sf-surface)', borderColor: 'var(--sf-border)' }}>
        <h2 className="text-lg font-bold" style={{ color: 'var(--sf-text)' }}>Sign in to manage addresses</h2>
        <p className="text-sm" style={{ color: 'var(--sf-text-muted)' }}>
          Please sign in to view or add saved shipping addresses.
        </p>
        <Link href="/auth/login" className="sf-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold">
          <LogIn size={16} /> Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl sm:text-3xl font-bold tracking-tight"
            style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}
          >
            My Addresses
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--sf-text-muted)' }}>
            Manage delivery locations and default shipping destinations.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="sf-btn-primary px-4 py-2.5 text-xs font-semibold shrink-0"
        >
          <Plus size={16} /> Add New Address
        </button>
      </div>

      {addresses.length === 0 ? (
        <div className="p-10 text-center rounded-2xl border space-y-3" style={{ backgroundColor: 'var(--sf-surface)', borderColor: 'var(--sf-border)' }}>
          <MapPin size={28} className="mx-auto" style={{ color: 'var(--sf-text-muted)' }} />
          <p className="text-sm" style={{ color: 'var(--sf-text-muted)' }}>
            No saved addresses yet. Add a delivery address to speed up checkout.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="p-6 rounded-2xl border flex flex-col justify-between transition-shadow hover:shadow-md relative"
              style={{
                backgroundColor: 'var(--sf-surface)',
                borderColor: addr.isDefault ? 'var(--sf-primary)' : 'var(--sf-border)',
              }}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-bold text-sm flex items-center gap-2" style={{ color: 'var(--sf-text)' }}>
                    <MapPin size={16} style={{ color: 'var(--sf-primary)' }} />
                    {addr.name || addr.label}
                  </span>
                  {addr.isDefault && (
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--sf-primary) 15%, transparent)',
                        color: 'var(--sf-primary)',
                      }}
                    >
                      Default
                    </span>
                  )}
                </div>

                <div className="text-xs space-y-1 leading-relaxed" style={{ color: 'var(--sf-text-muted)' }}>
                  <p>{addr.street}</p>
                  <p>
                    {addr.city}
                    {addr.state ? `, ${addr.state}` : ''} {addr.zip}
                  </p>
                  <p>{addr.country}</p>
                  {addr.phone && <p className="pt-1 font-medium">Tel: {addr.phone}</p>}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 mt-4 border-t" style={{ borderColor: 'var(--sf-border)' }}>
                <div>
                  {!addr.isDefault && (
                    <button
                      onClick={() => void handleSetDefault(addr.id)}
                      className="text-xs font-semibold hover:underline flex items-center gap-1"
                      style={{ color: 'var(--sf-primary)' }}
                    >
                      <CheckCircle2 size={13} /> Set Default
                    </button>
                  )}
                </div>

                <button
                  onClick={() => void handleDelete(addr.id)}
                  className="text-xs font-semibold text-rose-500 hover:text-rose-600 flex items-center gap-1"
                >
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div
            className="w-full max-w-md rounded-2xl border p-6 space-y-4 shadow-2xl"
            style={{ backgroundColor: 'var(--sf-bg)', borderColor: 'var(--sf-border)' }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg" style={{ color: 'var(--sf-text)' }}>
                Add Delivery Address
              </h2>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-slate-900/10">
                <X size={18} style={{ color: 'var(--sf-text-muted)' }} />
              </button>
            </div>

            <form onSubmit={handleAddAddress} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--sf-text-muted)' }}>
                  Label / Recipient Name
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-sm border outline-none"
                  style={{
                    backgroundColor: 'var(--sf-surface)',
                    borderColor: 'var(--sf-border)',
                    color: 'var(--sf-text)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--sf-text-muted)' }}>
                  Street Address
                </label>
                <input
                  type="text"
                  required
                  value={formStreet}
                  onChange={(e) => setFormStreet(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-sm border outline-none"
                  style={{
                    backgroundColor: 'var(--sf-surface)',
                    borderColor: 'var(--sf-border)',
                    color: 'var(--sf-text)',
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--sf-text-muted)' }}>
                    City
                  </label>
                  <input
                    type="text"
                    required
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl text-sm border outline-none"
                    style={{
                      backgroundColor: 'var(--sf-surface)',
                      borderColor: 'var(--sf-border)',
                      color: 'var(--sf-text)',
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--sf-text-muted)' }}>
                    State / Region
                  </label>
                  <input
                    type="text"
                    value={formState}
                    onChange={(e) => setFormState(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl text-sm border outline-none"
                    style={{
                      backgroundColor: 'var(--sf-surface)',
                      borderColor: 'var(--sf-border)',
                      color: 'var(--sf-text)',
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--sf-text-muted)' }}>
                    Postal Code
                  </label>
                  <input
                    type="text"
                    required
                    value={formZip}
                    onChange={(e) => setFormZip(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl text-sm border outline-none"
                    style={{
                      backgroundColor: 'var(--sf-surface)',
                      borderColor: 'var(--sf-border)',
                      color: 'var(--sf-text)',
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--sf-text-muted)' }}>
                    Country
                  </label>
                  <input
                    type="text"
                    required
                    value={formCountry}
                    onChange={(e) => setFormCountry(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl text-sm border outline-none"
                    style={{
                      backgroundColor: 'var(--sf-surface)',
                      borderColor: 'var(--sf-border)',
                      color: 'var(--sf-text)',
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--sf-text-muted)' }}>
                  Phone
                </label>
                <input
                  type="tel"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-sm border outline-none"
                  style={{
                    backgroundColor: 'var(--sf-surface)',
                    borderColor: 'var(--sf-border)',
                    color: 'var(--sf-text)',
                  }}
                />
              </div>

              <label className="flex items-center gap-2 pt-1 text-xs cursor-pointer font-medium" style={{ color: 'var(--sf-text)' }}>
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="rounded"
                />
                Set as default shipping address
              </label>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg hover:opacity-75"
                  style={{ color: 'var(--sf-text-muted)' }}
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="sf-btn-primary px-5 py-2 text-xs font-semibold">
                  {saving ? 'Saving...' : 'Save Address'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
