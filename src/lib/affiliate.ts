// Outbound links for hotels and tickets: they open the platform's search for
// the place, so readers can compare prices. There is no partnership yet; if an
// affiliate programme is joined later, add its tracking parameters here and the
// whole blog picks them up. Links to such platforms are marked rel="sponsored".

const enc = encodeURIComponent;

export type LinkTarget = 'booking' | 'agoda' | 'klook' | 'kkday' | 'maps';

export const PLATFORM_LABEL: Record<LinkTarget, string> = {
  booking: 'Booking.com',
  agoda: 'Agoda',
  klook: 'Klook',
  kkday: 'KKday',
  maps: 'Google 地圖',
};

const BUILDERS: Record<LinkTarget, (query: string) => string> = {
  booking: (q) => `https://www.booking.com/searchresults.html?ss=${enc(q)}`,
  // Agoda has no public text-search URL (its search needs city IDs and a plain query lands on
  // the home page with an empty box), so go through a web search that surfaces its page.
  agoda: (q) => `https://www.google.com/search?q=${enc(`${q} agoda`)}`,
  klook: (q) => `https://www.klook.com/zh-TW/search/result/?query=${enc(q)}`,
  kkday: (q) => (
    `https://www.kkday.com/zh-tw/product/productlist?keyword=${enc(q)}`
  ),
  maps: (q) => `https://www.google.com/maps/search/?api=1&query=${enc(q)}`,
};

export const linkFor = (target: LinkTarget, query: string) => BUILDERS[target](query);

/** `rel` for a link: shopping platforms are "sponsored", so search engines know they are ads. */
export const relFor = (target: LinkTarget) => (
  target === 'maps' || target === 'agoda'
    ? 'noopener noreferrer'
    : 'sponsored nofollow noopener noreferrer'
);
