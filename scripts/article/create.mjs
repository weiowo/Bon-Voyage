// Turns a photo folder and a text file into content/blog/<slug>.md plus
// public/images/blog/<slug>/*.webp. The command line part is in new.mjs.
import { execFileSync } from 'node:child_process';
import {
  cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import matter from 'gray-matter';
import sharp from 'sharp';
import { DESTINATIONS } from '../../src/lib/blog-meta.ts';
import { todayInTaipei } from '../../src/lib/post-visibility.ts';
import { checkArticles, ROOT, SLUG } from './validate.mjs';

const MAX_SIDE = 1600;
const PHOTO = /\.(?:jpe?g|png|webp|heic|heif|tiff?|avif)$/i;
// Names a camera or phone gives; these become photo-01, photo-02…
const CAMERA_NAME = /^(?:img|dsc|dscf|dscn|pxl|mvimg|image|photo|gopr|dji|screenshot|p)?[-_ ]?\d/i;

/** An expected problem with what was given, shown without a stack trace. */
export class ArticleError extends Error {}

const plainName = (name) => name.normalize('NFC').toLowerCase();
const decode = (text) => { try { return decodeURIComponent(text); } catch { return text; } };

/** Finds photo names in the text, in reading order. */
const IMAGE = /(!\[[^\]\n]*\]\()\s*<?([^\n<>]+?\.(?:jpe?g|png|webp|heic|heif|tiff?|avif))>?\s*(\))/gi;
const PHOTO_LINE = /^(@photo[ \t]+)([^|\n]+?)([ \t]*(?:\|.*)?)$/gm;
const isRemote = (src) => /^(?:https?:|wiki:|\/)/.test(src);

async function convert(source, target, workDir) {
  let input = source;
  if (/\.hei[cf]$/i.test(source)) {
    // sharp cannot read iPhone HEIC photos; macOS can.
    if (process.platform !== 'darwin') {
      throw new ArticleError(`${path.basename(source)} is HEIC, which only converts on a Mac; export it as JPEG first`);
    }
    input = path.join(workDir, `${path.basename(target)}.jpg`);
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '95', source, '--out', input], { stdio: 'ignore' });
  }
  try {
    // rotate() applies the camera's rotation; sharp then leaves all metadata out.
    await sharp(input).rotate()
      .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(target);
  } catch (error) {
    throw new ArticleError(`${path.basename(source)} cannot be read as a photo (${error.message})`);
  }
}

/** Gives each photo its public file name: a descriptive name is kept, a camera name is not. */
function nameFiles(files) {
  const used = new Set();
  let count = 0;
  return new Map(files.map((file) => {
    const base = path.parse(file).name;
    const words = base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const descriptive = /^[\x20-\x7e]+$/.test(base) && !CAMERA_NAME.test(base) && /[a-z]{2}/.test(words);
    count += 1;
    const wanted = descriptive ? words : `photo-${String(count).padStart(2, '0')}`;
    let name = wanted;
    for (let n = 2; used.has(name); n += 1) name = `${wanted}-${n}`;
    used.add(name);
    return [file, `${name}.webp`];
  }));
}

const yaml = (value) => (Array.isArray(value)
  ? `[${value.map((item) => JSON.stringify(item)).join(', ')}]`
  : JSON.stringify(value));

const isoDay = (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : value);

