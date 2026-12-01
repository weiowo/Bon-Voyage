'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';

const GRADIENTS = [
  'linear-gradient(135deg, #22c3e6, #7c5cff)',
  'linear-gradient(135deg, #7c5cff, #e8408f)',
  'linear-gradient(135deg, #f59f00, #e8408f)',
  'linear-gradient(135deg, #12b886, #22c3e6)',
  'linear-gradient(135deg, #4c6ef5, #15aabf)',
  'linear-gradient(135deg, #e8590c, #f59f00)',
];

const hash = (text: string) => [...text].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 9973, 7);

/** First letter of a name or email, uppercased for Latin letters. */
export function initialOf(name?: string | null) {
  const first = [...(name ?? '').trim()][0];
  return first ? first.toUpperCase() : '?';
}

interface AvatarProps {
  src?: string | null;
  /** Used for the fallback letter and colour, and as alt text. */
  name?: string | null;
  className?: string;
  /** Decorative avatars next to a visible name should pass true. */
  decorative?: boolean;
}

/**
 * Profile photo, or the person's initial on a gradient when there is no photo
 * or it fails to load. Size it with className; the letter scales with it.
 */
export default function Avatar({
  src, name, className, decorative = false,
}: AvatarProps) {
  // Remember which URL failed rather than a flag, so a new photo gets a fresh
  // try without an effect that could undo an early load error.
  const [failedSrc, setFailedSrc] = useState<string>();
  // The old placeholder seal is treated as "no photo".
  const usable = src && !src.endsWith('/images/seal.webp') && src !== failedSrc;
  const alt = decorative ? '' : (name ?? '');

  if (usable) {
    return (
      <img
        src={src}
        alt={alt}
        // Google profile photos refuse requests that carry a Referer.
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(src)}
        className={cn('shrink-0 rounded-full bg-muted object-cover', className)}
      />
    );
  }
  return (
    <span
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : alt}
      aria-hidden={decorative || undefined}
      style={{ background: GRADIENTS[hash(name ?? '') % GRADIENTS.length] }}
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center rounded-full font-display font-bold leading-none text-white [container-type:size]',
        className,
      )}
    >
      <span className="text-[44cqh]">{initialOf(name)}</span>
    </span>
  );
}
