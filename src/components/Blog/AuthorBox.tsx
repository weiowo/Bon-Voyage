import InstagramIcon from '@/components/Blog/InstagramIcon';
import { AUTHOR } from '@/lib/site';

/** Who writes the guides: a short bio, contact email and Instagram link. */
export default function AuthorBox({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-start gap-[14px] rounded-[20px] bg-card p-[16px] text-left shadow-card outline outline-border ${className}`}>
      {AUTHOR.photo ? (
        <img
          src={AUTHOR.photo}
          alt={AUTHOR.name}
          className="size-[52px] shrink-0 rounded-full object-cover shadow-card"
        />
      ) : (
        <span
          aria-hidden="true"
          className="inline-flex size-[52px] shrink-0 items-center justify-center rounded-full bg-holo font-display text-[22px] font-bold text-white"
        >
          W
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="m-0 text-[14px] leading-[1.8] text-foreground">{AUTHOR.intro}</p>
        <p className="m-0 mt-[8px] text-[13px] text-muted-foreground">
          聯絡信箱：
          <a href={`mailto:${AUTHOR.email}`} className="text-muted-foreground underline-offset-2 hover:text-brand">{AUTHOR.email}</a>
        </p>
        <a
          href={AUTHOR.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-[10px] inline-flex h-[34px] items-center gap-[6px] rounded-full bg-holo px-[12px] text-[13px] font-semibold text-white [text-decoration:none] transition-shadow hover:shadow-glow"
        >
          <InstagramIcon className="size-[14px]" />
          {`@${AUTHOR.instagram}`}
        </a>
      </div>
    </div>
  );
}
