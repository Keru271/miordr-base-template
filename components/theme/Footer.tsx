'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import { CreditCard, Mail } from 'lucide-react';
import { useTheme } from '@/components/shared/ThemeProvider';
import { useMenu } from '@/context/MenuContext';

const DEFAULT_FOOTER_LINKS = [
  { id: 'terms', label: 'Terms of Service', url: '/policies/terms-of-service' },
  { id: 'privacy', label: 'Privacy Policy', url: '/policies/privacy-policy' },
  { id: 'returns', label: 'Return Policy', url: '/policies/return-policy' },
  { id: 'contact', label: 'Contact', url: '/contact' },
  { id: 'support', label: 'Support', url: '/support' },
];

export default function Footer() {
  const { theme } = useTheme();
  const { footerMenu } = useMenu();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const year = new Date().getFullYear();
  const footerLinks =
    footerMenu?.items && footerMenu.items.length > 0 ? footerMenu.items : DEFAULT_FOOTER_LINKS;

  const showSocial = theme.footerShowSocial !== false;
  const showNewsletter = theme.footerShowNewsletter !== false;
  const showPaymentBadges = theme.footerShowPaymentBadges !== false;

  const socialLinks = [
    { label: 'Instagram', url: theme.socialInstagram },
    { label: 'Facebook', url: theme.socialFacebook },
    { label: 'Twitter', url: theme.socialTwitter },
    { label: 'YouTube', url: theme.socialYoutube },
    { label: 'LinkedIn', url: theme.socialLinkedin },
    { label: 'TikTok', url: theme.socialTiktok },
    { label: 'Pinterest', url: theme.socialPinterest },
  ].filter((s): s is { label: string; url: string } => Boolean(s.url && s.url.trim()));

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribed(true);
    setNewsletterEmail('');
  };

  return (
    <footer style={{ backgroundColor: 'var(--sf-surface)', borderTop: '1px solid var(--sf-border)' }}>
      <div className="sf-container py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-8">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-2">
              {theme.logo ? (
                <img src={theme.logo} alt={theme.storeName} className="max-h-7 max-w-[120px] w-auto object-contain" />
              ) : (
                <span className="text-base font-bold" style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}>
                  {theme.storeName || 'Store'}
                </span>
              )}
            </div>
            {theme.description && (
              <p className="text-sm max-w-xs" style={{ color: 'var(--sf-text-muted)' }}>{theme.description}</p>
            )}

            {showNewsletter && (
              <div className="max-w-sm pt-1">
                <p className="text-xs font-semibold uppercase tracking-wider mb-2 flex items-center gap-1.5" style={{ color: 'var(--sf-text)' }}>
                  <Mail size={13} /> Newsletter
                </p>
                {subscribed ? (
                  <p className="text-xs font-medium" style={{ color: 'var(--sf-primary)' }}>
                    Thanks for subscribing!
                  </p>
                ) : (
                  <form onSubmit={handleNewsletterSubmit} className="flex gap-2">
                    <input
                      type="email"
                      required
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="Enter your email"
                      className="flex-1 min-w-0 px-3 py-1.5 rounded-md text-xs border focus:outline-none"
                      style={{
                        backgroundColor: 'var(--sf-bg)',
                        borderColor: 'var(--sf-border)',
                        color: 'var(--sf-text)',
                      }}
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-md text-xs font-semibold text-white shrink-0 cursor-pointer"
                      style={{ backgroundColor: 'var(--sf-primary)' }}
                    >
                      Subscribe
                    </button>
                  </form>
                )}
              </div>
            )}

            {showSocial && socialLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {socialLinks.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium hover:opacity-75 underline-offset-2 hover:underline"
                    style={{ color: 'var(--sf-text-muted)' }}
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-3">
            <h4 className="text-sm font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--sf-text)' }}>Shop</h4>
            <ul className="space-y-2">
              {[
                { label: 'All Products', url: '/products' },
                { label: 'Categories', url: '/categories' },
                { label: 'Collections', url: '/collections' },
                { label: 'New Arrivals', url: '/products?sort=newest' },
                ...(theme.serviceBookingsEnabled !== false ? [{ label: 'Book a Service', url: '/bookings' }] : []),
              ].map(l => (
                <li key={l.url}><Link href={l.url} className="text-sm hover:opacity-70" style={{ color: 'var(--sf-text-muted)' }}>{l.label}</Link></li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4">
            <h4 className="text-sm font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--sf-text)' }}>Info</h4>
            <ul className="space-y-2">
              {footerLinks.map(item => (
                <li key={item.id}>
                  <Link href={item.url || '#'} className="text-sm hover:opacity-70" style={{ color: 'var(--sf-text-muted)' }}>{item.label}</Link>
                  {'children' in item && Array.isArray(item.children) && item.children.length > 0 && (
                    <ul className="pl-3 mt-1.5 space-y-1">
                      {item.children.map((sub) => (
                        <li key={sub.id}>
                          <Link href={sub.url || '#'} className="text-xs hover:opacity-70" style={{ color: 'var(--sf-text-muted)' }}>
                            {sub.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3" style={{ borderTop: '1px solid var(--sf-border)' }}>
          <p className="text-xs" style={{ color: 'var(--sf-text-muted)' }}>
            {theme.footerCopyright || `© ${year} ${theme.storeName || 'Store'}. All rights reserved.`}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {showPaymentBadges && (
              <div className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: 'var(--sf-text-muted)' }}>
                <CreditCard size={13} />
                <span>VISA • MASTERCARD • RAZORPAY • STRIPE</span>
              </div>
            )}
            <p className="text-xs" style={{ color: 'var(--sf-text-muted)' }}>
              Powered by <span style={{ color: 'var(--sf-primary)' }}>OmniStore</span>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
