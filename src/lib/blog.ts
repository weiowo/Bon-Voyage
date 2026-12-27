import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { Marked } from 'marked';
import wikiImage from '@/data/wiki';
import credits from '@/data/wiki-credits.json';
import type {
  PostMeta, PostType, TripDay, TripStop,
} from './blog-meta';
import {
  linkFor, PLATFORM_LABEL, relFor, type LinkTarget,
} from './affiliate';
import { isPublished } from './post-visibility';
import parseReel from './reel';

// Travel diary posts live in content/blog/*.md (one file per post; the file
// name is the URL slug). They are read at build time, so every post becomes a
// static page that search engines can read.

export { POST_TYPES, DESTINATIONS } from './blog-meta';
export type { PostType, PostMeta } from './blog-meta';

export interface Post extends PostMeta {
  html: string;
  toc: { id: string; text: string }[];
  hasCommercialLinks: boolean;
  hasReels: boolean;
  itinerary: TripDay[];
}

const DIR = path.join(process.cwd(), 'content', 'blog');

const escapeHtml = (text: string) => text
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const resolveImage = (src: string) => {
  if (src.startsWith('wiki:')) return wikiImage(src.slice(5));
  return src;
};

/** Wikimedia file page for a photo URL (for the credit link); undefined for your own photos. */
export function creditUrl(imageUrl: string): string | undefined {
  const match = /upload\.wikimedia\.org|thumb\.wikimedia\.org/.test(imageUrl)
    ? /\/wikipedia\/(commons|en)\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/?]+)/.exec(imageUrl)
    : null;
  if (!match) return undefined;
  const host = match[1] === 'commons' ? 'commons.wikimedia.org' : 'en.wikipedia.org';
  return `https://${host}/wiki/File:${match[2]}`;
}

interface ImageCredit { author: string; license: string; licenseUrl: string }
const creditData = credits as Record<string, ImageCredit>;

/** "圖片來源：…" line (source, author, license) for a Wikimedia photo; undefined for your own photos. */
export function creditHtml(imageUrl: string): string | undefined {
  const page = creditUrl(imageUrl);
  if (!page) return undefined;
  const file = decodeURIComponent(page.split('/File:')[1] ?? '').replace(/_/g, ' ');
  const info = creditData[file];
  const source = page.includes('commons.') ? 'Wikimedia Commons' : 'Wikipedia';
  const link = (href: string, text: string) => `<a class="post-credit" href="${escapeHtml(href)}" `
    + `target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>`;
  const parts = [link(page, `圖片來源：${source}`)];
  if (info?.author) parts.push(`作者：${escapeHtml(info.author.slice(0, 80))}`);
  if (info?.license) {
    parts.push(info.licenseUrl ? link(info.licenseUrl, info.license) : escapeHtml(info.license));
  }
  return parts.join('｜');
}

const isoDay = (value: unknown) => (value instanceof Date
  ? value.toISOString().slice(0, 10)
  : String(value ?? '').slice(0, 10));

/**
 * The trip days of an itinerary post: each `@day` line starts a day, and the
 * `@stop` lines after it are that day's places. Used to create a schedule.
 */
export function itineraryOf(body: string): TripDay[] {
  const days: TripDay[] = [];
  body.split('\n').forEach((line) => {
    if (/^@day[ \t]/.test(line)) days.push({ places: [] });
    const stop = /^@stop[ \t]+(.+)$/.exec(line);
    if (stop && days.length > 0) {
      const [name = '', minutes = '', query = ''] = stop[1].split('|').map((part) => part.trim());
      days[days.length - 1].places.push({
        place_title: name,
        place_address: query || name,
        stay_time: Number(minutes) || 0,
      } satisfies TripStop);
    }
  });
  return days;
}

function toMeta(slug: string, data: Record<string, unknown>, body: string): PostMeta {
  const cover = String(data.cover ?? '');
  const date = isoDay(data.date);
  return {
    slug,
    title: String(data.title),
    description: String(data.description ?? ''),
    destination: String(data.destination),
    type: (data.type as PostType) ?? 'itinerary',
    date,
    updated: isoDay(data.updated) || date,
    cover,
    coverUrl: cover.startsWith('/') ? cover : wikiImage(cover),
    coverCreditHtml: cover.startsWith('/') ? undefined : creditHtml(wikiImage(cover)),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    itineraryDays: itineraryOf(body).length,
    minutes: Math.max(1, Math.round(body.replace(/\s/g, '').length / 450)),
  };
}

const linkButton = (target: LinkTarget, query: string) => `<a class="post-btn post-btn-${target}" `
  + `href="${escapeHtml(linkFor(target, query))}" target="_blank" rel="${relFor(target)}">`
  + `${PLATFORM_LABEL[target]}</a>`;

