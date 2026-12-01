import React from 'react';
import { BookOpen, Plane } from 'lucide-react';
import { Link } from '@/lib/router';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';

/** Closing banner on the home page. */
export default function CallToAction() {
  const { t } = useI18n();
  return (
    <section className="mx-auto w-[min(1180px,calc(100%-32px))] pt-[100px] max-tablet:pt-[70px]">
      <div className="relative overflow-hidden rounded-[32px] bg-holo px-[40px] py-[56px] text-center text-white shadow-glow max-tablet:px-[22px] max-tablet:py-[40px]">
        <div className="pointer-events-none absolute inset-[0] opacity-30 [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:20px_20px]" />
        <Plane className="relative mx-auto size-[36px] -rotate-45 opacity-90" />
        <h2 className="relative m-0 mt-[14px] font-display text-[36px] font-bold tracking-[-0.02em] max-tablet:text-[27px]">
          {t('cta.title')}
        </h2>
        <p className="relative m-0 mx-auto mt-[10px] max-w-[520px] text-[16px] leading-[1.7] text-white/90">
          {t('cta.body')}
        </p>
        <div className="relative mt-[26px] flex flex-wrap justify-center gap-[12px]">
          <Link
            to="/choose-date"
            className={cn(buttonVariants({ size: 'lg' }), 'bg-white text-[#14151a] [text-decoration:none] hover:shadow-card')}
          >
            <Plane className="-rotate-45" />
            {t('cta.create')}
          </Link>
          <Link
            to="/all-articles"
            className={cn(buttonVariants({ size: 'lg' }), 'bg-white/15 text-white border border-solid border-white/50 backdrop-blur-md [text-decoration:none] hover:bg-white/25')}
          >
            <BookOpen />
            {t('cta.stories')}
          </Link>
        </div>
      </div>
    </section>
  );
}
