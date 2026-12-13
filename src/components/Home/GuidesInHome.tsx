import React from 'react';
import { Link } from '@/lib/router';
import { useI18n } from '@/lib/i18n';
import type { PostMeta } from '@/lib/blog-meta';
import GUIDES from '@/data/guides';
import GuideCard from '../Guides/GuideCard';
import PostCard from '../Blog/PostCard';
import SectionHeading from './SectionHeading';

/**
 * Three featured guides on the home page: itinerary articles first, then the
 * remaining trip templates to fill the row.
 */
export default function GuidesInHome({ posts = [] }: { posts?: PostMeta[] }) {
  const { t } = useI18n();
  const featured = posts.slice(0, 3);
  const templates = GUIDES.slice(0, 3 - featured.length);
  return (
    <section className="mx-auto w-[min(1180px,calc(100%-32px))] pt-[100px] max-tablet:pt-[70px]">
      <SectionHeading
        eyebrow={t('guides.eyebrow')}
        title={t('guides.homeTitle')}
        description={t('guides.homeDescription')}
      />
      <div className="grid grid-cols-3 gap-[18px] max-laptop:grid-cols-2 max-mobile-lg:grid-cols-1">
        {featured.map((post) => <PostCard key={post.slug} post={post} />)}
        {templates.map((guide) => <GuideCard key={guide.id} guide={guide} />)}
      </div>
      <div className="mt-[24px] text-center">
        <Link
          to="/guides"
          className={`inline-flex h-[44px] items-center rounded-full border border-solid border-border bg-card
            px-[22px] text-[15px] font-semibold text-foreground [text-decoration:none] transition-all
            hover:border-primary hover:text-brand hover:shadow-glow`}
        >
          {t('guides.viewAll')}
        </Link>
      </div>
    </section>
  );
}
