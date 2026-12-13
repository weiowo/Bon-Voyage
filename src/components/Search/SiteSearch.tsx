'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogTitle,
} from '@/components/ui/dialog';
import { Link } from '@/lib/router';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { SearchItem } from '@/app/api/search-index/route';

// Fetched once per page load and shared between openings of the dialog.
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

const iconButton = `inline-flex h-[36px] w-[36px] items-center justify-center rounded-full border
  border-solid border-border bg-glass text-foreground cursor-pointer backdrop-blur-md transition-all
  hover:shadow-glow outline-none focus-visible:ring-2 focus-visible:ring-ring`;

/** Header search: opens a dialog that searches the guides and written articles. */
export default function SiteSearch({ className }: { className?: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<SearchItem[]>([]);

  useEffect(() => {
    if (open) loadIndex().then(setItems);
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

  return (
    <>
      <button
        type="button"
        aria-label={t('search.open')}
        title={t('search.open')}
        onClick={() => setOpen(true)}
        className={cn(iconButton, className)}
      >
        <Search className="size-[17px]" />
      </button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setQuery('');
        }}
      >
        <DialogContent className="w-[min(560px,calc(100%-32px))] p-[16px]">
          <DialogTitle className="sr-only">{t('search.title')}</DialogTitle>
          <DialogDescription className="sr-only">{t('search.title')}</DialogDescription>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('search.placeholder')}
            className="h-[44px] w-full rounded-[12px] border border-solid border-border bg-muted px-[14px] text-[15px] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <ul className="m-0 mt-[12px] max-h-[60vh] list-none overflow-y-auto p-0">
            {query.trim() && results.length === 0 && (
              <li className="px-[8px] py-[16px] text-center text-[14px] text-muted-foreground">{t('search.empty')}</li>
            )}
            {results.map((item) => (
              <li key={`${item.kind}-${item.href}`}>
                <Link
                  to={item.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-[12px] px-[10px] py-[10px] text-foreground [text-decoration:none] hover:bg-muted"
                >
                  <span className="block text-[15px] font-semibold">{item.title}</span>
                  <span className="mt-[2px] block text-[13px] text-muted-foreground">{item.meta}</span>
                </Link>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
