import type { Metadata } from 'next';
import Guides from '@/views/Guides';
import { getAllPosts } from '@/lib/blog';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Bon Voyage 攻略｜行程、租車、住宿與必買清單',
  description: '每天怎麼排、住哪裡、怎麼買票、花多少錢。冰島、土耳其、清邁、北歐的完整攻略，可以一鍵套用到你的行程。',
  alternates: { canonical: `${SITE_URL}/guides` },
};

/** Guides list: the author's written guides (read at build time) plus curated trip guides. */
export default function Page() {
  return <Guides posts={getAllPosts()} />;
}
