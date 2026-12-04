'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { createMiordrClient, MiordrEventsClient, StorefrontEventName } from 'miordr-events-sdk';

const CONSENT_STORAGE_KEY = 'miordr_storefront_consent_v1';

interface AnalyticsContextValue {
  track: (eventName: StorefrontEventName, properties?: Record<string, unknown>) => void;
  consent: boolean | null;
  acceptConsent: () => void;
  declineConsent: () => void;
}

const AnalyticsContext = createContext<AnalyticsContextValue>({
  track: () => {},
  consent: null,
  acceptConsent: () => {},
  declineConsent: () => {},
});

export function useStorefrontAnalytics() {
  return useContext(AnalyticsContext);
}

let globalClient: MiordrEventsClient | null = null;

export function trackStorefrontEvent(eventName: StorefrontEventName, properties: Record<string, unknown> = {}) {
  globalClient?.track(eventName, properties);
}

export function AnalyticsProvider({
  storeId,
  currency,
  children,
}: {
  storeId?: string | null;
  currency?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [consent, setConsent] = useState<boolean | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = window.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (saved === 'granted') return true;
      if (saved === 'denied') return false;
      return null;
    } catch {
      return null;
    }
  });

  const clientRef = useRef<MiordrEventsClient | null>(null);

  useEffect(() => {
    const apiBase = (process.env.NEXT_PUBLIC_STOREFRONT_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001').replace(/\/+$/, '');
    const client = createMiordrClient({
      endpoint: `${apiBase}/api/events`,
      contextType: 'storefront',
      storeId: storeId ?? null,
      consent: { analytics: consent === true },
    });
    clientRef.current = client;
    globalClient = client;

    return () => {
      client.destroy();
      if (globalClient === client) globalClient = null;
    };
  }, [storeId]);

  useEffect(() => {
    if (clientRef.current && consent !== null) {
      clientRef.current.setConsent({ analytics: consent });
    }
  }, [consent]);

  useEffect(() => {
    if (!clientRef.current || consent !== true) return;
    const path = pathname || '/';
    clientRef.current.track('page_view', { path, currency: currency || 'USD' });

    if (path.startsWith('/products/') || path.startsWith('/product/')) {
      const slug = path.split('/').filter(Boolean).pop();
      clientRef.current.track('product_view', { product_slug: slug, path, currency: currency || 'USD' });
    } else if (path.startsWith('/collections/') || path.startsWith('/categories/')) {
      const slug = path.split('/').filter(Boolean).pop();
      clientRef.current.track('collection_view', { collection_slug: slug, path });
    } else if (path.startsWith('/search')) {
      const q = searchParams?.get('q') || '';
      if (q) clientRef.current.track('search_performed', { query: q });
    }
  }, [pathname, searchParams, consent, currency]);

  const acceptConsent = () => {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, 'granted');
    } catch {}
    setConsent(true);
    clientRef.current?.setConsent({ analytics: true });
    clientRef.current?.track('page_view', { path: pathname || '/', currency: currency || 'USD' });
  };

  const declineConsent = () => {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, 'denied');
    } catch {}
    setConsent(false);
    clientRef.current?.setConsent({ analytics: false });
  };

  const track = (eventName: StorefrontEventName, properties: Record<string, unknown> = {}) => {
    clientRef.current?.track(eventName, properties);
  };

  return (
    <AnalyticsContext.Provider value={{ track, consent, acceptConsent, declineConsent }}>
      {children}
    </AnalyticsContext.Provider>
  );
}
