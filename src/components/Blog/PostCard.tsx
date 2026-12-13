import Link from 'next/link';
import { Clock } from 'lucide-react';
import { DESTINATIONS, POST_TYPES, type PostMeta } from '@/lib/blog-meta';

/** Photo card linking to a travel diary post. */
export default function PostCard({ post }: { post: PostMeta }) {
  const destination = DESTINATIONS[post.destination];
  return (
    <Link
      href={`/guides/${post.slug}`}
      className="group flex flex-col overflow-hidden rounded-[22px] bg-card text-left text-foreground shadow-card outline outline-border transition-all duration-300 [text-decoration:none] hover:-translate-y-[3px] hover:shadow-glow"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
        <img
          src={post.coverUrl}
          alt={post.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
        />
        <span className="absolute left-[12px] top-[12px] rounded-full bg-holo px-[10px] py-[4px] text-[12px] font-bold text-white shadow-glow">
          {POST_TYPES[post.type]}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-[18px]">
        <p className="m-0 text-[12px] font-semibold tracking-[0.08em] text-muted-foreground">
          {`${destination?.flag ?? ''} ${destination?.name ?? post.destination}`}
        </p>
        <h3 className="m-0 mt-[6px] font-display text-[19px] font-bold leading-[1.35]">{post.title}</h3>
        <p className="m-0 mt-[8px] line-clamp-2 text-[14px] leading-[1.7] text-muted-foreground">{post.description}</p>
        <p className="m-0 mt-auto flex items-center gap-[10px] pt-[14px] text-[12px] text-muted-foreground">
          <span>{post.updated.replaceAll('-', '/')}</span>
          <span className="inline-flex items-center gap-[3px]">
            <Clock className="size-[12px]" />
            {`${post.minutes} 分鐘`}
          </span>
        </p>
      </div>
    </Link>
  );
}
