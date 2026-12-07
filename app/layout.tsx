import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans, Playfair_Display, Outfit, Space_Grotesk } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/shared/ThemeProvider';
import { ToastProvider } from '@/context/ToastContext';
import { CartProvider } from '@/context/CartContext';
import { WishlistProvider } from '@/context/WishlistContext';
import { MenuProvider } from '@/context/MenuContext';
import { Suspense } from 'react';
import { StorefrontAiAssistant } from '@/components/ai/StorefrontAiAssistant';
import { NotificationBannerAndModal } from '@/components/notifications/NotificationBannerAndModal';
import { AnalyticsProvider } from '@/components/analytics/AnalyticsProvider';
import { ConsentBanner } from '@/components/analytics/ConsentBanner';
import MaintenanceView from '@/components/theme/MaintenanceView';
import { getTheme } from '@/lib/api/theme';
import { getMenu } from '@/lib/api/catalog';

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });
const plusJakarta = Plus_Jakarta_Sans({ subsets: ['latin'], display: 'swap', variable: '--font-plus-jakarta' });
const playfair = Playfair_Display({ subsets: ['latin'], display: 'swap', variable: '--font-playfair' });
const outfit = Outfit({ subsets: ['latin'], display: 'swap', variable: '--font-outfit' });
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], display: 'swap', variable: '--font-space-grotesk' });

export async function generateMetadata(): Promise<Metadata> {
  const theme = await getTheme();
  const title = theme.seoSiteTitle || theme.storeName || 'Store';
  const description = theme.seoMetaDescription || `Shop at ${title}`;
  const ogImage = theme.seoOgImage || theme.logo || undefined;
  const apiBase = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
  const rawFavicon = theme.favicon || '';
  const faviconUrl = rawFavicon
    ? rawFavicon.startsWith('/') && apiBase
      ? `${apiBase}${rawFavicon}`
      : rawFavicon
    : '/favicon.ico';
  return {
    title: { default: title, template: `%s | ${title}` },
    description,
    icons: {
      icon: [
        { url: faviconUrl, sizes: 'any' },
      ],
      shortcut: [faviconUrl],
      apple: [{ url: faviconUrl }],
    },
    openGraph: {
      title: theme.seoOgTitle || title,
      description: theme.seoOgDescription || description,
      siteName: title,
      images: ogImage ? [{ url: ogImage }] : undefined,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: theme.seoOgTitle || title,
      description: theme.seoOgDescription || description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [theme, headerMenu, footerMenu, mobileMenu] = await Promise.all([
    getTheme(),
    getMenu('header'),
    getMenu('footer'),
    getMenu('mobile').catch(() => null),
  ]);
  const fontVars = `${inter.variable} ${plusJakarta.variable} ${playfair.variable} ${outfit.variable} ${spaceGrotesk.variable}`;
  const fallbackSchema = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: theme.storeName || 'Store',
        ...(theme.logo ? { logo: theme.logo } : {}),
        ...(theme.description ? { description: theme.description } : {}),
      },
      {
        '@type': 'WebSite',
        name: theme.seoSiteTitle || theme.storeName || 'Store',
        description: theme.seoMetaDescription || theme.description || `Shop at ${theme.storeName || 'Store'}`,
      },
    ],
  });
  let schemaMarkup = fallbackSchema;
  if (theme.seoStructuredDataJson && theme.seoStructuredDataJson.trim()) {
    try {
      JSON.parse(theme.seoStructuredDataJson);
      schemaMarkup = theme.seoStructuredDataJson;
    } catch {
      schemaMarkup = fallbackSchema;
    }
  }
  const apiBase = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
  const rawFav = theme.favicon || '';
  const resolvedFavicon = rawFav
    ? rawFav.startsWith('/') && apiBase
      ? `${apiBase}${rawFav}`
      : rawFav
    : '/favicon.ico';
  return (
    <html lang={theme.language || 'en'} className={`h-full antialiased ${fontVars}`}>
      <head>
        <link rel="icon" href={resolvedFavicon} sizes="any" />
        <link rel="shortcut icon" href={resolvedFavicon} />
        <link rel="apple-touch-icon" href={resolvedFavicon} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: schemaMarkup.replace(/</g, '\\u003c') }}
        />
      </head>
      <body className="min-h-full flex flex-col" style={{ backgroundColor: 'var(--sf-bg)', color: 'var(--sf-text)', fontFamily: 'var(--sf-body-font)' }}>
        <ThemeProvider theme={theme}>
          <ToastProvider>
            <CartProvider>
              <WishlistProvider>
                <MenuProvider headerMenu={headerMenu} footerMenu={footerMenu} mobileMenu={mobileMenu}>
                  <Suspense fallback={null}>
                    <AnalyticsProvider storeId={(theme as any)?.storeId || (theme as any)?.id || null} currency={theme.currency || 'USD'}>
                      {theme.maintenanceMode ? (
                        <MaintenanceView theme={theme} />
                      ) : (
                        <>
                          <NotificationBannerAndModal theme={theme} />
                          {children}
                          <StorefrontAiAssistant theme={theme} />
                          <ConsentBanner />
                        </>
                      )}
                    </AnalyticsProvider>
                  </Suspense>
                </MenuProvider>
              </WishlistProvider>
            </CartProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
