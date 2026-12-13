'use client';

import dynamic from 'next/dynamic';
import { useCurrentLatLng } from '@/app/providers';
import type { PostMeta } from '@/lib/blog-meta';

// Rendered client-side only: the view relies on browser APIs (Google Maps, Firebase, window).
const Home = dynamic(() => import('@/views/Home'), { ssr: false });

/** Client wrapper for the home page; receives the guide articles from the server page. */
export default function HomeEntry({ guidePosts }: { guidePosts: PostMeta[] }) {
  const currentLatLng = useCurrentLatLng();
  return <Home currentLatLng={currentLatLng} guidePosts={guidePosts} />;
}
