// Looks up the author and license of every photo in src/data/wiki-images.json and
// writes them to src/data/wiki-credits.json, so articles can show a proper credit.
// Run with: node scripts/fetch-image-credits.mjs   (after fetch-wiki-images.mjs)
import { readFileSync, writeFileSync } from 'node:fs';

const IMAGES = new URL('../src/data/wiki-images.json', import.meta.url);
const OUT = new URL('../src/data/wiki-credits.json', import.meta.url);
const HOSTS = { commons: 'commons.wikimedia.org', en: 'en.wikipedia.org' };

const images = JSON.parse(readFileSync(IMAGES, 'utf8'));
const byHost = { commons: new Set(), en: new Set() };
Object.values(images).forEach((url) => {
  const match = /\/wikipedia\/(commons|en)\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/?]+)/.exec(url);
  if (match) byHost[match[1]].add(decodeURIComponent(match[2]).replace(/_/g, ' '));
});

const clean = (html = '') => html
  .replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'")
  .replace(/\s+/g, ' ')
  .trim();

let existing = {};
try { existing = JSON.parse(readFileSync(OUT, 'utf8')); } catch { /* first run */ }
const result = { ...existing };
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

for (const [host, names] of Object.entries(byHost)) {
  const todo = [...names].filter((name) => !result[name]);
  for (let i = 0; i < todo.length; i += 20) {
    const batch = todo.slice(i, i + 20);
    const params = new URLSearchParams({
      action: 'query',
      prop: 'imageinfo',
      iiprop: 'extmetadata',
      format: 'json',
      titles: batch.map((name) => `File:${name}`).join('|'),
    });
    // eslint-disable-next-line no-await-in-loop
    const res = await fetch(`https://${HOSTS[host]}/w/api.php?${params}`, {
      headers: { 'User-Agent': 'bon-voyage-dev/1.0 (image credit lookup script)' },
    });
    // eslint-disable-next-line no-await-in-loop
    const data = await res.json();
    Object.values(data.query.pages).forEach((page) => {
      const meta = page.imageinfo?.[0]?.extmetadata;
      if (!meta) return;
      result[page.title.replace(/^File:/, '')] = {
        host,
        author: clean(meta.Artist?.value) || clean(meta.Credit?.value),
        license: clean(meta.LicenseShortName?.value),
        licenseUrl: clean(meta.LicenseUrl?.value),
        nonFree: clean(meta.NonFree?.value) === 'true' || clean(meta.Restrictions?.value).includes('nonfree'),
      };
    });
    // eslint-disable-next-line no-await-in-loop
    await wait(1500);
  }
}

const sorted = Object.fromEntries(Object.entries(result).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(OUT, `${JSON.stringify(sorted, null, 2)}\n`);
const all = Object.values(byHost).flatMap((set) => [...set]);
const missing = all.filter((name) => !sorted[name]);
const nonFree = all.filter((name) => sorted[name]?.nonFree);
const noLicense = all.filter((name) => sorted[name] && !sorted[name].license);
console.log(`${all.length} files, ${Object.keys(sorted).length} credits written`);
if (missing.length) console.log('No data for:', missing.join(', '));
if (nonFree.length) console.log('NON-FREE:', nonFree.join(', '));
if (noLicense.length) console.log('No license text:', noLicense.join(', '));
