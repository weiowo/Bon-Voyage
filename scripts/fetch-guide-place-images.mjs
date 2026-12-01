// Finds a Wikipedia photo for every stop in src/data/guides.ts (by its
// `query`) and writes src/data/guide-place-images.json:
//   { [query]: { title, image } }
// Existing entries are kept, so only new stops are looked up. Review the
// matched titles after running. Run: node scripts/fetch-guide-place-images.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const DATA = new URL('../src/data/', import.meta.url);
const OUT = new URL('guide-place-images.json', DATA);
const text = readFileSync(new URL('guides.ts', DATA), 'utf8');
// Queries are single-quoted, or double-quoted when they contain an apostrophe.
const queries = [...new Set([...text.matchAll(/query: (['"])(.+?)\1/g)].map((m) => m[2]))];

// Admin-area articles and logos tend to lead with a map, flag or coat of arms.
const BAD_IMAGE = /coat|arms|flag|map|locator|location|logo|seal|emblem|wappen|\.svg|\.png/i;
const BAD_TITLE = /province|municipality|county|district|\((album|song|film|band)\)|^list of|wedding day/i;
const usable = (hit) => hit && !BAD_IMAGE.test(hit.image) && !BAD_TITLE.test(hit.title);

// Stops where search picks the wrong article: look these titles up directly.
// "commons:<text>" searches Wikimedia Commons photos instead (for pages
// without a usable lead image).
const OVERRIDES = {
  'ABBA The Museum': 'commons:ABBA The Museum Djurgården',
  'Fish Market Bergen': 'commons:Fisketorget Bergen',
  'Kuromon Market': 'commons:Kuromon Ichiba Osaka',
  'Mercado do Bolhão': 'commons:Mercado do Bolhão Porto',
  'Piazzale Michelangelo': 'commons:Piazzale Michelangelo view Florence',
  'Rose Valley Cappadocia': 'Cappadocia',
  'Vatican Museums': 'commons:Vatican Museums spiral staircase',
  'Voss Norway': 'Vossevangen',
  'Vatnajökull ice cave': 'Vatnajökull',
  'Göreme Open Air Museum': 'commons:Göreme Open Air Museum',
  Paşabağ: 'commons:Paşabağ Cappadocia',
  'Bygdøy Oslo': 'commons:Bygdøy Oslo',
  'Oslo Opera House': 'Oslo Opera House',
  Reynisfjara: 'Reynisfjara',
  'Sannenzaka Kyoto': 'commons:Sannenzaka Kyoto',
  'Porto Airport': 'commons:Porto Airport terminal',
  // Nordic 13-day guide
  'Hans Christian Andersen statue City Hall Square Copenhagen': 'Copenhagen City Hall',
  'Hart Bageri Gammel Mønt Copenhagen': 'commons:kanelsnegl',
  'DØP Amagertorv Copenhagen': 'commons:pølsevogn Copenhagen',
  'Barcode Street Food Oslo': 'commons:Barcode Bjørvika Oslo',
  'WayNor Lille Grensen 7 Oslo': 'commons:Karl Johans gate Oslo',
  'Holeveien utsikt Krokkleiva': 'commons:Tyrifjorden view Krokkleiva',
  'Bergen Fish Market': 'commons:Fisketorget Bergen',
  'Kappeli Helsinki': 'commons:Kappeli Esplanadi Helsinki',
  'Helsinki Cathedral': 'commons:Helsinki Cathedral Senate Square',
  'Santa Claus Office Rovaniemi': 'commons:Santa Claus Village Rovaniemi',
  'Santa Claus Reindeer Rovaniemi': 'Reindeer',
  'Glass Resort Rovaniemi': 'commons:aurora borealis Rovaniemi',
  "Santa's Salmon Place Rovaniemi": 'commons:loimulohi',
  'Meatballs for the People Stockholm': 'commons:Swedish meatballs lingonberry',
  'IKEA City Gallerian Stockholm': 'commons:Gallerian Hamngatan Stockholm',
  'Fish and chips Paddington London': 'commons:fish and chips plate',
  'Tower Bridge': 'Tower Bridge',
  'Shake Shack Argyll Street London': 'commons:Oxford Circus',
  "Platform 9¾ King's Cross": 'commons:Platform 9 3/4 trolley',
  "King's Cross St Pancras London": "commons:King's Cross station concourse",
  "Maiden's Tower": "commons:Maiden's Tower Istanbul",
};

let result = {};
try { result = JSON.parse(readFileSync(OUT, 'utf8')); } catch { /* first run */ }
for (const [q, hit] of Object.entries(result)) {
  if (!usable(hit) || (OVERRIDES[q] && hit.title !== OVERRIDES[q])) delete result[q];
}
const todo = queries.filter((q) => !result[q]);
console.log(`${queries.length} stops, ${todo.length} to look up`);

const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** GET JSON from a Wikimedia API, backing off while rate limited. */
async function getJson(url) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'bon-voyage-dev/1.0 (image lookup script)' } });
      const body = await res.text();
      if (res.ok && body.startsWith('{')) return JSON.parse(body);
    } catch { /* network hiccup: back off and retry */ }
    await sleep(3000 * (attempt + 1));
  }
  return {};
}

async function commons(search) {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: `${search} filetype:bitmap`,
    gsrnamespace: '6',
    gsrlimit: '8',
    prop: 'imageinfo',
    iiprop: 'url',
    iiurlwidth: '640',
    format: 'json',
  });
  const data = await getJson(`https://commons.wikimedia.org/w/api.php?${params}`);
  const pages = Object.values(data.query?.pages ?? {})
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  const file = pages.find((p) => /\.jpe?g$/i.test(p.title) && p.imageinfo?.[0]?.thumburl && !BAD_IMAGE.test(p.title));
  return file ? { title: `commons:${search}`, image: file.imageinfo[0].thumburl } : null;
}

async function lookup(query) {
  if (OVERRIDES[query]?.startsWith('commons:')) return commons(OVERRIDES[query].slice(8));
  const exact = OVERRIDES[query];
  const params = new URLSearchParams(exact ? {
    action: 'query',
    titles: exact,
    redirects: '1',
    prop: 'pageimages',
    piprop: 'thumbnail',
    pithumbsize: '640',
    format: 'json',
  } : {
    action: 'query',
    generator: 'search',
    gsrsearch: query,
    gsrlimit: '5',
    prop: 'pageimages',
    piprop: 'thumbnail',
    pithumbsize: '640',
    format: 'json',
  });
  const data = await getJson(`https://en.wikipedia.org/w/api.php?${params}`);
  const pages = Object.values(data.query?.pages ?? {})
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  const hit = pages
    .filter((p) => p.thumbnail?.source)
    // Keep the override title so a re-run recognises the entry as done.
    .map((p) => ({ title: exact ?? p.title, image: p.thumbnail.source }))
    .find(usable);
  return hit ?? null;
}

for (const query of todo) {
  const hit = await lookup(query);
  if (hit) result[query] = hit;
  console.log(`${hit ? '✓' : '✗'} ${query}${hit ? ` → ${hit.title}` : ''}`);
  await sleep(1200);
}

const sorted = Object.fromEntries(Object.entries(result).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(OUT, `${JSON.stringify(sorted, null, 1)}\n`);
console.log(`Wrote ${Object.keys(sorted).length} images`);
