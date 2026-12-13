import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { DM_Sans, Space_Grotesk } from 'next/font/google';
import type { ReactNode } from 'react';
import Providers from './providers';
import { SITE_URL } from '../lib/site';
import { DEFAULT_OG_IMAGE } from '../lib/seo';
import './globals.css';
// Shared modal/loader classes used by several views; CRA loaded all CSS globally.
import '../views/animation.css';

const GTM_ID = 'GTM-55NW77Z';

// Latin text uses these; Chinese falls back to the system CJK font in --font-sans.
const body = DM_Sans({ subsets: ['latin'], variable: '--font-body', display: 'swap' });
const heading = Space_Grotesk({ subsets: ['latin'], variable: '--font-heading', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Weiwei 的旅遊攻略｜Bon Voyage',
  description: '自助旅行攻略：行程怎麼排、住哪裡、怎麼買票、花多少錢。冰島、北歐、土耳其、清邁，一鍵套用到你的行程。',
  applicationName: 'Bon Voyage',
  authors: [{ name: 'Weiwei', url: 'https://www.instagram.com/wei.travel.diary/' }],
  creator: 'Weiwei',
  alternates: { types: { 'application/rss+xml': '/feed.xml' } },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    siteName: 'Bon Voyage',
    locale: 'zh_TW',
    title: 'Weiwei 的旅遊攻略｜Bon Voyage',
    description: '自助旅行攻略：行程怎麼排、住哪裡、怎麼買票、花多少錢。一鍵套用到你的行程。',
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630 }],
  },
  twitter: { card: 'summary_large_image', images: [DEFAULT_OG_IMAGE] },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/icons/apple-touch-icon.png',
  },
  // The manifest comes from app/manifest.ts.
  appleWebApp: { capable: true, title: 'Bon Voyage', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  // The site starts out dark on every device.
  themeColor: '#1b1e27',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // next-themes sets the `dark` class on <html> before hydration.
    <html lang="zh-Hant" className={`${body.variable} ${heading.variable}`} suppressHydrationWarning>
      <head>
        <Script id="gtm" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');`}
        </Script>
      </head>
      <body>
        <noscript>
          <iframe
            title="gtm"
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>
        <div className="App">
          <Providers>{children}</Providers>
        </div>
      </body>
    </html>
  );
}
