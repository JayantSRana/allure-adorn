'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { ImageOff } from 'lucide-react';
import { cn } from '@/lib/utils';

const FALLBACK_SRC = '/editorial/editorial-2.jpg';

export function normalizeImageSrc(src?: string | null): string {
  if (!src || typeof src !== 'string') return FALLBACK_SRC;
  const trimmed = src.trim();
  if (!trimmed || trimmed === '/' || trimmed.length < 3) return FALLBACK_SRC;
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  return `/${trimmed}`;
}

export function shouldSkipNextOptimization(src: string): boolean {
  return (
    src.startsWith('/api/media/') ||
    src.startsWith('/uploads/') ||
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    src.startsWith('http://') ||
    src.startsWith('https://')
  );
}

interface SafeImageProps {
  src?: string | null;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
}

export default function SafeImage({
  src,
  alt,
  fill,
  width,
  height,
  sizes,
  priority,
  className,
}: SafeImageProps) {
  const safeSrc = normalizeImageSrc(src);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
  }, [safeSrc]);

  if (errored) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center bg-brand-champagne/70 text-brand-charcoal/35',
          fill ? 'absolute inset-0 h-full w-full' : '',
          className,
        )}
        style={!fill ? { width, height } : undefined}
      >
        <ImageOff className="h-6 w-6 text-brand-gold/60" />
      </div>
    );
  }

  const unoptimized = shouldSkipNextOptimization(safeSrc);

  if (fill) {
    return (
      <Image
        src={safeSrc}
        alt={alt}
        fill
        sizes={sizes || '100vw'}
        priority={priority}
        unoptimized={unoptimized}
        onError={() => setErrored(true)}
        className={className}
      />
    );
  }

  return (
    <Image
      src={safeSrc}
      alt={alt}
      width={width || 400}
      height={height || 500}
      sizes={sizes}
      priority={priority}
      unoptimized={unoptimized}
      onError={() => setErrored(true)}
      className={className}
    />
  );
}
