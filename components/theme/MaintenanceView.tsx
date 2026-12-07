import React from 'react';
import { Wrench, Clock, Mail } from 'lucide-react';
import type { ThemeConfig } from '@/lib/api/types';

export default function MaintenanceView({ theme }: { theme: ThemeConfig }) {
  const title = theme.maintenanceTitle || "We'll Be Right Back";
  const message =
    theme.maintenanceMessage ||
    'Our store is currently undergoing scheduled maintenance. Please check back shortly.';

  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center px-6 py-16"
      style={{ backgroundColor: 'var(--sf-bg)', color: 'var(--sf-text)' }}
    >
      <div
        className="w-full max-w-lg rounded-2xl border p-8 sm:p-10 text-center space-y-6 shadow-sm"
        style={{ backgroundColor: 'var(--sf-surface)', borderColor: 'var(--sf-border)' }}
      >
        {theme.logo ? (
          <img
            src={theme.logo}
            alt={theme.storeName}
            className="max-h-10 max-w-[160px] w-auto object-contain mx-auto"
          />
        ) : (
          <span
            className="text-xl font-bold block"
            style={{ fontFamily: 'var(--sf-heading-font)', color: 'var(--sf-text)' }}
          >
            {theme.storeName}
          </span>
        )}

        <div
          className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--sf-primary) 12%, transparent)',
            color: 'var(--sf-primary)',
          }}
        >
          <Wrench size={26} />
        </div>

        <div className="space-y-3">
          <h1
            className="text-3xl font-bold tracking-tight"
            style={{ fontFamily: 'var(--sf-heading-font)', color: 'var(--sf-text)' }}
          >
            {title}
          </h1>
          <p className="text-base leading-relaxed" style={{ color: 'var(--sf-text-muted)' }}>
            {message}
          </p>
        </div>

        {theme.maintenanceExpectedReturn && (
          <div
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border"
            style={{
              backgroundColor: 'var(--sf-bg)',
              borderColor: 'var(--sf-border)',
              color: 'var(--sf-text-muted)',
            }}
          >
            <Clock size={14} style={{ color: 'var(--sf-primary)' }} />
            <span>Expected return: {theme.maintenanceExpectedReturn}</span>
          </div>
        )}

        {theme.contactEmail && (
          <div className="pt-4 border-t text-xs" style={{ borderColor: 'var(--sf-border)', color: 'var(--sf-text-muted)' }}>
            <a
              href={`mailto:${theme.contactEmail}`}
              className="inline-flex items-center gap-1.5 font-medium hover:underline"
              style={{ color: 'var(--sf-primary)' }}
            >
              <Mail size={13} />
              <span>{theme.contactEmail}</span>
            </a>
          </div>
        )}
      </div>
    </main>
  );
}
