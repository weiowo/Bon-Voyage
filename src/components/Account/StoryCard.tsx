import React from 'react';
import { Trash2 } from 'lucide-react';
import { Link } from '@/lib/router';

interface StoryCardProps {
  to?: string;
  onClick?: () => void;
  image: string;
  title: string;
  subtitle?: string;
  badge?: string;
  onDelete?: () => void;
  deleteLabel?: string;
}

/** Photo card for stories and saved places. */
export default function StoryCard({
  to, onClick, image, title, subtitle, badge, onDelete, deleteLabel,
}: StoryCardProps) {
  const body = (
    <>
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={image}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
        />
        {badge && (
          <span className="absolute left-[10px] top-[10px] rounded-full bg-glass px-[10px] py-[3px] text-[12px] font-semibold text-foreground backdrop-blur-md">
            {badge}
          </span>
        )}
      </div>
      <div className="p-[14px] text-left">
        <p className="m-0 truncate text-[16px] font-semibold text-foreground">{title}</p>
        {subtitle && <p className="m-0 mt-[4px] line-clamp-2 text-[13px] leading-[1.6] text-muted-foreground">{subtitle}</p>}
      </div>
    </>
  );

  const cardClass = `group block w-full overflow-hidden rounded-[20px] border-0 bg-card p-0 text-left
    [text-decoration:none] shadow-card outline outline-border transition-all duration-200
    hover:-translate-y-[3px] hover:shadow-glow cursor-pointer`;

  return (
    <div className="relative">
      {to ? (
        <Link to={to} className={cardClass}>{body}</Link>
      ) : (
        <button type="button" onClick={onClick} className={cardClass}>{body}</button>
      )}
      {onDelete && (
        <button
          type="button"
          aria-label={deleteLabel}
          title={deleteLabel}
          onClick={onDelete}
          className="absolute right-[10px] top-[10px] inline-flex h-[34px] w-[34px] items-center justify-center rounded-full border-0 bg-glass text-foreground cursor-pointer backdrop-blur-md transition-colors hover:bg-pink hover:text-white"
        >
          <Trash2 className="size-[16px]" />
        </button>
      )}
    </div>
  );
}
