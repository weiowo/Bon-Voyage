import React from 'react';
import {
  ArrowUpRight, BookOpen, Compass, Glasses, Route, Sparkles,
} from 'lucide-react';
import { Link } from '@/lib/router';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import SectionHeading from './SectionHeading';

const FEATURES: {
  icon: typeof Compass; key: 'explore' | 'plan' | 'write' | 'vr'; to: string;
}[] = [
  { icon: Compass, key: 'explore', to: '/city?lat=25.0329694&lng=121.5654177&city=台北&option=all' },
  { icon: Route, key: 'plan', to: '/my-schedules' },
  { icon: BookOpen, key: 'write', to: '/all-articles' },
  { icon: Glasses, key: 'vr', to: '/vr-page' },
];

function FeatureCard({
  icon: Icon, featureKey, to, className,
}: { icon: typeof Compass; featureKey: (typeof FEATURES)[number]['key']; to: string; className?: string }) {
  const { t } = useI18n();
  return (
    <Link
      to={to}
      className={cn(
        `group relative flex flex-col gap-[12px] rounded-[24px] bg-card p-[26px] text-left
        [text-decoration:none] text-foreground shadow-card outline outline-border
        transition-all duration-200 hover:-translate-y-[3px] hover:shadow-glow`,
        className,
      )}
    >
      <span className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-[14px] bg-primary/12 text-brand">
        <Icon className="size-[22px]" />
      </span>
      <h3 className="m-0 font-display text-[19px] font-bold">{t(`features.${featureKey}.title`)}</h3>
      <p className="m-0 text-[14px] leading-[1.7] text-muted-foreground">{t(`features.${featureKey}.body`)}</p>
      <span className="mt-auto inline-flex items-center gap-[4px] pt-[6px] text-[14px] font-semibold text-brand">
        {t(`features.${featureKey}.cta`)}
        <ArrowUpRight className="size-[16px] transition-transform group-hover:translate-x-[2px] group-hover:-translate-y-[2px]" />
      </span>
    </Link>
  );
}

/** "What can Bon Voyage do" overview, led by the AI planner. */
export default function FeatureSection() {
  const { t } = useI18n();
  return (
    <section className="mx-auto w-[min(1180px,calc(100%-32px))] pt-[90px] max-tablet:pt-[60px]">
      <SectionHeading
        eyebrow={t('features.eyebrow')}
        title={t('features.title')}
        description={t('features.description')}
      />
      <div className="grid grid-cols-3 gap-[18px] max-laptop:grid-cols-2 max-mobile-lg:grid-cols-1">
        <Link
          to="/choose-date"
          className={`group relative col-span-2 flex min-h-[260px] flex-col justify-between overflow-hidden
            rounded-[24px] border-holo p-[30px] text-left [text-decoration:none] text-foreground shadow-card
            transition-all duration-200 hover:-translate-y-[3px] hover:shadow-glow max-mobile-lg:col-span-1`}
        >
          <div className="pointer-events-none absolute -right-[60px] -top-[60px] h-[240px] w-[240px] rounded-full bg-holo opacity-20 blur-[40px]" />
          <div className="relative flex flex-col gap-[12px]">
            <span className="inline-flex w-fit items-center gap-[6px] rounded-full bg-holo px-[12px] py-[5px] text-[12px] font-semibold text-white">
              <Sparkles className="size-[14px]" />
              {t('features.ai.badge')}
            </span>
            <h3 className="m-0 font-display text-[28px] font-bold leading-[1.25] max-tablet:text-[23px]">
              {t('features.ai.title1')}
              <br />
              <span className="text-holo">{t('features.ai.title2')}</span>
            </h3>
            <p className="m-0 max-w-[460px] text-[15px] leading-[1.7] text-muted-foreground">
              {t('features.ai.body')}
            </p>
          </div>
          <div className="relative mt-[22px] flex flex-wrap items-center gap-[8px]">
            {t('features.ai.chips').split(',').map((chip) => (
              <span key={chip} className="rounded-full border border-solid border-border bg-background px-[12px] py-[5px] text-[13px] font-medium">
                {chip}
              </span>
            ))}
            <span className="ml-auto inline-flex items-center gap-[4px] text-[15px] font-semibold text-brand max-mobile-lg:ml-0">
              {t('features.ai.cta')}
              <ArrowUpRight className="size-[17px] transition-transform group-hover:translate-x-[2px] group-hover:-translate-y-[2px]" />
            </span>
          </div>
        </Link>
        {FEATURES.map((feature) => (
          <FeatureCard
            key={feature.key}
            icon={feature.icon}
            featureKey={feature.key}
            to={feature.to}
          />
        ))}
      </div>
    </section>
  );
}
