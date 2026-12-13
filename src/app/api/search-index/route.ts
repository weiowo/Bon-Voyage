import { getAllPosts, DESTINATIONS, POST_TYPES } from '@/lib/blog';
import GUIDES from '@/data/guides';

// Built once at build time; the header search filters it in the browser.
export const dynamic = 'force-static';

export interface SearchItem {
  kind: 'post' | 'guide';
  title: string;
  description: string;
  meta: string;
  /** Extra words to match against (tags, country, intro). */
  text: string;
  href: string;
}

export function GET() {
  const posts: SearchItem[] = getAllPosts().map((post) => {
    const destination = DESTINATIONS[post.destination]?.name ?? '';
    return {
      kind: 'post',
      title: post.title,
      description: post.description,
      meta: `${destination} · ${POST_TYPES[post.type]}`,
      text: [destination, ...post.tags].join(' '),
      href: `/guides/${post.slug}`,
    };
  });
  const guides: SearchItem[] = GUIDES.map((guide) => ({
    kind: 'guide',
    title: guide.title,
    description: guide.subtitle,
    meta: `${guide.flag} ${guide.country} · ${guide.days} 天`,
    text: [guide.country, guide.intro, ...guide.tags].join(' '),
    href: `/guide?id=${guide.id}`,
  }));
  return Response.json({ items: [...guides, ...posts] });
}
