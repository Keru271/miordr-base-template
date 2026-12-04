import { NextResponse } from 'next/server';
import { getTheme } from '@/lib/api/theme';
import path from 'path';
import fs from 'fs';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const theme = await getTheme().catch(() => null);
    const faviconUrl = theme?.favicon;

    if (faviconUrl) {
      const apiBase = (process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || 'http://localhost:5000').replace(/\/+$/, '');
      const resolvedUrl = faviconUrl.startsWith('/') ? `${apiBase}${faviconUrl}` : faviconUrl;

      // 1. Data URI (e.g. data:image/png;base64,... or data:image/svg+xml;base64,...)
      if (resolvedUrl.startsWith('data:')) {
        const matches = resolvedUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (matches) {
          const contentType = matches[1];
          const buffer = Buffer.from(matches[2], 'base64');
          return new NextResponse(buffer, {
            headers: {
              'Content-Type': contentType,
              'Cache-Control': 'public, max-age=60, must-revalidate',
            },
          });
        }
      }

      // 2. HTTP/HTTPS URL (including resolved relative /uploads/ paths)
      if (resolvedUrl.startsWith('http://') || resolvedUrl.startsWith('https://')) {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 3500);
          const res = await fetch(resolvedUrl, { signal: controller.signal, cache: 'no-store' });
          clearTimeout(timeout);

          if (res.ok) {
            const buffer = await res.arrayBuffer();
            const contentType = res.headers.get('content-type') || 'image/png';
            return new NextResponse(buffer, {
              headers: {
                'Content-Type': contentType,
                'Cache-Control': 'public, max-age=60, must-revalidate',
              },
            });
          }
        } catch {
          // If remote fetch fails, fall back to default
        }
      }
    }
  } catch {
    // Fall back to default
  }

  // Fallback to static public/favicon.ico
  try {
    const defaultIconPath = path.join(process.cwd(), 'public', 'favicon.ico');
    if (fs.existsSync(defaultIconPath)) {
      const iconBuffer = fs.readFileSync(defaultIconPath);
      return new NextResponse(iconBuffer, {
        headers: {
          'Content-Type': 'image/x-icon',
          'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
        },
      });
    }
  } catch {}

  // Fallback SVG if file read fails
  const svgFallback = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#4F46E5"/><path d="M10 11a6 6 0 0 1 12 0v2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V15a2 2 0 0 1 2-2h2v-2zm2 2h8v-2a4 4 0 0 0-8 0v2z" fill="#FFF"/></svg>`;
  return new NextResponse(svgFallback, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
