import React from 'react';
import type { SectionConfig, SectionData } from '@/lib/sections/types';
import type { ThemeConfig } from '@/lib/api/types';

function normalizeGoogleFormUrl(rawInput?: string | null): string | null {
  if (!rawInput) return null;
  let trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (trimmed.toLowerCase().includes('<iframe')) {
    const srcMatch = trimmed.match(/src=["']([^"']+)["']/i);
    if (srcMatch?.[1]) {
      trimmed = srcMatch[1].trim();
    }
  }

  try {
    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase();
    const isGoogleFormsHost =
      (host.includes('docs.google.com') && url.pathname.includes('/forms')) ||
      host === 'forms.gle';

    if (!isGoogleFormsHost) return null;

    if (host.includes('docs.google.com')) {
      url.pathname = url.pathname.replace(/\/(edit|prefill)\/?$/, '/viewform');
      if (!url.searchParams.has('embedded')) {
        url.searchParams.set('embedded', 'true');
      }
    }

    return url.toString();
  } catch {
    return null;
  }
}

export default function CustomFormSection({
  config,
}: {
  config: SectionConfig;
  theme: ThemeConfig;
  data?: SectionData;
}) {
  const props = (config.props || {}) as Record<string, any>;
  const googleFormEmbedUrl = normalizeGoogleFormUrl(props.googleFormUrl);
  const heading = props.heading || props.title || '';
  const subtitle = props.subtitle || props.description || '';
  const height =
    typeof props.googleFormHeight === 'number' && props.googleFormHeight >= 250
      ? props.googleFormHeight
      : 640;

  if (!googleFormEmbedUrl) {
    return null;
  }

  return (
    <section className="sf-container py-12 px-4 max-w-4xl mx-auto">
      {(heading || subtitle) && (
        <div className="text-center mb-6 space-y-1.5">
          {heading && (
            <h2
              className="text-2xl md:text-3xl font-bold"
              style={{ color: 'var(--sf-text)', fontFamily: 'var(--sf-heading-font)' }}
            >
              {heading}
            </h2>
          )}
          {subtitle && (
            <p className="text-sm max-w-xl mx-auto" style={{ color: 'var(--sf-text-muted)' }}>
              {subtitle}
            </p>
          )}
        </div>
      )}
      <div
        className="rounded-2xl p-3 sm:p-4 border shadow-sm"
        style={{ backgroundColor: 'var(--sf-surface)', borderColor: 'var(--sf-border)' }}
      >
        <iframe
          src={googleFormEmbedUrl}
          title={heading || 'Google Form'}
          width="100%"
          height={height}
          className="w-full rounded-xl bg-white"
          frameBorder={0}
          marginHeight={0}
          marginWidth={0}
        >
          Loading Google Form...
        </iframe>
      </div>
    </section>
  );
}
