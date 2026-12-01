'use client';

import dynamic from 'next/dynamic';

// Rendered client-side only: the view relies on browser APIs (Firebase, window).
const Guides = dynamic(() => import('@/views/Guides'), { ssr: false });

export default function Page() {
  return <Guides />;
}
