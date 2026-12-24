import type { NextConfig } from 'next';

// NEXT_PUBLIC_* values are baked into the client bundle at build time. If the
// Maps key is missing, the site still builds but every map loads without a key
// ("For development purposes only", REQUEST_DENIED). Fail production builds
// on Vercel instead of shipping that.
if (process.env.VERCEL_ENV === 'production' && !process.env.NEXT_PUBLIC_GOOGLE_API_KEY) {
  throw new Error(
    'NEXT_PUBLIC_GOOGLE_API_KEY is not set for this Vercel production build. '
    + 'Add it under Project Settings → Environment Variables (Production), then redeploy.',
  );
}

const nextConfig: NextConfig = {
  async redirects() {
    // The travel diary moved under the guides; keep the old addresses working.
    return [
      { source: '/blog', destination: '/guides', permanent: true },
      { source: '/guides/destination/taiwan', destination: '/guides/destination/yunlin', permanent: false },
      { source: '/blog/:path*', destination: '/guides/:path*', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        // Browsers must always fetch the service worker fresh, or updates stall.
        source: '/sw.js',
        headers: [
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
