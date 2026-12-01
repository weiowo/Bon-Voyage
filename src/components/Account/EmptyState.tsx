import React, { type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: ReactNode;
}

export default function EmptyState({
  icon: Icon, title, body, action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-[10px] rounded-[24px] border border-dashed border-border bg-card/60 px-[24px] py-[56px] text-center">
      <span className="inline-flex h-[64px] w-[64px] items-center justify-center rounded-[20px] bg-holo text-white shadow-glow">
        <Icon className="size-[28px]" />
      </span>
      <h2 className="m-0 mt-[8px] font-display text-[20px] font-bold text-foreground">{title}</h2>
      <p className="m-0 max-w-[360px] text-[14px] leading-[1.7] text-muted-foreground">{body}</p>
      {action && <div className="mt-[8px]">{action}</div>}
    </div>
  );
}