/** First ordinary paragraph as plain text, for the description. */
function firstParagraph(body) {
  const block = body.split(/\n\s*\n/).map((part) => part.trim())
    .find((part) => part && !/^(?:[#@>|!<]|[-*+] |\d+\. |---)/.test(part)) ?? '';
  const text = block.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`~]/g, '').replace(/\s+/g, ' ').trim();
  const letters = [...text];
  return letters.length > 120 ? `${letters.slice(0, 119).join('')}…` : text;
}

/**
 * Creates the article. Everything is built and checked in a temporary folder
 * first, so a problem leaves the project untouched.
 */
export async function createArticle({
  photoDir, textFile, options = {}, contentDir = path.join(ROOT, 'content/blog'), publicDir = path.join(ROOT, 'public'),
}) {
  if (!existsSync(textFile)) throw new ArticleError(`text file not found: ${textFile}`);
  if (!existsSync(photoDir)) throw new ArticleError(`photo folder not found: ${photoDir}`);

  // The options argument also stops gray-matter from sharing a cached result.
  let parsed;
  try {
    parsed = matter(readFileSync(textFile, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n'), {});
  } catch (error) {
    throw new ArticleError(`the text file's front matter cannot be read: ${error.message.split('\n')[0]}`);
  }
  const { data } = parsed;
  let body = parsed.content.trim();

  const slug = options.slug ?? path.parse(textFile).name;
  if (!SLUG.test(slug)) {
    throw new ArticleError(`"${slug}" cannot be the page address; add --slug with lower-case letters, numbers and hyphens, e.g. --slug kyoto-autumn`);
  }
  const articleFile = path.join(contentDir, `${slug}.md`);
  const imageUrl = `/images/blog/${slug}`;
  const imageDir = path.join(publicDir, imageUrl);
  if (existsSync(articleFile) || existsSync(imageDir)) {
    throw new ArticleError(`"${slug}" already exists; edit it directly, or choose another --slug`);
  }

  // A leading "# Title" becomes the title: the page already shows it as the heading.
  const heading = /^# +(.+)\n*/.exec(body);
  if (heading) body = body.slice(heading[0].length);

  const inFolder = readdirSync(photoDir).filter((name) => !name.startsWith('.'));
  const files = inFolder.filter((name) => PHOTO.test(name))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const byName = new Map(files.map((name) => [plainName(name), name]));
  const find = (src) => byName.get(plainName(decode(src).replace(/^\.\//, '')))
    ?? byName.get(plainName(path.basename(decode(src))));

  const used = [];
  const missing = [];
  const note = (src) => {
    const file = find(src);
    if (!file) missing.push(src);
    else if (!used.includes(file)) used.push(file);
  };
  [...body.matchAll(IMAGE), ...body.matchAll(PHOTO_LINE)].sort((a, b) => a.index - b.index)
    .map((match) => match[2].trim()).filter((src) => !isRemote(src)).forEach(note);
  const inText = used.length;
  const cover = options.cover ?? data.cover;
  const coverIsFile = typeof cover === 'string' && PHOTO.test(cover) && !isRemote(cover);
  if (coverIsFile) note(cover);
  if (missing.length) throw new ArticleError(`not in the photo folder: ${missing.join(', ')}`);

  // Text that places no photos gets all of them at the end, ready to be moved.
  const appended = inText === 0 ? files : [];
  appended.filter((file) => !used.includes(file)).forEach((file) => used.push(file));
  const names = nameFiles(used);
  const urlOf = (file) => `${imageUrl}/${names.get(file)}`;

  const title = options.title ?? data.title ?? heading?.[1].trim();
  const swap = (match, before, src, after) => (isRemote(src.trim()) ? match : `${before}${urlOf(find(src.trim()))}${after}`);
  body = body.replace(IMAGE, swap).replace(PHOTO_LINE, swap);
  if (appended.length) {
    body += `\n\n${appended.map((file) => `![${title ?? slug}](${urlOf(file)})`).join('\n\n')}`;
  }

  const destination = options.destination ?? data.destination;
  const date = isoDay(options.date ?? data.date ?? todayInTaipei());
  const draft = options.publish ? undefined : (data.draft ?? true);
  let coverValue = cover;
  if (coverIsFile) coverValue = urlOf(find(cover));
  else if (!cover && used.length) coverValue = urlOf(used[0]);
  const place = Object.hasOwn(DESTINATIONS, destination ?? '') ? [DESTINATIONS[destination].name] : [];
  const fields = {
    ...data,
    title,
    description: options.description ?? data.description ?? firstParagraph(body),
    destination,
    type: options.type ?? data.type ?? 'diary',
    date,
    updated: isoDay(data.updated ?? date),
    cover: coverValue,
    tags: options.tags ?? data.tags ?? place,
    draft,
  };
  const frontMatter = Object.entries(fields).filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => `${key}: ${/^(?:date|updated)$/.test(key) ? value : yaml(value)}`);
  const markdown = `---\n${frontMatter.join('\n')}\n---\n\n${body}\n`;

  const stage = mkdtempSync(path.join(tmpdir(), 'article-'));
  try {
    const stageContent = path.join(stage, 'content');
    const stagePublic = path.join(stage, 'public');
    const stageImages = path.join(stagePublic, imageUrl);
    // The other articles come along so links between articles can be checked.
    cpSync(contentDir, stageContent, { recursive: true });
    mkdirSync(stageImages, { recursive: true });
    writeFileSync(path.join(stageContent, `${slug}.md`), markdown);
    // One at a time: phone photos are large once decoded.
    // eslint-disable-next-line no-restricted-syntax
    for (const [file, name] of names) {
      // eslint-disable-next-line no-await-in-loop
      await convert(path.join(photoDir, file), path.join(stageImages, name), stage);
    }
    // Photos already in public/ may be used too.
    const inPublic = [coverValue, ...[...body.matchAll(/(?:\(|@photo[ \t]+|src=["'])(\/[^)|"'\n]+)/g)].map((m) => m[1])]
      .filter((url) => typeof url === 'string' && url.startsWith('/images/')).map((url) => url.trim());
    inPublic.forEach((url) => {
      const from = path.join(publicDir, decode(url));
      const to = path.join(stagePublic, decode(url));
      if (!existsSync(to) && existsSync(from)) cpSync(from, to);
    });

    const [[, errors]] = await checkArticles({
      contentDir: stageContent, publicDir: stagePublic, slugs: [slug],
    });
    if (errors.length) throw new ArticleError(errors.join('\n'));

    if (names.size) cpSync(stageImages, imageDir, { recursive: true });
    writeFileSync(articleFile, markdown, { flag: 'wx' });
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }

  return {
    slug,
    articleFile,
    imageDir,
    fields,
    photos: [...names],
    appended: appended.length,
    skipped: inFolder.filter((name) => !names.has(name)),
  };
}
