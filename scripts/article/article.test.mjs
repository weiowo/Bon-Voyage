// Runs the importer and the checks on generated photos in a temporary folder.
import assert from 'node:assert/strict';
import {
  existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import sharp from 'sharp';
import { isDraft, isPublished, todayInTaipei } from '../../src/lib/post-visibility.ts';
import parseReel from '../../src/lib/reel.ts';
import { createArticle } from './create.mjs';
import { checkArticles } from './validate.mjs';

const SAMPLE = path.join(import.meta.dirname, 'sample.md');
let dir;
let photoDir;
let contentDir;
let publicDir;

const photo = (width, height) => sharp({
  create: {
    width, height, channels: 3, background: '#c33',
  },
});

const post = (fields = '', body = '內文') => `---
title: 標題
description: 簡介
destination: yunlin
type: spot
date: 2026-01-01
cover: /images/a.webp
${fields}
---

${body}
`;

const problems = async (text, slug = 'one') => {
  writeFileSync(path.join(contentDir, `${slug}.md`), text);
  const [[, errors]] = await checkArticles({ contentDir, publicDir, slugs: [slug] });
  return errors.join('\n');
};

const create = (options, textFile = SAMPLE) => createArticle({
  photoDir, textFile, contentDir, publicDir, options,
});

beforeEach(async () => {
  dir = mkdtempSync(path.join(tmpdir(), 'article-test-'));
  photoDir = path.join(dir, 'photos');
  contentDir = path.join(dir, 'content');
  publicDir = path.join(dir, 'public');
  [photoDir, contentDir, path.join(publicDir, 'images')].forEach((d) => mkdirSync(d, { recursive: true }));
  await photo(20, 20).webp().toFile(path.join(publicDir, 'images/a.webp'));
  writeFileSync(path.join(contentDir, 'huwei-favorland.md'), post());

  // Sideways phone photo with a GPS position.
  await photo(3000, 2000).jpeg().withExif({
    IFD0: { Make: 'Sample', Orientation: '6' },
    IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '23/1 40/1 0/1' },
  }).withMetadata({ orientation: 6 })
    .toFile(path.join(photoDir, 'IMG_0002.JPG'));
  await photo(400, 300).png().toFile(path.join(photoDir, 'Red House.png'));
  await photo(400, 300).jpeg().toFile(path.join(photoDir, 'unused.jpg'));
  writeFileSync(path.join(photoDir, 'clip.mov'), 'x');
});

afterEach(() => rmSync(dir, { recursive: true, force: true }));

