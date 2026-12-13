import React, {
  useLayoutEffect, useRef, useState,
} from 'react';
import {
  addDays, differenceInCalendarDays, format, isSameDay, nextSaturday, startOfDay,
} from 'date-fns';
import { zhTW } from 'date-fns/locale/zh-TW';
import { enUS } from 'date-fns/locale/en-US';
import { ja } from 'date-fns/locale/ja';
import { enUS as dayPickerEn } from 'react-day-picker/locale/en-US';
import { ja as dayPickerJa } from 'react-day-picker/locale/ja';
import { zhTW as dayPickerZh } from 'react-day-picker/locale/zh-TW';
import { Plane, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { Calendar } from '@/components/ui/calendar';

const DATE_LOCALES = { 'zh-TW': zhTW, en: enUS, ja } as const;
const DAY_PICKER_LOCALES = { 'zh-TW': dayPickerZh, en: dayPickerEn, ja: dayPickerJa } as const;
const MAX_DAYS = 30;

export interface TripDates {
  start?: Date;
  end?: Date;
}

// Day cells are sized from the width the calendar really has (see --cell below).
const cell = 'h-[var(--cell)] w-[var(--cell)]';
const MAX_CELL = 44;
const MONTH_GAP = 24;
const chip = (active: boolean) => cn(
  'h-[32px] rounded-full border border-solid px-[12px] text-[13px] font-semibold cursor-pointer transition-all',
  active
    ? 'border-transparent bg-holo text-white shadow-glow'
    : 'border-border bg-background text-foreground hover:border-primary',
);

/**
 * Two-click range picker: the first click sets departure, the second sets
 * return (with a hover preview in between); clicking again starts over.
 */
export default function TripDatePicker({
  value, onChange,
}: { value: TripDates; onChange: (value: TripDates) => void }) {
  const { t, locale } = useI18n();
  // Two months side by side only when the panel is wide enough; cells shrink to fit.
  const boxRef = useRef<HTMLDivElement>(null);
  const [boxWidth, setBoxWidth] = useState(0);
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(([entry]) => setBoxWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const months = boxWidth >= 560 ? 2 : 1;
  const padding = 8; // the calendar's own padding
  const cellSize = boxWidth
    ? Math.min(MAX_CELL, Math.floor(
      (boxWidth - padding - (months - 1) * MONTH_GAP) / (months * 7),
    ))
    : MAX_CELL;
  const [hovered, setHovered] = useState<Date>();
  const today = startOfDay(new Date());
  const { start, end } = value;
  const choosingEnd = Boolean(start && !end);
  const days = start ? differenceInCalendarDays(end ?? start, start) + 1 : 0;

  function pick(day: Date) {
    if (!start || end || day < start) {
      onChange({ start: day, end: undefined });
    } else if (differenceInCalendarDays(day, start) + 1 > MAX_DAYS) {
      onChange({ start, end: addDays(start, MAX_DAYS - 1) });
    } else {
      onChange({ start, end: day });
    }
  }

  // Quick picks
  const weekendStart = today.getDay() === 6 ? today : nextSaturday(today);
  const presets = [
    {
      key: 'thisWeekend', label: t('newTrip.thisWeekend'), from: weekendStart, length: 2,
    },
    {
      key: 'nextWeekend', label: t('newTrip.nextWeekend'), from: addDays(weekendStart, 7), length: 2,
    },
    ...[3, 5, 7].map((length) => ({
      key: `len-${length}`,
      label: t('common.days', { count: length }),
      from: start ?? addDays(today, 1),
      length,
    })),
  ];
  const isActive = (from: Date, length: number) => Boolean(
    start && end && isSameDay(start, from) && days === length,
  );

  const label = (date?: Date) => (date
    ? {
      day: format(date, locale === 'en' ? 'MMM d' : 'M/d', { locale: DATE_LOCALES[locale] }),
      weekday: format(date, 'EEEE', { locale: DATE_LOCALES[locale] }),
    }
    : undefined);
  // Range shown in the grid: the chosen one, or start → hovered day while choosing.
  const previewEnd = choosingEnd && hovered && start && hovered >= start ? hovered : undefined;
  const rangeEnd = end ?? previewEnd;
  const from = label(start);
  const to = label(rangeEnd);

  let summary = t('newTrip.pickStart');
  if (choosingEnd) summary = t('newTrip.pickEnd');
  else if (days === 1) summary = t('newTrip.dayTrip');
  else if (days > 1) summary = t('newTrip.nights', { days, nights: days - 1 });

  return (
    <div className="flex flex-col gap-[16px]">
      {/* Departure → return */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-[10px]">
        {[
          { title: t('newTrip.depart'), date: from, active: !start || Boolean(end) },
          { title: t('newTrip.return'), date: to, active: choosingEnd },
        ].map(({ title, date, active }, i) => (
          <React.Fragment key={title}>
            {i === 1 && <Plane className="size-[18px] rotate-45 text-brand" />}
            <div
              className={cn(
                'rounded-[16px] border border-solid px-[14px] py-[10px] text-left transition-colors',
                active ? 'border-primary bg-primary/8 shadow-glow' : 'border-border bg-background',
              )}
            >
              <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{title}</p>
              <p className={cn('m-0 mt-[2px] font-display text-[22px] font-bold leading-tight', !date && 'text-muted-foreground/60')}>
                {date?.day ?? '—'}
              </p>
              <p className="m-0 text-[12px] text-muted-foreground">{date?.weekday ?? ' '}</p>
            </div>
          </React.Fragment>
        ))}
      </div>

      <div className="flex items-center justify-between gap-[10px]">
        <p className={cn('m-0 text-[14px] font-semibold', days > 0 && !choosingEnd ? 'text-brand' : 'text-muted-foreground')}>
          {summary}
        </p>
        {start && (
          <button
            type="button"
            onClick={() => onChange({})}
            className="inline-flex items-center gap-[4px] border-0 bg-transparent p-0 text-[13px] font-semibold text-muted-foreground cursor-pointer hover:text-foreground"
          >
            <RotateCcw className="size-[13px]" />
            {t('newTrip.clear')}
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-[8px]">
        {presets.map(({
          key, label: text, from: presetFrom, length,
        }) => (
          <button
            key={key}
            type="button"
            className={chip(isActive(presetFrom, length))}
            onClick={() => onChange({ start: presetFrom, end: addDays(presetFrom, length - 1) })}
          >
            {text}
          </button>
        ))}
      </div>

      <div ref={boxRef} className="flex w-full justify-center" onMouseLeave={() => setHovered(undefined)}>
        <Calendar
          style={{ '--cell': `${cellSize}px` } as React.CSSProperties}
          locale={DAY_PICKER_LOCALES[locale]}
          numberOfMonths={months}
          defaultMonth={start ?? today}
          disabled={{ before: today }}
          onDayClick={(day, modifiers) => { if (!modifiers.disabled) pick(day); }}
          onDayMouseEnter={(day) => setHovered(day)}
          modifiers={{
            tripStart: start && rangeEnd ? [start] : [],
            tripEnd: start && rangeEnd ? [rangeEnd] : [],
            tripMiddle: start && rangeEnd ? { after: start, before: rangeEnd } : [],
            // Only a departure so far.
            tripSingle: start && !rangeEnd ? [start] : [],
            weekend: { dayOfWeek: [0, 6] },
          }}
          modifiersClassNames={{
            weekend: '[&>button]:text-pink',
            tripStart: 'rounded-l-[14px] bg-primary/15 [&>button]:bg-holo! [&>button]:text-white! [&>button]:shadow-glow',
            tripEnd: 'rounded-r-[14px] bg-primary/15 [&>button]:bg-holo! [&>button]:text-white! [&>button]:shadow-glow',
            tripSingle: '[&>button]:bg-holo! [&>button]:text-white! [&>button]:shadow-glow',
            tripMiddle: 'bg-primary/15 [&>button]:rounded-none',
          }}
          classNames={{
            weekday: 'w-[var(--cell)] text-[12px] font-semibold text-muted-foreground',
            day_button: `${cell} p-0 rounded-[14px] border-0 bg-transparent text-[15px] font-semibold cursor-pointer
              text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-ring`,
            today: '[&>button]:underline [&>button]:decoration-2 [&>button]:underline-offset-4 [&>button]:decoration-accent',
            week: 'mt-[2px] flex',
            day: `relative p-0 text-center ${cell}`,
          }}
        />
      </div>
    </div>
  );
}
