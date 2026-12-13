'use client';

import type { PostMeta } from '@/lib/blog-meta';
import { useI18n } from '@/lib/i18n';
import PostCard from '../components/Blog/PostCard';
import BlogHeader from '../components/Blog/BlogHeader';
import Footer from '../components/Footer';
import AuthorIntro from '../components/Guides/AuthorIntro';
import GuidesNav from '../components/Guides/GuidesNav';
import BackToTop from '../components/Guides/BackToTop';

/** Guides list: written guides by destination, plus the author sidebar. */
export default function Guides({ posts = [] }: { posts?: PostMeta[] }) {
  const { t } = useI18n();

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
        </section>

        <div className="mx-auto mt-[40px] grid w-[min(1180px,calc(100%-32px))] items-start gap-[32px] laptop:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            {posts.length > 0 && (
              <section className="grid grid-cols-2 gap-[20px] max-mobile-lg:grid-cols-1">
                {posts.map((post) => <PostCard key={post.slug} post={post} />)}
              </section>
            )}
          </div>

          <AuthorIntro />
        </div>
        <BackToTop />
        <Footer />
      </main>
    </>
  );
}
