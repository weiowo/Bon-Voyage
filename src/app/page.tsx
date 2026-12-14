import type { Metadata } from 'next';
import { getAllPosts } from '@/lib/blog';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import { pageMetadata } from '@/lib/seo';
import HomeEntry from '@/components/Home/HomeEntry';

export const metadata: Metadata = pageMetadata({
  title: 'Weiwei 的旅遊攻略｜Bon Voyage 旅遊查詢、行程規劃',
  description: '自助旅行攻略：行程怎麼排、住哪裡、怎麼買票、花多少錢。冰島、北歐、土耳其、清邁，一鍵套用到你的行程。',
  path: '/',
});

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  alternateName: 'Weiwei 的旅遊攻略',
  url: SITE_URL,
  inLanguage: 'zh-TW',
};

export default function Page() {
  // Itinerary articles first, then the newest other articles to fill the row.
  const all = getAllPosts();
  const guidePosts = [
    ...all.filter((post) => post.itineraryDays > 0),
    ...all.filter((post) => post.itineraryDays === 0),
  ].slice(0, 3);
  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />
      <HomeEntry guidePosts={guidePosts} />
    </>
  );
}
