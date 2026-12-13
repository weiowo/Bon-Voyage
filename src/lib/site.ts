/** Canonical origin of the site, used for sitemaps, canonical links and share previews. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://bon-voyage-virid.vercel.app')
  .replace(/\/$/, '');

export const SITE_NAME = 'Bon Voyage';

/** The author of the travel diary. */
export const AUTHOR = {
  name: 'Weiwei',
  email: 'wutamy77@gmail.com',
  intro: '我是 Weiwei，喜歡用自助的方式旅行，把這些經驗整理成攻略，給想出發又怕踩雷的人參考。',
  instagram: 'wei.travel.diary',
  instagramUrl: 'https://www.instagram.com/wei.travel.diary/',
  /** Avatar beside the bio. Put the file in public/images/author/ and set its path here. */
  photo: '/images/author/avatar.jpg' as string | undefined,
  /** Large profile photo for the guides sidebar (a wider, unzoomed shot). */
  profilePhoto: '/images/author/blue-lagoon.jpg' as string | undefined,
  /** Travel photos for the guides page. Put files in public/images/author/ and list their paths. */
  photos: [] as string[],
};