// Block directives, one per line:
//   @hotel 名稱 | 說明 | 搜尋用文字(選填)      -> hotel card with Booking / Agoda / Maps links
//   @ticket 名稱 | 說明 | 搜尋用文字(選填)     -> ticket card with Klook / KKday links
//   @photo wiki:Title 或 /guides/x.webp | 說明   -> figure
//   @note 文字                                 -> highlighted tip
//   @reel Instagram 連結 | 說明                 -> reel card; the player loads when tapped
//   @day 標題 | 城市                           -> starts one trip day (套用行程用，不顯示)
//   @stop 地點 | 停留分鐘 | 地圖查詢 | 備註     -> one place in the current trip day
const directive = {
  name: 'directive',
  level: 'block' as const,
  start(src: string) { return src.match(/^@(?:hotel|ticket|photo|note|reel|day|stop)[ \t]/m)?.index; },
  tokenizer(src: string) {
    const match = /^@(hotel|ticket|photo|note|reel|day|stop)[ \t]+([^\n]+)(?:\n|$)/.exec(src);
    if (!match) return undefined;
    return {
      type: 'directive',
      raw: match[0],
      kind: match[1],
      args: match[2].split('|').map((part) => part.trim()),
    };
  },
  renderer(token: { kind: string; args: string[] }) {
    const [first = '', second = '', third = ''] = token.args;
    switch (token.kind) {
      case 'hotel':
        return '<aside class="post-card post-card-stay"><p class="post-card-label">住宿</p>'
          + `<p class="post-card-title">${escapeHtml(first)}</p>`
          + `${second ? `<p class="post-card-note">${escapeHtml(second)}</p>` : ''}`
          + `<div class="post-card-links">${linkButton('booking', third || first)}`
          + `${linkButton('agoda', third || first)}${linkButton('maps', third || first)}</div></aside>\n`;
      case 'ticket':
        return '<aside class="post-card post-card-ticket"><p class="post-card-label">票券・預約</p>'
          + `<p class="post-card-title">${escapeHtml(first)}</p>`
          + `${second ? `<p class="post-card-note">${escapeHtml(second)}</p>` : ''}`
          + `<div class="post-card-links">${linkButton('klook', third || first)}`
          + `${linkButton('kkday', third || first)}</div></aside>\n`;
      case 'photo': {
        const url = resolveImage(first);
        const credit = creditHtml(url);
        const caption = [
          second ? `<span class="post-caption">${escapeHtml(second)}</span>` : '',
          credit ? `<span class="post-credit-line">${credit}</span>` : '',
        ].join('');
        return `<figure class="post-figure"><img src="${escapeHtml(url)}" `
          + `alt="${escapeHtml(second || '旅行照片')}" loading="lazy" decoding="async" />`
          + `${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>\n`;
      }
      case 'reel': {
        const reel = parseReel(first);
        if (!reel) return '';
        return '<figure class="post-reel">'
          + `<button type="button" class="post-reel-button" data-reel="${reel.embedUrl}" `
          + `data-title="${escapeHtml(second)}"><span class="post-reel-play" aria-hidden="true"></span>`
          + '點一下載入 Reel</button>'
          + `<figcaption>${second ? `<span class="post-caption">${escapeHtml(second)}</span>` : ''}`
          + `<a class="post-credit" href="${reel.url}" target="_blank" rel="noopener noreferrer">`
          + '在 Instagram 觀看</a></figcaption></figure>\n';
      }
      case 'day':
        return '';
      case 'stop': {
        const [name = '', minutes = '', query = '', note = ''] = token.args;
        return '<div class="post-stop">'
          + `<p class="post-stop-title">${escapeHtml(name)}`
          + `${minutes ? `<span class="post-stop-time">約 ${escapeHtml(minutes)} 分鐘</span>` : ''}</p>`
          + `${note ? `<p class="post-stop-note">${escapeHtml(note)}</p>` : ''}`
          + `<div class="post-card-links">${linkButton('maps', query || name)}</div></div>\n`;
      }
      default:
        return `<aside class="post-note">${escapeHtml(first)}</aside>\n`;
    }
  },
};

const marked = new Marked({ gfm: true, breaks: false });
marked.use({ extensions: [directive] });

/** Adds ids to h2 headings (CJK-safe) and returns the table of contents. */
function withHeadingIds(html: string) {
  const toc: { id: string; text: string }[] = [];
  const out = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_match, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, '').trim();
    const id = `s${toc.length + 1}`;
    toc.push({ id, text });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { html: out, toc };
}

function readFile(file: string) {
  const slug = file.replace(/\.md$/, '');
  const { data, content } = matter(fs.readFileSync(path.join(DIR, file), 'utf8'));
  return { slug, data, content };
}

/**
 * Drafts and future-dated posts stay off every page, list, the sitemap and the
 * feed. Set SHOW_DRAFTS=1 to preview them; the live site ignores it.
 */
const isVisible = (data: Record<string, unknown>) => (
  (process.env.SHOW_DRAFTS === '1' && process.env.VERCEL_ENV !== 'production')
  || isPublished({ draft: data.draft, date: isoDay(data.date) })
);

/** All published posts, newest first. */
export function getAllPosts(): PostMeta[] {
  if (!fs.existsSync(DIR)) return [];
  return fs.readdirSync(DIR)
    .filter((file) => file.endsWith('.md'))
    .map(readFile)
    .filter(({ data }) => isVisible(data))
    .map(({ slug, data, content }) => toMeta(slug, data, content))
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

export function getPost(slug: string): Post | undefined {
  const file = `${slug}.md`;
  if (!fs.existsSync(path.join(DIR, file))) return undefined;
  const { data, content } = readFile(file);
  if (!isVisible(data)) return undefined;
  const { html, toc } = withHeadingIds(marked.parse(content, { async: false }));
  return {
    ...toMeta(slug, data, content),
    html,
    toc,
    hasCommercialLinks: /post-card-(stay|ticket)/.test(html),
    hasReels: html.includes('data-reel='),
    itinerary: itineraryOf(content),
  };
}

export const postsOf = (destination: string) => getAllPosts()
  .filter((post) => post.destination === destination);
