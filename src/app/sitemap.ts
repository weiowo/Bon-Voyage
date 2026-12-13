import type { MetadataRoute } from 'next';
import GUIDES from '@/data/guides';
import { DESTINATIONS, getAllPosts, postsOf } from '@/lib/blog';
import { SITE_URL } from '@/lib/site';

/** Public pages for search engines: the home page, guides and every travel diary post. */
export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts();
  const latest = posts[0]?.updated ?? '2026-12-13';
  return [
    { url: SITE_URL, changeFrequency: 'weekly', priority: 1 },
    {
      url: `${SITE_URL}/blog`, lastModified: latest, changeFrequency: 'weekly', priority: 0.9,
    },
    ...Object.keys(DESTINATIONS)
      .filter((dest) => postsOf(dest).length > 0)
      .map((dest) => ({
        url: `${SITE_URL}/blog/destination/${dest}`,
        lastModified: postsOf(dest)[0].updated,
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      })),
    ...posts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: post.updated,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
    { url: `${SITE_URL}/guides`, changeFrequency: 'monthly', priority: 0.6 },
    ...GUIDES.map((guide) => ({
      url: `${SITE_URL}/guide?id=${guide.id}`,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
    { url: `${SITE_URL}/all-articles`, changeFrequency: 'daily', priority: 0.5 },
  ];
}
