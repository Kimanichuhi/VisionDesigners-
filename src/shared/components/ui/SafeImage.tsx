'use client';

import { useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  /** Text shown on the branded placeholder if the photo fails to load. */
  fallbackLabel?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

/** An <img> that swaps to a branded placeholder instead of showing a broken image. */
export function SafeImage({ src, alt, fallbackLabel = 'Bespoke', className, loading = 'lazy' }: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const url = failed ? `https://placehold.co/700x850/0F4C3A/FFFFFF?text=VD+${encodeURIComponent(fallbackLabel)}` : src;
  // Plain <img>: remote photos + an SVG placeholder, which next/image would need extra config for.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} className={className} loading={loading} onError={() => setFailed(true)} />;
}
