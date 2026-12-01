'use client';

import * as React from 'react';
import { DayPicker } from 'react-day-picker';
import { zhTW } from 'react-day-picker/locale/zh-TW';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

function CalendarChevron({ orientation, className }: {
  orientation?: 'up' | 'down' | 'left' | 'right';
  className?: string;
}) {
  const Icon = orientation === 'left' ? ChevronLeft : ChevronRight;
  return <Icon className={cn('size-[16px]', className)} />;
}

const dayButton = `h-[38px] w-[38px] p-0 rounded-[10px] border-0 bg-transparent text-[14px]
  font-medium cursor-pointer text-foreground hover:bg-muted transition-colors
  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`;

/** Themed react-day-picker in the shadcn/ui style; defaults to Traditional Chinese. */
export function Calendar({ className, classNames, ...props }: CalendarProps) {
  return (
    <DayPicker
      locale={zhTW}
      className={cn('p-[4px] text-foreground', className)}
      classNames={{
        months: 'relative flex gap-[24px] max-tablet:flex-col',
        month: 'flex flex-col gap-[12px]',
        month_caption: 'flex h-[36px] items-center justify-center',
        caption_label: 'font-display font-semibold text-[15px]',
        nav: 'absolute inset-x-[0] top-[0] flex h-[36px] items-center justify-between z-[1]',
        button_previous: `${dayButton} inline-flex items-center justify-center`,
        button_next: `${dayButton} inline-flex items-center justify-center`,
        month_grid: 'border-collapse',
        weekdays: 'flex',
        weekday: 'w-[38px] text-[12px] font-medium text-muted-foreground',
        week: 'mt-[4px] flex',
        // Fixed width so empty cells before the 1st keep their column.
        day: 'relative h-[38px] w-[38px] p-0 text-center',
        day_button: dayButton,
        today: '[&>button]:text-accent [&>button]:font-bold',
        outside: 'opacity-40',
        disabled: 'opacity-30 [&>button]:cursor-not-allowed [&>button]:hover:bg-transparent',
        selected: '[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary',
        range_start: '[&>button]:bg-holo [&>button]:text-white rounded-l-[10px] bg-primary/15',
        range_end: '[&>button]:bg-holo [&>button]:text-white rounded-r-[10px] bg-primary/15',
        // `!` so the middle of a range wins over the `selected` styles it also gets.
        range_middle: `bg-primary/15 [&>button]:bg-transparent! [&>button]:text-foreground!
          [&>button]:rounded-none [&>button]:hover:bg-primary/20!`,
        hidden: 'invisible',
        ...classNames,
      }}
      components={{ Chevron: CalendarChevron }}
      // eslint-disable-next-line react/jsx-props-no-spreading
      {...props}
    />
  );
}
