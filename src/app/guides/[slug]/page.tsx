/* eslint-disable react/no-danger -- the HTML comes from our own markdown files at build time */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  CalendarDays, ChevronRight, Clock, ListOrdered, Route,
} from 'lucide-react';
import { AUTHOR, SITE_NAME, SITE_URL } from '@/lib/site';
import {
  DESTINATIONS, POST_TYPES, getAllPosts, getPost, postsOf,
} from '@/lib/blog';
import { findGuide } from '@/data/guides';
import BlogHeader from '@/components/Blog/BlogHeader';
import Footer from '@/components/Footer';
import PostCard from '@/components/Blog/PostCard';
import AuthorBox from '@/components/Blog/AuthorBox';

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  const url = `${SITE_URL}/guides/${slug}`;
  const image = post.coverUrl.startsWith('/') ? `${SITE_URL}${post.coverUrl}` : post.coverUrl;
  return {
    title: `${post.title}｜Bon Voyage 攻略`,
    description: post.description,
    keywords: [DESTINATIONS[post.destination]?.name, POST_TYPES[post.type], ...post.tags]
      .filter((k): k is string => Boolean(k)),
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      url,
      title: post.title,
      description: post.description,
      siteName: SITE_NAME,
      locale: 'zh_TW',
      images: [{ url: image }],
      publishedTime: post.date,
      modifiedTime: post.updated,
      authors: [AUTHOR.name],
    },
    twitter: { card: 'summary_large_image', title: post.title, description: post.description },
  };
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  const destination = DESTINATIONS[post.destination];
  const guide = post.guide ? findGuide(post.guide) : undefined;
  const related = postsOf(post.destination).filter((p) => p.slug !== post.slug).slice(0, 3);
  const image = post.coverUrl.startsWith('/') ? `${SITE_URL}${post.coverUrl}` : post.coverUrl;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    image,
    datePublished: post.date,
    dateModified: post.updated,
    inLanguage: 'zh-TW',
    author: { '@type': 'Person', name: AUTHOR.name, url: AUTHOR.instagramUrl },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    mainEntityOfPage: `${SITE_URL}/guides/${post.slug}`,
  };

  return (
    <>
      <BlogHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="min-h-[100vh] bg-background pb-[20px] pt-[60px]">
        <article className="mx-auto w-[min(1100px,calc(100%-32px))] pt-[32px] text-left">
          <nav aria-label="breadcrumb" className="flex flex-wrap items-center gap-[4px] text-[13px] text-muted-foreground">
            <Link href="/guides" className="text-muted-foreground [text-decoration:none] hover:text-foreground">攻略</Link>
            <ChevronRight className="size-[14px]" />
            <Link href={`/guides/destination/${post.destination}`} className="text-muted-foreground [text-decoration:none] hover:text-foreground">
              {destination?.name ?? post.destination}
            </Link>
          </nav>
          <header className="mt-[16px] max-w-[820px]">
            <span className="inline-block rounded-full bg-holo px-[12px] py-[4px] text-[12px] font-bold text-white">{POST_TYPES[post.type]}</span>
            <h1 className="m-0 mt-[12px] font-display text-[clamp(28px,4vw,44px)] font-bold leading-[1.25] tracking-[-0.02em] text-foreground">
              {post.title}
            </h1>
            <p className="m-0 mt-[12px] text-[17px] leading-[1.8] text-muted-foreground">{post.description}</p>
            <p className="m-0 mt-[14px] flex flex-wrap items-center gap-x-[16px] gap-y-[4px] text-[13px] text-muted-foreground">
              <span className="font-semibold text-foreground">{AUTHOR.name}</span>
              <span className="inline-flex items-center gap-[4px]">
                <CalendarDays className="size-[13px]" />
                {`更新 ${post.updated.replaceAll('-', '/')}`}
              </span>
              <span className="inline-flex items-center gap-[4px]">
                <Clock className="size-[13px]" />
                {`約 ${post.minutes} 分鐘`}
              </span>
            </p>
          </header>
          <img
            src={post.coverUrl}
            alt={post.title}
            className="mt-[24px] aspect-[16/8] w-full rounded-[24px] object-cover shadow-card"
          />
          {post.coverCredit && (
            <p className="m-0 mt-[6px] text-right text-[12px] text-muted-foreground">
              封面圖片來源：
              <a href={post.coverCredit} target="_blank" rel="noopener noreferrer" className="text-muted-foreground">Wikimedia Commons</a>
            </p>
          )}

          <div className="mt-[32px] grid grid-cols-[minmax(0,1fr)_280px] gap-[48px] max-laptop:grid-cols-1">
            <div className="min-w-0 max-w-[760px]">
              {guide && (
                <Link
                  href={`/guide?id=${guide.id}`}
                  className="mb-[24px] flex items-center gap-[12px] rounded-[18px] border border-dashed border-primary/40 bg-primary/5 p-[14px] text-foreground [text-decoration:none] transition-colors hover:bg-primary/10"
                >
                  <span className="flex size-[42px] shrink-0 items-center justify-center rounded-[12px] bg-holo text-white">
                    <Route className="size-[20px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold">把這條路線套用到你的行程</span>
                    <span className="block text-[13px] text-muted-foreground">{`${guide.title}：選好出發日，一鍵建立 ${guide.days} 天行程`}</span>
                  </span>
                  <ChevronRight className="size-[18px] shrink-0 text-brand" />
                </Link>
              )}
              {post.toc.length > 2 && (
                <details className="mb-[24px] rounded-[16px] bg-muted p-[14px] laptop:hidden max-laptop:block">
                  <summary className="cursor-pointer text-[14px] font-bold text-foreground">本文目錄</summary>
                  <ol className="m-0 mt-[8px] list-none p-0">
                    {post.toc.map((item) => (
                      <li key={item.id}>
                        <a href={`#${item.id}`} className="block py-[4px] text-[14px] text-muted-foreground [text-decoration:none] hover:text-brand">{item.text}</a>
                      </li>
                    ))}
                  </ol>
                </details>
              )}
              <div className="post-body" dangerouslySetInnerHTML={{ __html: post.html }} />
              {post.hasCommercialLinks && (
                <p className="m-0 mt-[28px] rounded-[14px] bg-muted p-[14px] text-[13px] leading-[1.8] text-muted-foreground">
                  文中的訂房與票券連結會帶你到 Booking.com、Agoda、Klook、KKday 的搜尋結果，方便比價；價格與空房以各平台頁面為準。
                </p>
              )}
              <AuthorBox className="mt-[32px] laptop:hidden" />
            </div>
            <aside className="max-laptop:hidden">
              <div className="sticky top-[84px] flex flex-col gap-[16px]">
                {post.toc.length > 2 && (
                  <nav aria-label="本文目錄" className="rounded-[18px] bg-card p-[16px] shadow-card outline outline-border">
                    <p className="m-0 mb-[8px] flex items-center gap-[6px] text-[13px] font-bold text-foreground">
                      <ListOrdered className="size-[15px] text-brand" />
                      本文目錄
                    </p>
                    <ol className="m-0 list-none p-0">
                      {post.toc.map((item) => (
                        <li key={item.id}>
                          <a href={`#${item.id}`} className="block py-[5px] text-[13px] leading-[1.5] text-muted-foreground [text-decoration:none] hover:text-brand">{item.text}</a>
                        </li>
                      ))}
                    </ol>
                  </nav>
                )}
                <AuthorBox className="flex-wrap" />
              </div>
            </aside>
          </div>

          {related.length > 0 && (
            <section className="mt-[48px]">
              <h2 className="m-0 mb-[16px] font-display text-[22px] font-bold text-foreground">{`更多${destination?.name ?? ''}攻略`}</h2>
              <div className="grid grid-cols-3 gap-[20px] max-laptop:grid-cols-2 max-mobile-lg:grid-cols-1">
                {related.map((p) => <PostCard key={p.slug} post={p} />)}
              </div>
            </section>
          )}
        </article>
        <Footer />
      </main>
    </>
  );
}