test('imports the sample: resized, no metadata, named, front matter filled', async () => {
  const before = await sharp(path.join(photoDir, 'IMG_0002.JPG')).metadata();
  assert.ok(before.exif, 'the source photo carries metadata');

  const result = await create({ slug: 'sample-post', date: '2026-02-03' });
  const images = path.join(publicDir, 'images/blog/sample-post');
  assert.deepEqual(readdirSync(images).sort(), ['photo-01.webp', 'red-house.webp']);
  assert.deepEqual(result.skipped.sort(), ['clip.mov', 'unused.jpg']);

  const after = await sharp(path.join(images, 'photo-01.webp')).metadata();
  assert.equal(after.format, 'webp');
  assert.deepEqual([after.width, after.height], [1067, 1600]);
  assert.equal(after.exif ?? after.xmp ?? after.iptc, undefined);

  const text = readFileSync(path.join(contentDir, 'sample-post.md'), 'utf8');
  assert.match(text, /^title: "範例文章｜這是測試用的假內容"$/m);
  assert.match(text, /^description: "這是示範檔，不是真的遊記。第一段會變成文章的簡介。"$/m);
  assert.match(text, /^date: 2026-02-03$/m);
  assert.match(text, /^cover: "\/images\/blog\/sample-post\/photo-01.webp"$/m);
  assert.match(text, /^draft: true$/m);
  assert.match(text, /!\[海邊的範例照片\]\(\/images\/blog\/sample-post\/photo-01.webp\)/);
  assert.match(text, /^@photo \/images\/blog\/sample-post\/red-house.webp \| 用檔名/m);
  assert.doesNotMatch(text, /^# /m);
});

test('writes nothing when something is wrong, and never overwrites', async () => {
  await assert.rejects(create({ slug: 'bad', destination: 'atlantis' }), /unknown destination "atlantis"/);
  await assert.rejects(create({ slug: 'Bad Name' }), /cannot be the page address/);
  rmSync(path.join(photoDir, 'Red House.png'));
  await assert.rejects(create({ slug: 'bad' }), /not in the photo folder: Red House.png/);
  await assert.rejects(create({ slug: 'huwei-favorland' }), /already exists/);
  assert.deepEqual(readdirSync(contentDir), ['huwei-favorland.md']);
  assert.ok(!existsSync(path.join(publicDir, 'images/blog')));
});

test('text without photos gets them all, in natural order; tricky names work', async () => {
  const names = ['IMG_10.jpg', 'IMG_9 (1).jpg', '日落.jpg'];
  await Promise.all(names.map((name) => photo(40, 30).jpeg().toFile(path.join(photoDir, name))));
  const plain = path.join(dir, 'plain.md');
  writeFileSync(plain, '# 標題\n\n第一段。\n');
  const all = await create({ destination: 'yunlin', publish: true }, plain);
  assert.equal(all.appended, 6);
  assert.deepEqual(all.photos.slice(0, 3).map(([from]) => from), ['IMG_0002.JPG', 'IMG_9 (1).jpg', 'IMG_10.jpg']);
  assert.doesNotMatch(readFileSync(all.articleFile, 'utf8'), /draft/);

  const tricky = path.join(dir, 'tricky.md');
  writeFileSync(tricky, '# 標題\n\n第一段。\n\n![一](IMG_9 (1).jpg) ![二](%E6%97%A5%E8%90%BD.jpg)\n');
  const some = await create({ destination: 'yunlin' }, tricky);
  assert.deepEqual(some.photos.map(([from]) => from), ['IMG_9 (1).jpg', '日落.jpg']);
});

test('check: accepts a good article and explains each problem', async () => {
  assert.equal(await problems(post()), '');
  assert.match(await problems(post('darft: true')), /unknown field "darft"/);
  assert.match(await problems(post('draft: "true"')), /"draft" must be true or false/);
  assert.match(await problems(post().replace('2026-01-01', '2026-02-30')), /"date" must be a real day/);
  assert.match(await problems(post().replace('title: 標題\n', '')), /"title" is missing/);
  assert.match(await problems(post().replace('type: spot', 'type: toString')), /unknown type/);
  assert.match(await problems(post('', '![x](/images/A.webp)')), /photo not found: public\/images\/A.webp/);
  assert.match(await problems(post('', '![x](a.webp)')), /must start with/);
  assert.match(await problems(post('', '@photo wiki:No Such Page | x')), /no Wikipedia photo/);
  assert.match(await problems(post('', '@reel https://example.com/reel/1/')), /needs an Instagram reel link/);
  assert.match(await problems(post('', '@reels https://www.instagram.com/reel/1/')), /unknown line "@reels"/);
  assert.match(await problems(post('', '票價【待查】')), /待查/);
  assert.equal(await problems(post('draft: true', '票價【待查】')), '');
  assert.match(await problems(post('', '[x](/guides/nope)')), /does not exist/);
  assert.match(await problems('---\ntitle: [\n---\n'), /cannot be read/);
});

test('check: live articles may not link to hidden ones; photos may not keep metadata', async () => {
  await problems(post('draft: true'), 'hidden');
  assert.match(await problems(post('', '[x](/guides/hidden)')), /not published yet/);
  await photo(20, 20).jpeg().withExif({ IFD0: { Make: 'Sample' } }).toFile(path.join(publicDir, 'images/b.jpg'));
  assert.match(await problems(post('', '![x](/images/b.jpg)')), /camera data/);
});

test('drafts and future dates are hidden; the day changes at midnight in Taiwan', () => {
  assert.equal(todayInTaipei(new Date('2026-12-31T15:59:00Z')), '2026-12-31');
  assert.equal(todayInTaipei(new Date('2026-12-31T16:00:00Z')), '2027-01-01');
  assert.ok(isPublished({ date: '2027-01-01' }, '2027-01-01'));
  assert.ok(isPublished({ date: '2027-01-01', draft: false }, '2027-01-01'));
  assert.ok(!isPublished({ date: '2027-01-02' }, '2027-01-01'));
  assert.ok(!isPublished({ date: '2026-01-01', draft: true }, '2027-01-01'));
  assert.ok(isDraft('yes'));
});

test('reel links: only Instagram, without tracking', () => {
  const url = 'https://www.instagram.com/reel/Ab_1-2/';
  assert.deepEqual(parseReel('https://instagram.com/someone/reel/Ab_1-2/?igsh=xyz'), { url, embedUrl: `${url}embed/` });
  assert.equal(parseReel('https://www.instagram.com/reels/Ab_1-2')?.url, url);
  assert.equal(parseReel('https://www.instagram.com/p/Ab_1-2/')?.url, 'https://www.instagram.com/p/Ab_1-2/');
  ['https://evil.com/reel/1/', 'https://www.instagram.com.evil.com/reel/1/', 'javascript:alert(1)', 'https://www.instagram.com/someone/']
    .forEach((link) => assert.equal(parseReel(link), undefined));
});
