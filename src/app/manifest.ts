import type { MetadataRoute } from 'next';

// Web app manifest: lets Bon Voyage be installed to the home screen / dock.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'BonVoyage',
    short_name: 'BonVoyage',
    description: '自助旅行攻略和行程規劃：看攻略、一鍵套用成自己的行程，和旅伴一起排行程、蒐集旅行護照章，用 360° 先逛目的地。',
    lang: 'zh-Hant',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#1b1e27',
    theme_color: '#1b1e27',
    categories: ['travel', 'lifestyle'],
    icons: [
      {
        src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any',
      },
      {
        src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any',
      },
      {
        src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable',
      },
    ],
    screenshots: [
      {
        src: '/screenshots/home-wide.webp', sizes: '1280x800', type: 'image/webp', form_factor: 'wide', label: '用地球儀挑下一個目的地',
      },
      {
        src: '/screenshots/guides-wide.webp', sizes: '1280x800', type: 'image/webp', form_factor: 'wide', label: '旅遊攻略：行程、住宿、交通',
      },
      {
        src: '/screenshots/vr-wide.webp', sizes: '1280x800', type: 'image/webp', form_factor: 'wide', label: '用 360° 先走一趟',
      },
      {
        src: '/screenshots/home-narrow.webp', sizes: '540x1169', type: 'image/webp', form_factor: 'narrow', label: '用地球儀挑下一個目的地',
      },
      {
        src: '/screenshots/guides-narrow.webp', sizes: '540x1169', type: 'image/webp', form_factor: 'narrow', label: '旅遊攻略：行程、住宿、交通',
      },
    ],
    shortcuts: [
      { name: '我的行程', url: '/my-schedules', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: '我的旅行護照', url: '/passport', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: '推薦行程', url: '/guides', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
