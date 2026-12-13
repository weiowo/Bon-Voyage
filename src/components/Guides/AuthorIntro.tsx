import InstagramIcon from '@/components/Blog/InstagramIcon';
import { AUTHOR } from '@/lib/site';

/** Guides page section: who writes the guides, with contact links and a photo strip. */
export default function AuthorIntro() {
  return (
    <section className="mx-auto mt-[40px] w-[min(1180px,calc(100%-32px))]">
      <div className="flex flex-col gap-[24px] rounded-[24px] bg-card p-[24px] text-left shadow-card outline outline-border laptop:flex-row laptop:items-start laptop:p-[32px]">
        <div className="flex items-center gap-[16px] laptop:w-[340px] laptop:shrink-0 laptop:flex-col laptop:items-start">
          {AUTHOR.photo ? (
            <img
              src={AUTHOR.photo}
              alt={AUTHOR.name}
              className="size-[88px] shrink-0 rounded-full object-cover shadow-card laptop:size-[120px]"
            />
          ) : (
            <span
              aria-hidden="true"
              className="inline-flex size-[88px] shrink-0 items-center justify-center rounded-full bg-holo font-display text-[36px] font-bold text-white laptop:size-[120px] laptop:text-[44px]"
            >
              W
            </span>
          )}
          <div className="min-w-0">
            <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.22em] text-holo">關於作者</p>
            <p className="m-0 mt-[4px] font-display text-[22px] font-bold text-foreground">{AUTHOR.name}</p>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <p className="m-0 text-[16px] leading-[1.8] text-foreground">{AUTHOR.intro}</p>
          <div className="mt-[14px] flex flex-wrap items-center gap-x-[16px] gap-y-[10px]">
            <a
              href={`mailto:${AUTHOR.email}`}
              className="text-[14px] text-muted-foreground underline-offset-2 hover:text-brand"
            >
              {`聯絡信箱：${AUTHOR.email}`}
            </a>
            <a
              href={AUTHOR.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-[34px] items-center gap-[6px] rounded-full bg-holo px-[12px] text-[13px] font-semibold text-white [text-decoration:none] transition-shadow hover:shadow-glow"
            >
              <InstagramIcon className="size-[14px]" />
              {`@${AUTHOR.instagram}`}
            </a>
          </div>

          {AUTHOR.photos.length > 0 && (
            <div className="mt-[20px] grid grid-cols-3 gap-[10px] max-mobile-lg:grid-cols-2">
              {AUTHOR.photos.map((src, index) => (
                <img
                  key={src}
                  src={src}
                  alt={`${AUTHOR.name} 的旅行照片 ${index + 1}`}
                  loading="lazy"
                  className="aspect-[4/3] w-full rounded-[14px] object-cover"
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
