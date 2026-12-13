import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { DESTINATIONS, type PostMeta } from '@/lib/blog-meta';

/** Short menu label: the part of a title before the first「｜」. */
const shortTitle = (title: string) => title.split('｜')[0];

/**
 * Category bar for the guides section. Each destination opens a dropdown
 * listing its guides. Destinations appear automatically once they have posts.
 */
export default function GuidesNav({ posts }: { posts: PostMeta[] }) {
  const groups = Object.entries(DESTINATIONS)
    .map(([slug, d]) => ({ slug, d, items: posts.filter((p) => p.destination === slug) }))
    .filter((g) => g.items.length > 0);

  return (
    <nav aria-label="攻略分類" className="relative bg-primary text-white">
      <ul className="mx-auto flex w-[min(1180px,calc(100%-16px))] list-none flex-wrap items-stretch justify-center p-0 laptop:w-[min(1180px,calc(100%-32px))]">
        <li>
          <Link href="/guides" className="flex h-[46px] items-center px-[10px] text-[15px] font-semibold [text-decoration:none] hover:bg-black/10 laptop:px-[18px]">
            全部攻略
          </Link>
        </li>
        {groups.map(({ slug, d, items }) => (
          <li key={slug} className="group laptop:relative">
            <Link
              href={`/guides/destination/${slug}`}
              className="flex h-[46px] items-center gap-[4px] px-[10px] text-[15px] font-semibold [text-decoration:none] hover:bg-black/10 laptop:px-[18px]"
            >
              {`${d.flag} ${d.name}`}
              <ChevronDown className="size-[14px] transition-transform group-hover:rotate-180" />
            </Link>
            <div className="invisible absolute left-[8px] right-[8px] top-full z-50 bg-primary laptop:left-0 laptop:right-auto laptop:min-w-[280px] opacity-0 shadow-card transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              <ul className="m-0 list-none py-[6px]">
                {items.map((post) => (
                  <li key={post.slug}>
                    <Link
                      href={`/guides/${post.slug}`}
                      className="block px-[18px] py-[9px] text-[14px] leading-[1.5] [text-decoration:none] hover:bg-black/10"
                    >
                      {shortTitle(post.title)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>
    </nav>
  );
}
