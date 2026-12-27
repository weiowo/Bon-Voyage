// The rules an article must pass before it can ship. Used by `pnpm article:check`
// (also in CI) and by `pnpm article:new`.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import sharp from 'sharp';
import { DESTINATIONS, POST_TYPES } from '../../src/lib/blog-meta.ts';
import { isDraft, isPublished } from '../../src/lib/post-visibility.ts';
import parseReel from '../../src/lib/reel.ts';

export const ROOT = path.resolve(import.meta.dirname, '../..');

const REQUIRED = ['title', 'description', 'destination', 'type', 'date', 'cover'];
const FIELDS = [...REQUIRED, 'updated', 'tags', 'draft'];
const DIRECTIVES = ['hotel', 'ticket', 'photo', 'note', 'reel', 'day', 'stop'];
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** True for a real calendar day written as yyyy-MM-dd. */
export function isRealDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

/** A field exactly as typed: YAML would quietly turn 2027-02-30 into March 2. */
const rawField = (frontMatter, key) => new RegExp(`^${key}:[ \\t]*(.*?)[ \\t]*(?:#.*)?$`, 'm')
  .exec(frontMatter)?.[1].replace(/^(['"])(.*)\1$/, '$2') ?? '';

/** File check that respects upper and lower case on a Mac too, like the live server does. */
function fileExists(publicDir, url) {
  let dir = publicDir;
  return decodeURI(url).split('/').filter(Boolean).every((part) => {
    const found = existsSync(dir) && readdirSync(dir).includes(part);
    dir = path.join(dir, part);
    return found;
  });
}

/** Every photo the body uses: Markdown images, @photo lines and <img> tags. */
const bodyImages = (body) => [
  ...body.matchAll(/!\[[^\]]*\]\(\s*<?([^)>\s]+)/g),
  ...body.matchAll(/^@photo[ \t]+([^|\n]+)/gm),
  ...body.matchAll(/<img\b[^>]*?\bsrc=["']([^"']+)/g),
].map((match) => match[1].trim());

function readPosts(contentDir) {
  return new Map(readdirSync(contentDir).filter((f) => f.endsWith('.md')).map((file) => {
    const slug = file.slice(0, -3);
    try {
      const { data, content, matter: raw } = matter(readFileSync(path.join(contentDir, file), 'utf8'), {});
      return [slug, {
        data, content, raw, published: isPublished({ draft: data.draft, date: rawField(raw, 'date') }),
      }];
    } catch (error) {
      return [slug, { error: `front matter cannot be read: ${error.message.split('\n')[0]}` }];
    }
  }));
}

async function checkPost(slug, post, posts, { publicDir, wikiImages }) {
  if (post.error) return [post.error];
  const { data, content, raw } = post;
  const errors = [];
  const fail = (message) => errors.push(message);

  if (!SLUG.test(slug)) fail('file name must be lower-case letters, numbers and single hyphens');

  REQUIRED.forEach((key) => {
    const value = data[key];
    if (key !== 'date' && (typeof value !== 'string' || !value.trim())) fail(`"${key}" is missing or is not text`);
  });
  Object.keys(data).filter((key) => !FIELDS.includes(key))
    .forEach((key) => fail(`unknown field "${key}"; use: ${FIELDS.join(', ')}`));
  if (typeof data.destination === 'string' && !Object.hasOwn(DESTINATIONS, data.destination)) {
    fail(`unknown destination "${data.destination}"; use: ${Object.keys(DESTINATIONS).join(', ')}, or add it to src/lib/blog-meta.ts`);
  }
  if (typeof data.type === 'string' && !Object.hasOwn(POST_TYPES, data.type)) {
    fail(`unknown type "${data.type}"; use: ${Object.keys(POST_TYPES).join(', ')}`);
  }
  const date = rawField(raw, 'date');
  const updated = rawField(raw, 'updated');
  if (!isRealDate(date)) fail('"date" must be a real day written as yyyy-MM-dd');
  if (updated && !isRealDate(updated)) fail('"updated" must be a real day written as yyyy-MM-dd');
  else if (updated && updated < date) fail('"updated" is earlier than "date"');
  if ('draft' in data && typeof data.draft !== 'boolean') fail('"draft" must be true or false');
  if ('tags' in data && !(Array.isArray(data.tags) && data.tags.every((t) => typeof t === 'string'))) {
    fail('"tags" must be a list of words');
  }
  if (!content.trim()) fail('the article has no text');

  // Photos: the cover may be a /path or a Wikipedia title; body photos a /path, wiki:Title or https link.
  const local = new Set();
  const wiki = [];
  const cover = typeof data.cover === 'string' ? data.cover.trim() : '';
  if (cover.startsWith('/')) local.add(cover);
  else if (cover) wiki.push(cover);
  bodyImages(content).forEach((src) => {
    if (src.startsWith('wiki:')) wiki.push(src.slice(5).trim());
    else if (src.startsWith('/')) local.add(src);
    else if (!src.startsWith('https://')) fail(`photo "${src}" must start with /images/, wiki: or https://`);
  });
  wiki.filter((title) => !Object.hasOwn(wikiImages, title)).forEach((title) => {
    fail(`no Wikipedia photo saved for "${title}"; run node scripts/fetch-wiki-images.mjs and node scripts/fetch-image-credits.mjs`);
  });
  await Promise.all([...local].map(async (url) => {
    if (!fileExists(publicDir, url)) {
      fail(`photo not found: public${url}`);
      return;
    }
    try {
      const meta = await sharp(path.join(publicDir, decodeURI(url))).metadata();
      if (meta.exif || meta.xmp || meta.iptc) {
        fail(`public${url} still has camera data (it can include the GPS location); export it without metadata`);
      }
    } catch {
      fail(`public${url} is not a photo that can be read`);
    }
  }));

  content.split('\n').forEach((line) => {
    const [, name, rest = ''] = /^@([a-z]+)(?:[ \t]+(.*))?$/.exec(line.trimEnd()) ?? [];
    if (!name) return;
    if (!DIRECTIVES.includes(name)) fail(`unknown line "@${name}"; use: ${DIRECTIVES.map((d) => `@${d}`).join(', ')}`);
    else if (!rest.trim()) fail(`"@${name}" has nothing after it`);
    else if (name === 'reel' && !parseReel(rest.split('|')[0])) {
      fail(`"@reel" needs an Instagram reel link, like https://www.instagram.com/reel/ABC123/ (got "${rest.split('|')[0].trim()}")`);
    }
  });

  // Rules for posts that are live, or will go live by themselves on their date.
  if (!isDraft(data.draft)) {
    if (/【待查】/.test(`${raw}\n${content}`)) fail('still has 【待查】; check the fact, or set draft: true');
    [...content.matchAll(/\]\(\/guides\/([\w-]+)/g)].forEach(([, target]) => {
      const other = posts.get(target);
      if (!other) fail(`links to /guides/${target}, which does not exist`);
      else if (post.published && !other.published) fail(`links to /guides/${target}, which is not published yet`);
    });
  }
  return errors;
}

/** Checks articles and returns [slug, problems] pairs; `slugs` limits which ones. */
export async function checkArticles({
  contentDir = path.join(ROOT, 'content/blog'),
  publicDir = path.join(ROOT, 'public'),
  slugs,
} = {}) {
  const posts = readPosts(contentDir);
  const wikiImages = JSON.parse(readFileSync(path.join(ROOT, 'src/data/wiki-images.json'), 'utf8'));
  return Promise.all([...posts].filter(([slug]) => !slugs || slugs.includes(slug)).map(
    async ([slug, post]) => [slug, await checkPost(slug, post, posts, { publicDir, wikiImages })],
  ));
}
