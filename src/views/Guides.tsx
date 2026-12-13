'use client';

import React, { useState } from 'react';
import { DESTINATIONS, type PostMeta } from '@/lib/blog-meta';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import GUIDES from '@/data/guides';
import PostCard from '../components/Blog/PostCard';
import BlogHeader from '../components/Blog/BlogHeader';
import Footer from '../components/Footer';
import GuideCard from '../components/Guides/GuideCard';
import AuthorIntro from '../components/Guides/AuthorIntro';
import GuidesNav from '../components/Guides/GuidesNav';

const TAGS = [...new Set(GUIDES.flatMap((guide) => guide.tags))];

/** Guides list: written guides by destination, curated trip guides, and the author sidebar. */
export default function Guides({ posts = [] }: { posts?: PostMeta[] }) {
  const { t } = useI18n();
  const [tag, setTag] = useState<string>();
  const [destination, setDestination] = useState<string>();
  const destinations = Object.entries(DESTINATIONS)
    .filter(([slug]) => posts.some((p) => p.destination === slug));
  const shownPosts = destination ? posts.filter((p) => p.destination === destination) : posts;
  const filtered = tag ? GUIDES.filter((guide) => guide.tags.includes(tag)) : GUIDES;
  // Guides from a trip the author actually took come first.
  const shown = [...filtered].sort((a, b) => Number(Boolean(b.author)) - Number(Boolean(a.author)));

  const chip = (active: boolean) => cn(
    'h-[36px] rounded-full border border-solid px-[16px] text-[14px] font-semibold cursor-pointer transition-all',
    active ? 'border-transparent bg-holo text-white shadow-glow' : 'border-border bg-card text-foreground hover:border-primary',
  );

  return (
    <>
      <BlogHeader />
      <main className="min-h-[100vh] bg-holo-wash pt-[60px]">
        <GuidesNav posts={posts} />
        <section className="mx-auto w-[min(1180px,calc(100%-32px))] pt-[56px] text-center max-tablet:pt-[36px]">
          <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.22em] text-holo w-fit mx-auto">{t('guides.eyebrow')}</p>
          <h1 className="m-0 mt-[10px] font-display text-[clamp(32px,4.4vw,52px)] font-bold tracking-[-0.02em] text-foreground">
            {t('guides.title')}
          </h1>
          <p className="m-0 mx-auto mt-[12px] max-w-[620px] text-[16px] leading-[1.7] text-muted-foreground">
            {t('guides.description')}
          </p>
        </section>

        <div className="mx-auto mt-[40px] grid w-[min(1180px,calc(100%-32px))] items-start gap-[32px] laptop:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            {posts.length > 0 && (
              <section>
                <div className="flex flex-wrap gap-[8px]">
                  <button type="button" className={chip(!destination)} onClick={() => setDestination(undefined)}>{t('guides.all')}</button>
                  {destinations.map(([slug, d]) => (
                    <button key={slug} type="button" className={chip(destination === slug)} onClick={() => setDestination(slug)}>
                      {`${d.flag} ${d.name}`}
                    </button>
                  ))}
                </div>
                <div className="mt-[18px] grid grid-cols-2 gap-[20px] max-mobile-lg:grid-cols-1">
                  {shownPosts.map((post) => <PostCard key={post.slug} post={post} />)}
                </div>
              </section>
            )}

            <section className="mt-[48px]">
              <h2 className="m-0 font-display text-[24px] font-bold text-foreground">{t('guides.curatedTitle')}</h2>
              <div className="mt-[12px] flex flex-wrap gap-[8px]">
                <button type="button" className={chip(!tag)} onClick={() => setTag(undefined)}>{t('guides.all')}</button>
                {TAGS.map((name) => (
                  <button key={name} type="button" className={chip(tag === name)} onClick={() => setTag(name)}>
                    {name}
                  </button>
                ))}
              </div>
              <div className="mt-[18px] grid grid-cols-2 gap-[20px] pb-[20px] max-mobile-lg:grid-cols-1">
                {shown.map((guide) => <GuideCard key={guide.id} guide={guide} />)}
              </div>
            </section>
          </div>

          <AuthorIntro />
        </div>
        <Footer />
      </main>
    </>
  );
}
