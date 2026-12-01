'use client';

import dynamic from 'next/dynamic';

// Signing in happens in a dialog; this route just opens it over a short intro.
const SiteHeader = dynamic(() => import('@/components/Headers/SiteHeader'), { ssr: false });
const SignInGate = dynamic(() => import('@/components/Auth/SignInGate'), { ssr: false });

export default function Page() {
  return (
    <>
      <SiteHeader />
      <SignInGate />
    </>
  );
}
