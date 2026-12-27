import { getAllPosts } from '@/lib/blog';
import { AUTHOR, SITE_URL } from '@/lib/site';

const esc = (s: string) => s
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Built with the pages, so the feed never lists a scheduled post before its page exists.
export const dynamic = 'force-static';

/** RSS feed of the written guides, newest first. */
export function GET() {
  const items = getAllPosts().slice(0, 50).map((post) => `<item>
<title>${esc(post.title)}</title>
<link>${SITE_URL}/guides/${post.slug}</link>
<guid isPermaLink="true">${SITE_URL}/guides/${post.slug}</guid>
<pubDate>${new Date(post.date).toUTCString()}</pubDate>
<description>${esc(post.description)}</description>
</item>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>Bon Voyage 旅遊攻略</title>
<link>${SITE_URL}</link>
<description>${esc(AUTHOR.intro)}</description>
<language>zh-TW</language>
${items}
</channel></rss>`;
  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
