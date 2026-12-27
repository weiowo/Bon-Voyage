/* eslint-disable no-console */
// Checks every article in content/blog, or only the ones named:
//   pnpm article:check
//   pnpm article:check huwei-favorland
import path from 'node:path';
import { checkArticles } from './validate.mjs';

const slugs = process.argv.slice(2).map((name) => path.basename(name, '.md'));
const results = await checkArticles({ slugs: slugs.length ? slugs : undefined });
const missing = slugs.filter((slug) => !results.some(([found]) => found === slug));
const broken = results.filter(([, errors]) => errors.length > 0);

missing.forEach((slug) => console.error(`content/blog/${slug}.md does not exist`));
broken.forEach(([slug, errors]) => {
  console.error(`content/blog/${slug}.md`);
  errors.forEach((error) => console.error(`  - ${error}`));
});
if (missing.length || broken.length) process.exitCode = 1;
else console.log(`${results.length} article${results.length === 1 ? '' : 's'} OK`);
