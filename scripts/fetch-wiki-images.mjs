// Resolves the Wikipedia article titles referenced in src/data/*.ts (cover:,
// gallery:, wiki:) to the article's lead photo and writes them to
// src/data/wiki-images.json. Run with: node scripts/fetch-wiki-images.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const DATA_DIR = new URL('../src/data/', import.meta.url);
const OUT = new URL('wiki-images.json', DATA_DIR);

const titles = new Set();
for (const file of readdirSync(DATA_DIR).filter((f) => f.endsWith('.ts'))) {
  const text = readFileSync(new URL(file, DATA_DIR), 'utf8');
  for (const [, title] of text.matchAll(/(?:cover|wiki): '([^']+)'/g)) titles.add(title);
  for (const [, list] of text.matchAll(/gallery: \[([^\]]+)\]/g)) {
    for (const [, title] of list.matchAll(/'([^']+)'/g)) titles.add(title);
  }
}

// Travel diary posts: `cover: Title` in the front matter and `@photo wiki:Title | caption` lines.
const BLOG_DIR = new URL('../content/blog/', import.meta.url);
try {
  for (const file of readdirSync(BLOG_DIR).filter((f) => f.endsWith('.md'))) {
    const text = readFileSync(new URL(file, BLOG_DIR), 'utf8');
    for (const [, title] of text.matchAll(/^cover: (?!\/)(.+)$/gm)) titles.add(title.trim());
    for (const [, title] of text.matchAll(/^@photo wiki:([^|\n]+)/gm)) titles.add(title.trim());
  }
} catch { /* no posts yet */ }

let existing = {};
try { existing = JSON.parse(readFileSync(OUT, 'utf8')); } catch { /* first run */ }
const todo = [...titles].filter((t) => !existing[t]);
console.log(`${titles.size} titles, ${todo.length} to fetch`);

const result = { ...existing };
for (let i = 0; i < todo.length; i += 20) {
  const batch = todo.slice(i, i + 20);
  const params = new URLSearchParams({
    action: 'query', prop: 'pageimages', piprop: 'thumbnail', pithumbsize: '1280',
    redirects: '1', format: 'json', titles: batch.join('|'),
  });
  const res = await fetch(`https://en.wikipedia.org/w/api.php?${params}`, {
    headers: { 'User-Agent': 'bon-voyage-dev/1.0 (image lookup script)' },
  });
  const data = await res.json();
  // Map normalized/redirected titles back to what the data files use.
  const back = new Map();
  for (const { from, to } of [...(data.query.normalized ?? []), ...(data.query.redirects ?? [])]) {
    back.set(to, back.get(from) ?? from);
  }
  for (const page of Object.values(data.query.pages)) {
    const original = back.get(page.title) ?? page.title;
    if (page.thumbnail?.source) result[original] = page.thumbnail.source.split('?')[0];
  }
}

const missing = [...titles].filter((t) => !result[t]);
if (missing.length) console.log('No image for:', missing.join(', '));
const sorted = Object.fromEntries(Object.entries(result).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(OUT, `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`Wrote ${Object.keys(sorted).length} images`);
