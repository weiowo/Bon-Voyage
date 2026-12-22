'use client';

import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';

/** "★ 4.6 · 2,300 reviews" under a place's name; renders nothing without a rating. */
export default function PlaceRating({ rating, reviews, className }: {
  rating?: number; reviews?: number; className?: string;
}) {
  const { t, locale } = useI18n();
  if (!rating) return null;
  return (
    <span className={cn('inline-flex items-center gap-[4px] text-[13px] text-muted-foreground', className)}>
      <Star className="size-[13px] shrink-0 fill-[#f5a524] text-[#f5a524]" />
      <span className="font-semibold text-foreground">{rating.toFixed(1)}</span>
      {reviews ? (
        <span>{`· ${t('places.reviews', { count: reviews.toLocaleString(locale) })}`}</span>
      ) : null}
    </span>
  );
}
