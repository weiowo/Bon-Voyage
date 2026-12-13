import InstagramIcon from '@/components/Blog/InstagramIcon';
import { AUTHOR } from '@/lib/site';

/** Who writes the diary, with a link to Instagram. */
export default function AuthorBox({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-[14px] rounded-[20px] bg-card p-[16px] text-left shadow-card outline outline-border ${className}`}>
      <span
        aria-hidden="true"
        className="inline-flex size-[52px] shrink-0 items-center justify-center rounded-full bg-holo font-display text-[22px] font-bold text-white"
      >
        W
      </span>
      <div className="min-w-0 flex-1">
        <p className="m-0 font-display text-[17px] font-bold text-foreground">{`${AUTHOR.name} 的攻略`}</p>
        <p className="m-0 mt-[2px] text-[13px] leading-[1.6] text-muted-foreground">{AUTHOR.intro}</p>
      </div>
      <a
        href={AUTHOR.instagramUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-[38px] shrink-0 items-center gap-[6px] rounded-full bg-holo px-[14px] text-[13px] font-semibold text-white [text-decoration:none] transition-shadow hover:shadow-glow"
      >
        <InstagramIcon className="size-[15px]" />
        {`@${AUTHOR.instagram}`}
      </a>
    </div>
  );
}
