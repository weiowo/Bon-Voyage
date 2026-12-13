import InstagramIcon from '@/components/Blog/InstagramIcon';
import { AUTHOR } from '@/lib/site';

/** Guides page sidebar: a large profile photo, bio, contact and travel photos. */
export default function AuthorIntro() {
  return (
    <aside className="flex flex-col gap-[16px] rounded-[22px] bg-card p-[18px] text-left shadow-card outline outline-border laptop:sticky laptop:top-[84px]">
      {AUTHOR.profilePhoto ? (
        <img
          src={AUTHOR.profilePhoto}
          alt={AUTHOR.name}
          className="aspect-[4/3] w-full rounded-[16px] object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="flex aspect-[4/3] w-full items-center justify-center rounded-[16px] bg-holo font-display text-[56px] font-bold text-white"
        >
          W
        </span>
      )}

      <div>
        <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.22em] text-holo">關於作者</p>
        <p className="m-0 mt-[4px] font-display text-[22px] font-bold text-foreground">{AUTHOR.name}</p>
      </div>

      <p className="m-0 text-[15px] leading-[1.8] text-foreground">{AUTHOR.intro}</p>

      <div className="flex flex-col items-start gap-[10px]">
        <a
          href={`mailto:${AUTHOR.email}`}
          className="text-[13px] text-muted-foreground underline-offset-2 hover:text-brand"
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
        <div className="grid grid-cols-3 gap-[8px]">
          {AUTHOR.photos.map((src, index) => (
            <img
              key={src}
              src={src}
              alt={`${AUTHOR.name} 的旅行照片 ${index + 1}`}
              loading="lazy"
              className="aspect-square w-full rounded-[10px] object-cover"
            />
          ))}
        </div>
      )}
    </aside>
  );
}
