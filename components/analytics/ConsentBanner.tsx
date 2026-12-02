'use client';

import React from 'react';
import { useStorefrontAnalytics } from './AnalyticsProvider';

export function ConsentBanner() {
  const { consent, acceptConsent, declineConsent } = useStorefrontAnalytics();

  if (consent !== null) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie and Analytics Consent"
      className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50 rounded-xl border border-neutral-200 bg-white/95 backdrop-blur p-4 shadow-xl text-neutral-900 dark:border-neutral-800 dark:bg-neutral-950/95 dark:text-neutral-100"
    >
      <div className="flex flex-col gap-3">
        <div>
          <p className="text-sm font-semibold">Privacy &amp; Analytics Preferences</p>
          <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
            We use first-party analytics cookies to understand shopping behavior and improve your storefront experience.
          </p>
        </div>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={declineConsent}
            className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={acceptConsent}
            className="rounded-lg bg-neutral-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            Accept Analytics
          </button>
        </div>
      </div>
    </div>
  );
}
