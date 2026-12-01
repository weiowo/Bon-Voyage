import React from 'react';
import { cn } from '@/lib/utils';

interface Tab<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface PageTabsProps<T extends string> {
  tabs: Tab<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** Segmented tabs used on the member pages. */
export default function PageTabs<T extends string>({ tabs, value, onChange }: PageTabsProps<T>) {
  return (
    <div role="tablist" className="mb-[22px] inline-flex gap-[4px] rounded-[14px] bg-muted p-[4px]">
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              `inline-flex h-[36px] items-center gap-[8px] rounded-[10px] border-0 px-[16px] text-[14px]
              font-semibold cursor-pointer transition-all`,
              active ? 'bg-card text-foreground shadow-card' : 'bg-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span
                className={cn(
                  'min-w-[22px] rounded-full px-[7px] py-[1px] text-[12px]',
                  active ? 'bg-holo text-white' : 'bg-border text-muted-foreground',
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
