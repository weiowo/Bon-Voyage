'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { DESTINATIONS, REGIONS, type PostMeta } from '@/lib/blog-meta';
import { cn } from '@/lib/utils';

/** Short menu label: the part of a title before the first「｜」. */
const shortTitle = (title: string) => title.split('｜')[0];

const itemClass = 'flex h-[46px] items-center gap-[4px] whitespace-nowrap px-[10px] text-[15px] font-semibold text-white [text-decoration:none] hover:bg-white/10 laptop:px-[18px]';
// The bar uses the logo's gradient; dropdowns use a solid violet so the white text reads well.
const navBg = 'bg-holo';
const panelClass = 'bg-[#4a2fc4] text-white shadow-card';

/**
 * Category bar for the guides section, styled like a travel-guide site menu:
 * region → country → guides. Regions and countries show up on their own once
 * they have guides, so new ones only need an entry in blog-meta.ts.
 */
export default function GuidesNav({ posts }: { posts: PostMeta[] }) {
  const [openRegion, setOpenRegion] = useState<string>();

  const regions = Object.entries(REGIONS)
    .map(([slug, name]) => ({
      slug,
      name,
      countries: Object.entries(DESTINATIONS)
        .filter(([, d]) => d.region === slug)
        .map(([dest, d]) => ({ dest, d, items: posts.filter((p) => p.destination === dest) }))
        .filter((c) => c.items.length > 0),
    }))
    .filter((r) => r.countries.length > 0);

  return (
    <nav aria-label="攻略分類" className={cn('relative text-white', navBg)}>
      <ul className="m-0 mx-auto flex w-[min(1180px,calc(100%-16px))] list-none flex-wrap items-stretch justify-start p-0 laptop:w-[min(1180px,calc(100%-32px))] laptop:justify-center">
        <li>
          <Link href="/guides" className={itemClass}>全部攻略</Link>
        </li>
        {regions.map((region) => (
          <li key={region.slug} className="group/region laptop:relative">
            <button
              type="button"
              aria-expanded={openRegion === region.slug}
              onClick={() => setOpenRegion(openRegion === region.slug ? undefined : region.slug)}
              className={cn(itemClass, 'cursor-pointer border-0 bg-transparent')}
            >
              {region.name}
              <ChevronDown className="size-[14px] transition-transform group-hover/region:rotate-180" />
            </button>
            <ul
              className={cn(
                'absolute left-[8px] right-[8px] top-full z-50 m-0 list-none p-0 py-[6px] laptop:left-0 laptop:right-auto laptop:w-[240px]',
                panelClass,
                openRegion === region.slug ? 'block' : 'hidden',
                'laptop:hidden laptop:group-hover/region:block',
              )}
            >
              {region.countries.map(({ dest, d, items }) => (
                <li key={dest} className="group/country relative">
                  <Link
                    href={`/guides/destination/${dest}`}
                    className="flex items-center justify-between px-[18px] py-[10px] text-[15px] font-semibold text-white [text-decoration:none] hover:bg-white/10"
                  >
                    {`${d.flag} ${d.name}`}
                    <ChevronRight className="size-[14px] laptop:block hidden" />
                  </Link>
                  <ul
                    className={cn(
                      'm-0 list-none p-0 py-[4px] pl-[18px] laptop:absolute laptop:left-full laptop:top-0 laptop:hidden laptop:min-w-[300px] laptop:pl-0',
                      panelClass,
                      'laptop:group-hover/country:block',
                    )}
                  >
                    {items.map((post) => (
                      <li key={post.slug}>
                        <Link
                          href={`/guides/${post.slug}`}
                          className="block px-[18px] py-[8px] text-left text-[14px] leading-[1.5] text-white/90 [text-decoration:none] hover:bg-white/10 hover:text-white"
                        >
                          {shortTitle(post.title)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </nav>
  );
}
