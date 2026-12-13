import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo';
import {
  DESTINATIONS, POST_TYPES, getAllPosts, postsOf,
} from '@/lib/blog';
import BlogHeader from '@/components/Blog/BlogHeader';
import Footer from '@/components/Footer';
import PostCard from '@/components/Blog/PostCard';
import AuthorBox from '@/components/Blog/AuthorBox';
import GuidesNav from '@/components/Guides/GuidesNav';
import BackToTop from '@/components/Guides/BackToTop';

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(DESTINATIONS)
    .filter((dest) => postsOf(dest).length > 0)
    .map((dest) => ({ dest }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ dest: string }> },
): Promise<Metadata> {
  const { dest } = await params;
  const d = DESTINATIONS[dest];
  if (!d) return {};
  return pageMetadata({
    title: `${d.name}旅遊攻略｜Weiwei 的旅遊攻略`,
    description: `${d.name}的行程、交通、住宿、景點與必買清單。${d.intro}`,
    path: `/guides/destination/${dest}`,
  });
}

export default async function DestinationPage({ params }: { params: Promise<{ dest: string }> }) {
  const { dest } = await params;
  const d = DESTINATIONS[dest];
  const posts = postsOf(dest);
  if (!d || posts.length === 0) notFound();
  const types = [...new Set(posts.map((p) => p.type))];
  return (
    <>
      <BlogHeader />
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd([
            ['攻略', '/guides'],
            [d.name, `/guides/destination/${dest}`],
          ])),
        }}
      />
      <main className="min-h-[100vh] bg-holo-wash pt-[60px]">
        <GuidesNav posts={getAllPosts()} />
        <div className="mx-auto w-[min(1180px,calc(100%-32px))] pt-[36px] text-left">
          <nav aria-label="breadcrumb" className="flex items-center gap-[4px] text-[13px] text-muted-foreground">
            <Link href="/guides" className="text-muted-foreground [text-decoration:none] hover:text-foreground">攻略</Link>
            <ChevronRight className="size-[14px]" />
            <span className="text-foreground">{d.name}</span>
          </nav>
          <h1 className="m-0 mt-[14px] font-display text-[clamp(30px,4vw,46px)] font-bold tracking-[-0.02em] text-foreground">
            {`${d.flag} ${d.name}旅遊攻略`}
          </h1>
          <p className="m-0 mt-[10px] max-w-[680px] text-[16px] leading-[1.8] text-muted-foreground">
            {`${d.intro} 共 ${posts.length} 篇：${types.map((t) => POST_TYPES[t]).join('、')}。`}
          </p>
          <div className="mt-[28px] grid grid-cols-3 gap-[20px] max-laptop:grid-cols-2 max-mobile-lg:grid-cols-1">
            {posts.map((post) => <PostCard key={post.slug} post={post} />)}
          </div>
          <AuthorBox className="mt-[36px]" />
        </div>
        <BackToTop />
        <Footer />
      </main>
    </>
  );
}
