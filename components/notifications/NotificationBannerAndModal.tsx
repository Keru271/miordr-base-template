'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { X, Bell, Sparkles, ArrowRight, Megaphone, Tag, AlertCircle } from 'lucide-react';
import type { ThemeConfig } from '@/lib/api/types';

interface NotificationBannerAndModalProps {
  theme: ThemeConfig;
}

export function NotificationBannerAndModal({ theme }: NotificationBannerAndModalProps) {
  const isEnabled = Boolean(theme?.notificationBannerEnabled);
  const type = (theme?.notificationBannerType || 'MODAL').toUpperCase(); // BANNER | MODAL | BOTH
  const title = theme?.notificationBannerTitle || 'Welcome to our store!';
  const message = theme?.notificationBannerMessage || '';
  const buttonText = theme?.notificationBannerButtonText || '';
  const buttonLink = theme?.notificationBannerButtonLink || '';
  const badge = theme?.notificationBannerBadge || 'Announcement';
  const themeColor = theme?.notificationBannerTheme || 'indigo';

  const [isBannerOpen, setIsBannerOpen] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (!isEnabled) return;

    // Check if modal was already dismissed this session for this specific title
    const storageKey = `omnistore_notif_modal_${encodeURIComponent(title)}`;
    const dismissed = typeof window !== 'undefined' ? sessionStorage.getItem(storageKey) : null;

    if (!dismissed && (type === 'MODAL' || type === 'BOTH')) {
      // Delay opening modal slightly for smooth entrance after page load
      const timer = setTimeout(() => {
        setIsModalOpen(true);
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [isEnabled, type, title]);

  if (!isEnabled) {
    return null;
  }

  const handleCloseModal = () => {
    setIsModalOpen(false);
    const storageKey = `omnistore_notif_modal_${encodeURIComponent(title)}`;
    try {
      sessionStorage.setItem(storageKey, 'true');
    } catch {}
  };

  // Color theme presets
  const getThemeStyles = () => {
    switch (themeColor) {
      case 'emerald':
        return {
          bannerBg: 'bg-emerald-600 text-white',
          bannerBadge: 'bg-emerald-800 text-emerald-100',
          modalBadge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          modalIconBg: 'bg-emerald-100 text-emerald-600',
          modalButton: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200',
          modalBorder: 'border-emerald-200',
        };
      case 'amber':
        return {
          bannerBg: 'bg-amber-600 text-white',
          bannerBadge: 'bg-amber-800 text-amber-100',
          modalBadge: 'bg-amber-50 text-amber-800 border-amber-200',
          modalIconBg: 'bg-amber-100 text-amber-700',
          modalButton: 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-200',
          modalBorder: 'border-amber-200',
        };
      case 'rose':
        return {
          bannerBg: 'bg-rose-600 text-white',
          bannerBadge: 'bg-rose-800 text-rose-100',
          modalBadge: 'bg-rose-50 text-rose-700 border-rose-200',
          modalIconBg: 'bg-rose-100 text-rose-600',
          modalButton: 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-200',
          modalBorder: 'border-rose-200',
        };
      case 'dark':
        return {
          bannerBg: 'bg-slate-900 text-white',
          bannerBadge: 'bg-slate-800 text-slate-200',
          modalBadge: 'bg-slate-100 text-slate-800 border-slate-200',
          modalIconBg: 'bg-slate-100 text-slate-900',
          modalButton: 'bg-slate-900 hover:bg-slate-800 text-white shadow-slate-300',
          modalBorder: 'border-slate-200',
        };
      case 'indigo':
      default:
        return {
          bannerBg: 'bg-indigo-600 text-white',
          bannerBadge: 'bg-indigo-800 text-indigo-100',
          modalBadge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          modalIconBg: 'bg-indigo-100 text-indigo-600',
          modalButton: 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200',
          modalBorder: 'border-indigo-200',
        };
    }
  };

  const styles = getThemeStyles();

  return (
    <>
      {/* 1. TOP NOTIFICATION BANNER */}
      {isBannerOpen && (type === 'BANNER' || type === 'BOTH') && (
        <div
          data-testid="notification-banner"
          className={`relative z-50 px-4 py-2.5 transition-all duration-300 ${styles.bannerBg} text-xs sm:text-sm font-medium shadow-xs`}
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex-1 flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-center">
              {badge && (
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold tracking-wide uppercase ${styles.bannerBadge}`}>
                  {badge}
                </span>
              )}
              <span className="font-semibold">{title}</span>
              {message && <span className="opacity-90 hidden md:inline">— {message}</span>}
              {buttonText && buttonLink && (
                <Link
                  href={buttonLink}
                  className="inline-flex items-center gap-1 underline underline-offset-4 font-bold hover:opacity-85 transition ml-1"
                >
                  <span>{buttonText}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsBannerOpen(false)}
              className="p-1 rounded-md opacity-80 hover:opacity-100 transition shrink-0 cursor-pointer"
              title="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 2. ENTRANCE NOTIFICATION MODAL */}
      {isModalOpen && (type === 'MODAL' || type === 'BOTH') && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="notification-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseModal();
          }}
        >
          <div className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200">
            {/* Close Button */}
            <button
              type="button"
              onClick={handleCloseModal}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition cursor-pointer"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Icon + Badge */}
            <div className="flex items-center gap-3 mb-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${styles.modalIconBg}`}>
                <Megaphone className="w-6 h-6" />
              </div>
              {badge && (
                <span className={`px-3 py-1 rounded-full text-xs font-bold border uppercase tracking-wider ${styles.modalBadge}`}>
                  {badge}
                </span>
              )}
            </div>

            {/* Title & Body */}
            <div className="space-y-2 mb-6">
              <h3 className="text-xl font-black text-slate-900 tracking-tight leading-snug">
                {title}
              </h3>
              {message && (
                <p className="text-sm text-slate-600 leading-relaxed">
                  {message}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
              {buttonText && buttonLink ? (
                <Link
                  href={buttonLink}
                  onClick={handleCloseModal}
                  className={`w-full sm:flex-1 py-3 px-5 rounded-2xl font-bold text-sm text-center shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${styles.modalButton}`}
                >
                  <span>{buttonText}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : null}
              <button
                type="button"
                onClick={handleCloseModal}
                className="w-full sm:w-auto py-3 px-5 rounded-2xl font-bold text-sm text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
export default NotificationBannerAndModal;
