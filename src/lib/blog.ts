import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { Marked } from 'marked';
import wikiImage from '@/data/wiki';
import {
  linkFor, PLATFORM_LABEL, relFor, type LinkTarget,
} from './affiliate';

// Travel diary posts live in content/blog/*.md (one file per post; the file
// name is the URL slug). They are read at build time, so every post becomes a
// static page that search engines can read.

export const POST_TYPES = {
  itinerary: '行程攻略',
  car: '租車自駕',
  stay: '住宿推薦',
  shopping: '必買清單',
  spot: '景點介紹',
  food: '美食',
  tips: '行前準備',
  diary: '旅行心得',
} as const;
export type PostType = keyof typeof POST_TYPES;

export const DESTINATIONS: Record<string, { name: string; flag: string; intro: string }> = {
  iceland: { name: '冰島', flag: '🇮🇸', intro: '環島自駕、冰河、瀑布與極光。' },
  turkey: { name: '土耳其', flag: '🇹🇷', intro: '伊斯坦堡、卡帕多奇亞熱氣球、棉堡與愛琴海。' },
  'chiang-mai': { name: '清邁', flag: '🇹🇭', intro: '古城、市集、按摩與泰北美食。' },
  nordic: { name: '北歐', flag: '🇩🇰', intro: '丹麥、挪威、芬蘭、瑞典，自駕峽灣與北極夜車。' },
};

export interface PostMeta {
  slug: string;
  title: string;
  description: string;
  destination: string;
  type: PostType;
  /** yyyy-MM-dd */
  date: string;
  updated: string;
  /** Wikipedia article title for the cover photo, or a /path to your own photo. */
  cover: string;
  coverUrl: string;
  /** Link to the photo's Wikimedia page when the cover is not your own photo. */
  coverCredit?: string;
  tags: string[];
  /** id of a trip guide that can be applied to the reader's own trips */
  guide?: string;
  minutes: number;
}

export interface Post extends PostMeta {
  html: string;
  toc: { id: string; text: string }[];
  hasCommercialLinks: boolean;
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

const isoDay = (value: unknown) => (value instanceof Date
  ? value.toISOString().slice(0, 10)
  : String(value ?? '').slice(0, 10));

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
    coverCredit: cover.startsWith('/') ? undefined : creditUrl(wikiImage(cover)),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    guide: data.guide ? String(data.guide) : undefined,
    minutes: Math.max(1, Math.round(body.replace(/\s/g, '').length / 450)),
  };
}

const linkButton = (target: LinkTarget, query: string) => `<a class="post-btn post-btn-${target}" `
  + `href="${escapeHtml(linkFor(target, query))}" target="_blank" rel="${relFor(target)}">`
  + `${PLATFORM_LABEL[target]}</a>`;

// Block directives, one per line:
//   @hotel 名稱 | 說明 | 搜尋用文字(選填)      -> hotel card with Booking / Agoda / Maps links
//   @ticket 名稱 | 說明 | 搜尋用文字(選填)     -> ticket card with Klook / KKday links
//   @photo wiki:Title 或 /blog/x.webp | 說明   -> figure
//   @note 文字                                 -> highlighted tip
const directive = {
  name: 'directive',
  level: 'block' as const,
  start(src: string) { return src.match(/^@(?:hotel|ticket|photo|note)[ \t]/m)?.index; },
  tokenizer(src: string) {
    const match = /^@(hotel|ticket|photo|note)[ \t]+([^\n]+)(?:\n|$)/.exec(src);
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
        const credit = creditUrl(url);
        const caption = [
          second ? escapeHtml(second) : '',
          credit ? `<a class="post-credit" href="${escapeHtml(credit)}" target="_blank" rel="noopener noreferrer">圖片來源</a>` : '',
        ].filter(Boolean).join('　');
        return `<figure class="post-figure"><img src="${escapeHtml(url)}" `
          + `alt="${escapeHtml(second || '')}" loading="lazy" />`
          + `${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>\n`;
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

/** All posts, newest first. */
export function getAllPosts(): PostMeta[] {
  if (!fs.existsSync(DIR)) return [];
  return fs.readdirSync(DIR)
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const { slug, data, content } = readFile(file);
      return toMeta(slug, data, content);
    })
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

export function getPost(slug: string): Post | undefined {
  const file = `${slug}.md`;
  if (!fs.existsSync(path.join(DIR, file))) return undefined;
  const { data, content } = readFile(file);
  const { html, toc } = withHeadingIds(marked.parse(content, { async: false }));
  return {
    ...toMeta(slug, data, content),
    html,
    toc,
    hasCommercialLinks: /post-card-(stay|ticket)/.test(html),
  };
}

export const postsOf = (destination: string) => getAllPosts()
  .filter((post) => post.destination === destination);
