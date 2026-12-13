/** Canonical origin of the site, used for sitemaps, canonical links and share previews. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://bon-voyage-virid.vercel.app')
  .replace(/\/$/, '');

export const SITE_NAME = 'Bon Voyage';

/** The author of the travel diary. */
export const AUTHOR = {
  name: 'Weiwei',
  email: 'wutamy77@gmail.com',
  intro: '我是 Weiwei，走訪冰島、土耳其、清邁與北歐，把實際走過的路線整理成攻略，給準備自助旅行的人參考。',
  instagram: 'wei.travel.diary',
  instagramUrl: 'https://www.instagram.com/wei.travel.diary/',
};
