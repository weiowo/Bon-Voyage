/** Canonical origin of the site, used for sitemaps, canonical links and share previews. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://bon-voyage-virid.vercel.app')
  .replace(/\/$/, '');

export const SITE_NAME = 'Bon Voyage';

/** The author of the travel diary. */
export const AUTHOR = {
  name: 'Weiwei',
  instagram: 'wei.travel.diary',
  instagramUrl: 'https://www.instagram.com/wei.travel.diary/',
};
