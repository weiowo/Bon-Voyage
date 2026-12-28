import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import {
  DESTINATIONS, POST_TYPES, getAllPosts, type PostMeta,
} from '@/lib/blog';
import { pageMetadata } from '@/lib/seo';
import { AUTHOR } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'Weiwei 的旅行連結｜Bon Voyage',
  description: '最新文章、行程攻略與各地旅遊筆記，都在這裡。',
  path: '/links',
});

const MAX_TRIPS = 4;

function Row({ post }: { post: PostMeta }) {
  const destination = DESTINATIONS[post.destination];
  const kind = post.itineraryDays > 0 ? `${post.itineraryDays} 天行程` : POST_TYPES[post.type];
  return (
    <Link
      href={`/guides/${post.slug}`}
      className="flex min-h-[84px] items-center gap-[12px] rounded-[18px] bg-card p-[10px] text-foreground shadow-card outline outline-border [text-decoration:none] active:bg-muted"
    >
      <img src={post.coverUrl} alt="" loading="lazy" className="size-[64px] shrink-0 rounded-[12px] object-cover" />
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] text-muted-foreground">
          {`${destination?.flag ?? ''} ${destination?.name ?? post.destination} · ${kind}`}
        </span>
        <span className="mt-[2px] line-clamp-2 text-[15px] font-bold leading-[1.45]">{post.title}</span>
      </span>
      <ChevronRight className="size-[18px] shrink-0 text-muted-foreground" />
    </Link>
  );
}

const headingClass = 'm-0 mb-[10px] mt-[28px] text-[14px] font-bold text-muted-foreground';

/** Landing page for the Instagram and Threads bio link; it follows the article list by itself. */
export default function LinksPage() {
  const posts = getAllPosts();
  const latest = posts[0];
  const trips = posts.filter((post) => post.type === 'itinerary' && post !== latest).slice(0, MAX_TRIPS);
  const destinations = Object.entries(DESTINATIONS)
    .map(([id, destination]) => ({
      id, ...destination, count: posts.filter((post) => post.destination === id).length,
    }))
    .filter(({ count }) => count > 0);

  return (
    <main className="min-h-[100vh] bg-holo-wash">
      <div className="mx-auto w-[min(480px,calc(100%-32px))] pb-[48px] pt-[32px] text-left">
        <header className="text-center">
          {AUTHOR.photo && (
            <img src={AUTHOR.photo} alt="" className="mx-auto block size-[84px] rounded-full object-cover shadow-card" />
          )}
          <h1 className="m-0 mt-[12px] font-display text-[24px] font-bold text-foreground">{AUTHOR.name}</h1>
          <p className="m-0 mt-[4px] text-[14px] text-muted-foreground">{`@${AUTHOR.instagram}`}</p>
        </header>

        {latest && (
          <section>
            <h2 className={headingClass}>最新文章</h2>
            <Link
              href={`/guides/${latest.slug}`}
              className="block overflow-hidden rounded-[22px] bg-card text-foreground shadow-card outline outline-border [text-decoration:none]"
            >
              <img src={latest.coverUrl} alt="" fetchPriority="high" className="block aspect-[16/10] w-full object-cover" />
              <span className="block p-[16px]">
                <span className="block font-display text-[19px] font-bold leading-[1.4]">{latest.title}</span>
                <span className="mt-[6px] line-clamp-2 text-[14px] leading-[1.7] text-muted-foreground">{latest.description}</span>
              </span>
            </Link>
          </section>
        )}

        {trips.length > 0 && (
          <section>
            <h2 className={headingClass}>最新行程</h2>
            <div className="flex flex-col gap-[10px]">
              {trips.map((post) => <Row key={post.slug} post={post} />)}
            </div>
          </section>
        )}

        {destinations.length > 0 && (
          <section>
            <h2 className={headingClass}>依目的地找</h2>
            <div className="grid grid-cols-2 gap-[10px]">
              {destinations.map(({
                id, flag, name, count,
              }) => (
                <Link
                  key={id}
                  href={`/guides/destination/${id}`}
                  className="flex min-h-[52px] items-center gap-[8px] rounded-[16px] bg-card px-[14px] text-[15px] font-bold text-foreground shadow-card outline outline-border [text-decoration:none] active:bg-muted"
                >
                  <span aria-hidden="true">{flag}</span>
                  <span className="flex-1">{name}</span>
                  <span className="text-[13px] font-medium text-muted-foreground">{`${count} 篇`}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <Link
          href="/guides"
          className="mt-[28px] flex h-[52px] items-center justify-center rounded-[16px] bg-holo text-[16px] font-bold text-white [text-decoration:none]"
        >
          看全部攻略
        </Link>
      </div>
    </main>
  );
}
