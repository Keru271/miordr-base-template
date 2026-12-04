'use client';

import React, { useEffect, useMemo } from 'react';
import Script from 'next/script';
import { RUNWAY_BODY_MARKUP } from './runwayMarkup';
import { useMenu } from '@/context/MenuContext';
import { useTheme } from '@/components/shared/ThemeProvider';

export default function RunwaySection() {
  const { headerMenu } = useMenu();
  const { theme } = useTheme();

  useEffect(() => {
    // Set global store context for live storefront-backend API synchronization
    if (typeof window !== 'undefined') {
      (window as any).__OMNISTORE_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';
      (window as any).__OMNISTORE_SLUG = process.env.NEXT_PUBLIC_STORE_SLUG || 'omnistore-demo';
    }
  }, []);

  const renderedMarkup = useMemo(() => {
    let navItemsHtml = '';
    const items = headerMenu?.items || [];
    if (items.length > 0) {
      navItemsHtml = items
        .map((item) => {
          const targetAttr = item.target === '_blank' ? ' target="_blank" rel="noopener noreferrer"' : '';
          return `<a href="${item.url || (item as any).href || '/'}"${targetAttr}>${item.label || (item as any).title || 'Link'}</a>`;
        })
        .join('');
    } else {
      navItemsHtml = '<a href="/">Home</a><a href="/products">Products</a><a href="/categories">Categories</a><a href="/pages/contact">Contact</a>';
    }

    const brandHtml = theme?.logo
      ? `<img src="${theme.logo}" alt="${theme.storeName || 'Store'}" style="max-height: 28px; width: auto; object-fit: contain;">`
      : `<span style="font-weight: 700; font-size: 18px; color: inherit;">${theme?.storeName || 'Store'}</span>`;

    const dynamicHeader = `<header class="site-header shopify-section-group-header-group"><a href="/" class="brand" aria-label="Home">${brandHtml}</a><nav aria-label="Main navigation">${navItemsHtml}</nav><button id="open-bag" aria-label="Open styling bag"><svg width="22" height="24" viewBox="0 0 24 26" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M4 8h16l1 16H3L4 8zM8 8V6a4 4 0 0 1 8 0v2"/></svg><span data-cart-count>0</span></button></header>`;

    return RUNWAY_BODY_MARKUP.replace(/<header class="site-header[\s\S]*?<\/header>/, dynamicHeader);
  }, [headerMenu, theme]);

  useEffect(() => {
    // DOM sync guarantee if deferred script re-renders header elements
    const nav = document.querySelector('.site-header nav[aria-label="Main navigation"]');
    const items = headerMenu?.items || [];
    if (nav && items.length > 0) {
      nav.innerHTML = items
        .map((item) => {
          const targetAttr = item.target === '_blank' ? ' target="_blank" rel="noopener noreferrer"' : '';
          return `<a href="${item.url || (item as any).href || '/'}"${targetAttr}>${item.label || (item as any).title || 'Link'}</a>`;
        })
        .join('');
    }

    const brand = document.querySelector('.site-header .brand');
    if (brand && (theme?.logo || theme?.storeName)) {
      if (theme.logo) {
        brand.innerHTML = `<img src="${theme.logo}" alt="${theme.storeName || 'Store'}" style="max-height: 28px; width: auto; object-fit: contain;" />`;
      } else {
        brand.innerHTML = `<span style="font-weight: 700; font-size: 18px; color: inherit;">${theme.storeName}</span>`;
      }
    }
  }, [headerMenu, theme]);

  return (
    <div className="runway-root-container w-full min-h-screen bg-white text-[#151413]">
      {/* Exact Runway stylesheet with embedded Inter 600 font & tokens */}
      <link rel="stylesheet" href="/runway/style.css" />

      {/* Exact static export markup */}
      <div
        id="runway-markup-host"
        dangerouslySetInnerHTML={{ __html: renderedMarkup }}
      />

      {/* Deferred custom element script: 3D ring carousel, springs, cursor, FLIP popup & styling bag */}
      <Script
        src="/runway/app.js"
        strategy="afterInteractive"
      />
    </div>
  );
}
