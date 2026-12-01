'use client';

import dynamic from 'next/dynamic';

// Rendered client-side only: the view relies on browser APIs (Firebase, window).
const GuideDetail = dynamic(() => import('@/views/GuideDetail'), { ssr: false });

export default function Page() {
  return <GuideDetail />;
}
