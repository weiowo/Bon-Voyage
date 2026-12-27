# Adding an article

```bash
pnpm article:new <photo-folder> <text-file> --slug kyoto-autumn --destination yunlin --type spot
```

Needs Node 22.18 or later. `pnpm article:new --help` lists every option.

The command

1. resizes the photos to at most 1600 px, converts them to WebP and removes all metadata (GPS, EXIF);
2. names them: `Red House.png` becomes `red-house.webp`, camera names like `IMG_1234.HEIC` become `photo-01.webp`;
3. writes `public/images/blog/<slug>/` and `content/blog/<slug>.md` with the front matter filled in;
4. checks the result. If anything is wrong it lists the problems and writes nothing.

New articles are drafts (`draft: true`) unless you pass `--publish`.

## The text file

Plain Markdown; [`sample.md`](./sample.md) is an example. Use the photos' own file names:

```markdown
# 標題會變成文章標題

第一段會變成簡介。

![照片說明](IMG_1234.HEIC)

@photo Red House.png | 橫式大圖加說明

@reel https://www.instagram.com/reel/ABC123/ | 說明
```

- Photos the text does not mention are left out and listed. If it mentions none, all of them go at the end.
- Any front matter field can be written at the top of the file; command options win.
- A new destination must first be added to `DESTINATIONS` in `src/lib/blog-meta.ts`.
- `@reel` contacts Instagram only after a tap. Some reels (often those with licensed music) then show "Watch on
  Instagram" instead of playing on the page; Instagram decides that.
- HEIC photos convert only on a Mac. Elsewhere, export them as JPEG first.

## Checking

`pnpm article:check` checks every article, and CI runs it on every push. It covers required and misspelled
fields, the destination and type, real dates, photo paths (including upper and lower case), leftover photo
metadata, `@` lines, links between guides, and any 【待查】 left in an article that is not a draft.

## Drafts and scheduling

| Front matter | On the site |
|---|---|
| `draft: true` | Hidden everywhere: page (404), lists, search, sitemap, feed |
| `date:` in the future (Taiwan time) | Hidden the same way until the site is **built** on or after that day |
| neither | Published |

Preview hidden articles with `SHOW_DRAFTS=1 pnpm dev`. The production site ignores that setting.

**Scheduling needs a daily rebuild, which is not set up.** Pages are made at build time, so a scheduled
article appears with the first deploy on or after its date. To automate it, create a Vercel Deploy Hook for
`main` and have a scheduler call it shortly after midnight Taiwan time (16:05 UTC). Keep the hook URL secret.

**Hidden does not mean private.** This repository is public, and files in `public/` are served even when
the article is a draft. Do not commit text or photos you would not show anyone.
