/* eslint-disable no-console */
// Adds an article from a photo folder and a text file. See scripts/article/README.md.
import path from 'node:path';
import { parseArgs } from 'node:util';
import { DESTINATIONS, POST_TYPES } from '../../src/lib/blog-meta.ts';
import { ArticleError, createArticle } from './create.mjs';

const USAGE = `Usage: pnpm article:new <photo-folder> <text-file> [options]

  --slug          page address, e.g. kyoto-autumn (default: the text file's name)
  --destination   ${Object.keys(DESTINATIONS).join(', ')}
  --type          ${Object.keys(POST_TYPES).join(', ')} (default: diary)
  --title         default: the first "# heading"
  --description   default: the first paragraph
  --date          yyyy-MM-dd (default: today); a future day schedules the post
  --cover         a photo in the folder (default: the first photo used)
  --tags          comma-separated
  --publish       leave out draft: true

The same fields can be written at the top of the text file instead.`;

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      ...Object.fromEntries(['slug', 'destination', 'type', 'title', 'description', 'date', 'cover', 'tags']
        .map((name) => [name, { type: 'string' }])),
      publish: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    console.log(USAGE);
  } else if (positionals.length !== 2) {
    throw new ArticleError(USAGE);
  } else {
    const [photoDir, textFile] = positionals;
    const result = await createArticle({
      photoDir,
      textFile,
      options: { ...values, tags: values.tags?.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean) },
    });
    const { fields } = result;
    console.log(`Created ${path.relative(process.cwd(), result.articleFile)}`);
    result.photos.forEach(([from, to]) => console.log(`  ${from} -> ${to}`));
    if (result.appended) console.log('The text named no photos, so all of them are at the end. Move them where they belong.');
    if (result.skipped.length) console.log(`Not used: ${result.skipped.join(', ')}`);
    console.log(`Title: ${fields.title}\nDescription: ${fields.description}`);
    console.log(fields.draft
      ? `Hidden as a draft. Preview: SHOW_DRAFTS=1 pnpm dev, then /guides/${result.slug}. To publish, remove "draft: true".`
      : `Not a draft: once merged, it goes live on ${fields.date} or the first build after it.`);
  }
} catch (error) {
  if (!(error instanceof ArticleError) && !error.code?.startsWith('ERR_PARSE_ARGS')) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
