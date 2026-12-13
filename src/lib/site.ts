/** Canonical origin of the site, used for sitemaps, canonical links and share previews. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://bon-voyage-virid.vercel.app')
  .replace(/\/$/, '');

export const SITE_NAME = 'Bon Voyage';

/** The author of the travel diary. */
export const AUTHOR = {
  name: 'Wei',
  blogName: 'Wei 的旅遊日記',
  instagram: 'wei.travel.diary',
  instagramUrl: 'https://www.instagram.com/wei.travel.diary/',
  intro: '把自己走過的路線整理成攻略：每天怎麼排、住哪裡、怎麼買票、花了多少錢。',
};
