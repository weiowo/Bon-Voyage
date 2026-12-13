import type { Metadata } from 'next';
import { SITE_NAME, SITE_URL } from './site';

/** 1200×630 share image used when a page has no photo of its own. */
export const DEFAULT_OG_IMAGE = `${SITE_URL}/images/og-default-v2.png`;

interface PageSeo {
  title: string;
  description: string;
  /** Path on this site, e.g. "/guides". */
  path: string;
  image?: string;
}

/** Title, description, canonical, Open Graph and Twitter card for one page. */
export function pageMetadata({
  title, description, path, image = DEFAULT_OG_IMAGE,
}: PageSeo): Metadata {
  const url = `${SITE_URL}${path}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website', url, title, description, siteName: SITE_NAME, locale: 'zh_TW', images: [{ url: image }],
    },
    twitter: {
      card: 'summary_large_image', title, description, images: [image],
    },
  };
}

/** schema.org BreadcrumbList from [name, path] pairs. */
export function breadcrumbJsonLd(items: [string, string][]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({
      '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}${path}`,
    })),
  };
}
