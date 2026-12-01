import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import GUIDES from '@/data/guides';
import SiteHeader from '../components/Headers/SiteHeader';
import Footer from '../components/Footer';
import GuideCard from '../components/Guides/GuideCard';

const TAGS = [...new Set(GUIDES.flatMap((guide) => guide.tags))];

/** List of curated trip guides, filterable by tag. */
export default function Guides() {
  const { t } = useI18n();
  const [tag, setTag] = useState<string>();
  const filtered = tag ? GUIDES.filter((guide) => guide.tags.includes(tag)) : GUIDES;
  // Guides from a trip the author actually took come first.
  const shown = [...filtered].sort((a, b) => Number(Boolean(b.author)) - Number(Boolean(a.author)));

  const chip = (active: boolean) => cn(
    'h-[36px] rounded-full border border-solid px-[16px] text-[14px] font-semibold cursor-pointer transition-all',
    active ? 'border-transparent bg-holo text-white shadow-glow' : 'border-border bg-card text-foreground hover:border-primary',
  );

  return (
    <>
      <SiteHeader />
      <main className="min-h-[100vh] bg-holo-wash pt-[60px]">
        <section className="mx-auto w-[min(1180px,calc(100%-32px))] pt-[56px] text-center max-tablet:pt-[36px]">
          <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.22em] text-holo w-fit mx-auto">{t('guides.eyebrow')}</p>
          <h1 className="m-0 mt-[10px] font-display text-[clamp(32px,4.4vw,52px)] font-bold tracking-[-0.02em] text-foreground">
            {t('guides.title')}
          </h1>
          <p className="m-0 mx-auto mt-[12px] max-w-[620px] text-[16px] leading-[1.7] text-muted-foreground">
            {t('guides.description')}
          </p>
          <div className="mt-[26px] flex flex-wrap justify-center gap-[8px]">
            <button type="button" className={chip(!tag)} onClick={() => setTag(undefined)}>{t('guides.all')}</button>
            {TAGS.map((name) => (
              <button key={name} type="button" className={chip(tag === name)} onClick={() => setTag(name)}>
                {name}
              </button>
            ))}
          </div>
        </section>
        <section className="mx-auto mt-[36px] grid w-[min(1180px,calc(100%-32px))] grid-cols-3 gap-[20px] pb-[20px] max-laptop:grid-cols-2 max-mobile-lg:grid-cols-1">
          {shown.map((guide) => <GuideCard key={guide.id} guide={guide} />)}
        </section>
        <Footer />
      </main>
    </>
  );
}
