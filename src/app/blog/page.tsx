import type { Metadata } from 'next';
import Link from 'next/link';
import InstagramIcon from '@/components/Blog/InstagramIcon';
import { AUTHOR, SITE_URL } from '@/lib/site';
import { DESTINATIONS, getAllPosts, postsOf } from '@/lib/blog';
import SiteHeader from '@/components/Headers/SiteHeader';
import Footer from '@/components/Footer';
import PostCard from '@/components/Blog/PostCard';

export const metadata: Metadata = {
  title: `${AUTHOR.blogName}｜旅遊攻略與心得`,
  description: `${AUTHOR.intro} 冰島、土耳其、清邁、北歐的行程、租車、住宿與必買清單。`,
  alternates: { canonical: `${SITE_URL}/blog` },
};

/** The travel diary: guides and notes written by the author. */
export default function BlogIndex() {
  const posts = getAllPosts();
  const destinations = Object.entries(DESTINATIONS).filter(([slug]) => postsOf(slug).length > 0);
  return (
    <>
      <SiteHeader />
      <main className="min-h-[100vh] bg-holo-wash pt-[60px]">
        <section className="mx-auto w-[min(1180px,calc(100%-32px))] pt-[56px] text-center max-tablet:pt-[36px]">
          <p className="m-0 mx-auto w-fit text-[12px] font-semibold uppercase tracking-[0.22em] text-holo">TRAVEL DIARY</p>
          <h1 className="m-0 mt-[10px] font-display text-[clamp(32px,4.4vw,52px)] font-bold tracking-[-0.02em] text-foreground">
            {AUTHOR.blogName}
          </h1>
          <p className="m-0 mx-auto mt-[12px] max-w-[620px] text-[16px] leading-[1.8] text-muted-foreground">{AUTHOR.intro}</p>
          <a
            href={AUTHOR.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mx-auto mt-[16px] inline-flex h-[38px] items-center gap-[6px] rounded-full border border-solid border-border bg-card px-[16px] text-[14px] font-semibold text-foreground [text-decoration:none] hover:border-primary"
          >
            <InstagramIcon className="size-[16px]" />
            {`@${AUTHOR.instagram}`}
          </a>
          <div className="mt-[26px] flex flex-wrap justify-center gap-[8px]">
            {destinations.map(([slug, d]) => (
              <Link
                key={slug}
                href={`/blog/destination/${slug}`}
                className="inline-flex h-[36px] items-center gap-[6px] rounded-full border border-solid border-border bg-card px-[16px] text-[14px] font-semibold text-foreground [text-decoration:none] transition-all hover:border-primary"
              >
                {`${d.flag} ${d.name}`}
              </Link>
            ))}
          </div>
        </section>
        <section className="mx-auto mt-[36px] grid w-[min(1180px,calc(100%-32px))] grid-cols-3 gap-[20px] pb-[20px] max-laptop:grid-cols-2 max-mobile-lg:grid-cols-1">
          {posts.map((post) => <PostCard key={post.slug} post={post} />)}
        </section>
        <Footer />
      </main>
    </>
  );
}
