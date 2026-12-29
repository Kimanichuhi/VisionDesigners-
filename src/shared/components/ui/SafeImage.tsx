'use client';

import { useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  /** Text shown on the branded placeholder if the photo fails to load. */
  fallbackLabel?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  /**
   * How wide the photo is shown, e.g. "(min-width: 1024px) 33vw, 50vw". With it, phones
   * download a smaller copy of Unsplash photos instead of the full-size one.
   */
  sizes?: string;
  /** The main photo of the page: load it first (eager, high priority). */
  priority?: boolean;
}

// Capped at 760px: sharp enough on phones without the data cost of full-size photos.
const WIDTHS = [320, 480, 640, 760];

/** Unsplash photos can be resized by URL (w=...), so offer the browser several sizes. */
function srcSetFor(src: string): string | undefined {
  try {
    const url = new URL(src);
    if (url.hostname !== 'images.unsplash.com') return undefined;
    return WIDTHS.map((w) => {
      url.searchParams.set('w', String(w));
      url.searchParams.set('auto', 'format');
      url.searchParams.set('q', '70');
      return `${url.toString()} ${w}w`;
    }).join(', ');
  } catch {
    return undefined;
  }
}

/** An <img> that swaps to a branded placeholder instead of showing a broken image. */
export function SafeImage({ src, alt, fallbackLabel = 'Bespoke', className, loading = 'lazy', sizes, priority = false }: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const url = failed ? `https://placehold.co/700x850/0F4C3A/FFFFFF?text=VD+${encodeURIComponent(fallbackLabel)}` : src;
  const srcSet = !failed && sizes ? srcSetFor(src) : undefined;
  // Plain <img>: remote photos + an SVG placeholder, which next/image would need extra config for.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      className={className}
      loading={priority ? 'eager' : loading}
      fetchPriority={priority ? 'high' : undefined}
      decoding={priority ? 'sync' : 'async'}
      onError={() => setFailed(true)}
    />
  );
}
