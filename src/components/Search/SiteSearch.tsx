'use client';

import {
  useEffect, useMemo, useRef, useState,
} from 'react';
import { Search, X } from 'lucide-react';
import { Link } from '@/lib/router';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { SearchItem } from '@/app/api/search-index/route';

// Fetched once per page load and shared between openings of the search box.
let indexRequest: Promise<SearchItem[]> | undefined;
function loadIndex() {
  indexRequest ??= fetch('/api/search-index')
    .then((response) => response.json() as Promise<{ items: SearchItem[] }>)
    .then((data) => data.items)
    .catch(() => {
      indexRequest = undefined;
      return [];
    });
  return indexRequest;
}

const iconButton = `inline-flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full border
  border-solid border-border bg-glass text-foreground cursor-pointer backdrop-blur-md transition-all
  hover:shadow-glow outline-none focus-visible:ring-2 focus-visible:ring-ring`;

/**
 * Header search: the icon expands into an input in place, with results listed
 * below it. Closes on Escape, on a click outside, or with the close icon.
 */
export default function SiteSearch({ className }: { className?: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<SearchItem[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    loadIndex().then(setItems);
    inputRef.current?.focus();

    const close = () => {
      setOpen(false);
      setQuery('');
    };
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const results = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return [];
    return items
      .filter((item) => {
        const haystack = `${item.title} ${item.description} ${item.meta} ${item.text}`.toLowerCase();
        return terms.every((term) => haystack.includes(term));
      })
      .slice(0, 20);
  }, [items, query]);

  const toggle = () => {
    if (open) {
      setOpen(false);
      setQuery('');
    } else {
      setOpen(true);
    }
  };

  return (
    <div ref={rootRef} className={cn('relative flex items-center gap-[8px]', className)}>
      {open && (
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('search.placeholder')}
          aria-label={t('search.title')}
          className="h-[36px] w-[min(260px,calc(100vw-220px))] rounded-full border border-solid border-border bg-glass px-[14px] text-[14px] text-foreground outline-none backdrop-blur-md focus-visible:ring-2 focus-visible:ring-ring"
        />
      )}
      <button
        type="button"
        aria-label={open ? t('search.close') : t('search.open')}
        title={open ? t('search.close') : t('search.open')}
        onClick={toggle}
        className={iconButton}
      >
        {open ? <X className="size-[17px]" /> : <Search className="size-[17px]" />}
      </button>

      {open && query.trim() && (
        <ul className="fixed inset-x-[16px] top-[68px] z-[2100] m-0 max-h-[60vh] list-none overflow-y-auto rounded-[16px] text-left bg-card p-[6px] shadow-card outline outline-border laptop:absolute laptop:inset-x-auto laptop:right-0 laptop:top-[calc(100%+8px)] laptop:w-[360px] overflow-y-auto rounded-[16px] bg-card p-[6px] shadow-card outline outline-border">
          {results.length === 0 && (
            <li className="px-[8px] py-[16px] text-center text-[14px] text-muted-foreground">{t('search.empty')}</li>
          )}
          {results.map((item) => (
            <li key={`${item.kind}-${item.href}`}>
              <Link
                to={item.href}
                onClick={() => {
                  setOpen(false);
                  setQuery('');
                }}
                className="block rounded-[12px] px-[10px] py-[10px] text-foreground [text-decoration:none] hover:bg-muted"
              >
                <span className="block text-[15px] font-semibold">{item.title}</span>
                <span className="mt-[2px] block text-[13px] text-muted-foreground">{item.meta}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
