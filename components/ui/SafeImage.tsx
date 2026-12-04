'use client';
import React, { useState, useEffect } from 'react';
import Image, { ImageProps } from 'next/image';

export const DEFAULT_PRODUCT_FALLBACK =
  'https://d3np7brhs8m17p.cloudfront.net/assets/unsplash/photo-1505740420928-5e560c06d30e.jpg';

/**
 * Heals embedded unsplash photo IDs if the URL points to dead localhost or onrender
 */
export function healProductImageUrl(url?: string | null, fallback = DEFAULT_PRODUCT_FALLBACK): string {
  if (!url || typeof url !== 'string') return fallback;
  const trimmed = url.trim().replace(/^["']|["']$/g, '');
  if (!trimmed) return fallback;

  // Check if an Unsplash photo ID is embedded on dead local/onrender paths
  const unsplashMatch = trimmed.match(/photo-[a-zA-Z0-9_-]+/);
  if (
    unsplashMatch &&
    !trimmed.includes('cloudfront.net') &&
    (trimmed.includes('localhost') || trimmed.includes('onrender.com') || trimmed.includes('/products/'))
  ) {
    return `https://d3np7brhs8m17p.cloudfront.net/assets/unsplash/${unsplashMatch[0]}.jpg`;
  }

  // If pointing to dead localhost or onrender host without a valid external path
  if (
    (trimmed.startsWith('http://localhost') ||
      trimmed.startsWith('https://localhost') ||
      trimmed.startsWith('http://127.0.0.1') ||
      trimmed.includes('onrender.com')) &&
    !trimmed.includes('s3.') &&
    !trimmed.includes('amazonaws.com') &&
    !trimmed.includes('cloudfront.net')
  ) {
    return fallback;
  }

  return trimmed;
}

interface SafeImageProps extends Omit<ImageProps, 'src'> {
  src?: string | null;
  fallbackSrc?: string;
}

export default function SafeImage({
  src,
  fallbackSrc = DEFAULT_PRODUCT_FALLBACK,
  alt = 'Product image',
  onError,
  ...props
}: SafeImageProps) {
  const initialSrc = healProductImageUrl(src, fallbackSrc);
  const [currentSrc, setCurrentSrc] = useState<string>(initialSrc);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setCurrentSrc(healProductImageUrl(src, fallbackSrc));
    setHasError(false);
  }, [src, fallbackSrc]);

  const isFill = props.fill === true;
  const imageProps = isFill
    ? props
    : {
        width: props.width || 800,
        height: props.height || 600,
        ...props,
      };

  return (
    <Image
      {...imageProps}
      src={currentSrc}
      alt={alt}
      onError={(e) => {
        if (!hasError && currentSrc !== fallbackSrc) {
          setHasError(true);
          setCurrentSrc(fallbackSrc);
        }
        if (onError) onError(e);
      }}
    />
  );
}
