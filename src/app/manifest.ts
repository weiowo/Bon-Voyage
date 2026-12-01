import type { MetadataRoute } from 'next';

// Web app manifest: lets Bon Voyage be installed to the home screen / dock.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Bon Voyage — 旅遊查詢、行程規劃',
    short_name: 'Bon Voyage',
    description: '探索世界、規劃行程、和旅伴一起蒐集旅行護照章。',
    lang: 'zh-Hant',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#1b1e27',
    theme_color: '#8b6cff',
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
    shortcuts: [
      { name: '我的行程', url: '/my-schedules', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: '我的旅行護照', url: '/passport', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: '推薦行程', url: '/guides', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
