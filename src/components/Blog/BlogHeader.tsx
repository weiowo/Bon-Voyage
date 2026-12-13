import { Suspense } from 'react';
import SiteHeader from '@/components/Headers/SiteHeader';

/**
 * The site header reads the URL on the client, which a statically generated
 * page must wrap in Suspense; the placeholder keeps the layout from jumping.
 */
export default function BlogHeader() {
  return (
    <Suspense
      fallback={<div className="fixed inset-x-[0] top-[0] z-[2000] h-[60px] border-b border-solid border-border border-x-0 border-t-0 bg-glass" />}
    >
      <SiteHeader />
    </Suspense>
  );
}
