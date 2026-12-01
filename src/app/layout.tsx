import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { DM_Sans, Space_Grotesk } from 'next/font/google';
import type { ReactNode } from 'react';
import Providers from './providers';
import './globals.css';
// Shared modal/loader classes used by several views; CRA loaded all CSS globally.
import '../views/animation.css';

const GTM_ID = 'GTM-55NW77Z';

// Latin text uses these; Chinese falls back to the system CJK font in --font-sans.
const body = DM_Sans({ subsets: ['latin'], variable: '--font-body', display: 'swap' });
const heading = Space_Grotesk({ subsets: ['latin'], variable: '--font-heading', display: 'swap' });

export const metadata: Metadata = {
  title: 'Bon Voyage--旅遊查詢、行程規劃',
  description: 'A world exploring and trip planning website.',
  applicationName: 'Bon Voyage',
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
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f7fa' },
    { media: '(prefers-color-scheme: dark)', color: '#1b1e27' },
  ],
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
