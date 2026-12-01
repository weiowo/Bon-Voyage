import React from 'react';
import { CalendarDays, Footprints, Sun } from 'lucide-react';
import { Link } from '@/lib/router';
import { useI18n } from '@/lib/i18n';
import wikiImage from '@/data/wiki';
import type { Guide } from '@/data/guides';

/** Photo card linking to a trip guide. */
export default function GuideCard({ guide }: { guide: Guide }) {
  const { t } = useI18n();
  return (
    <Link
      to={`/guide?id=${guide.id}`}
      className={`group relative flex h-[380px] flex-col justify-end overflow-hidden rounded-[26px]
        text-left [text-decoration:none] shadow-card outline outline-border transition-all duration-300
        hover:-translate-y-[4px] hover:shadow-glow`}
    >
      <img
        src={wikiImage(guide.cover)}
        alt={guide.title}
        loading="lazy"
        className="absolute inset-[0] h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
      />
      <div className="absolute inset-[0] bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
      <span className="absolute left-[16px] top-[16px] rounded-full bg-holo px-[12px] py-[5px] text-[13px] font-bold text-white shadow-glow">
        {t('guides.days', { count: guide.days })}
      </span>
      <span className="absolute right-[16px] top-[14px] text-[24px] leading-none drop-shadow">{guide.flag}</span>
      <div className="relative p-[20px] text-white">
        <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.16em] text-white/75">{guide.country}</p>
        <h3 className="m-0 mt-[6px] font-display text-[24px] font-bold leading-[1.2]">{guide.title}</h3>
        <p className="m-0 mt-[6px] text-[14px] text-white/85">{guide.subtitle}</p>
        <div className="mt-[12px] flex flex-wrap gap-[6px] text-[12px] font-medium">
          <span className="inline-flex items-center gap-[4px] rounded-full bg-white/15 px-[10px] py-[4px] backdrop-blur-md">
            <Sun className="size-[13px]" />
            {guide.bestSeason}
          </span>
          <span className="inline-flex items-center gap-[4px] rounded-full bg-white/15 px-[10px] py-[4px] backdrop-blur-md">
            <CalendarDays className="size-[13px]" />
            {t('guides.cities', { count: guide.route.length })}
          </span>
          {guide.author && (
            <span className="inline-flex items-center gap-[4px] rounded-full bg-holo px-[10px] py-[4px] font-semibold">
              <Footprints className="size-[13px]" />
              {t('guides.travelledBy', { name: guide.author })}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
