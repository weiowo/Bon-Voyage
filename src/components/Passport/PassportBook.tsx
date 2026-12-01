import React, {
  useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties, type ReactNode,
} from 'react';
import {
  BookOpen, ChevronLeft, ChevronRight, PenLine, Plane, Plus, X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { continentOf, countryByCode } from '@/lib/geo/countries';
import type { PassportEntry } from '@/lib/passport';

// The book is laid out at a fixed size and scaled to fit, so every page keeps
// a passport's proportions (88 × 125 mm) on any screen.
const PAGE_W = 380;
const PAGE_H = 540;
const BOOK_W = PAGE_W * 2;
const STAMPS_PER_PAGE = 4;
const TURN_MS = 750;

/** Ink colour per continent, so the visa pages look varied. */
const INK: Record<string, string> = {
  AS: '#d6336c', EU: '#5f3dc4', NA: '#0b7285', SA: '#d9480f', AF: '#a87b00', OC: '#087f5b', AN: '#495057',
};

const hash = (text: string) => [...text].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 997, 7);

const PAPER: CSSProperties = {
  backgroundColor: '#f6f1e3',
  backgroundImage: [
    // Security print: fine guilloche rings and diagonal hatching.
    'repeating-radial-gradient(circle at 50% 115%, rgba(95,61,196,0.07) 0 1px, transparent 1px 10px)',
    'repeating-linear-gradient(118deg, rgba(214,51,108,0.035) 0 1px, transparent 1px 8px)',
    'radial-gradient(120% 80% at 50% 50%, transparent 60%, rgba(120,95,40,0.08))',
  ].join(','),
};

const LEATHER: CSSProperties = {
  backgroundColor: '#1b2140',
  backgroundImage: [
    'radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)',
    'radial-gradient(rgba(0,0,0,0.25) 1px, transparent 1px)',
    'radial-gradient(140% 100% at 30% 20%, rgba(120,140,255,0.18), transparent 60%)',
  ].join(','),
  backgroundSize: '3px 3px, 5px 5px, 100% 100%',
  backgroundPosition: '0 0, 1px 2px, 0 0',
};

/** Globe-and-orbit emblem, drawn in holo foil on the cover and faintly inside. */
function Emblem({ size, foil = true }: { size: number; foil?: boolean }) {
  const stroke = foil ? 'url(#passport-foil)' : 'currentColor';
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="40" fill="none" stroke={stroke} strokeWidth="2.5" />
      <ellipse cx="60" cy="60" rx="16" ry="40" fill="none" stroke={stroke} strokeWidth="2" />
      <ellipse cx="60" cy="60" rx="31" ry="40" fill="none" stroke={stroke} strokeWidth="1.5" />
      <path d="M22 46h76M20 60h80M22 74h76" stroke={stroke} strokeWidth="1.5" />
      <ellipse cx="60" cy="60" rx="56" ry="18" fill="none" stroke={stroke} strokeWidth="2" transform="rotate(-24 60 60)" />
      <path d="M103 34l6-3-2 6-4 1z" fill={stroke} />
    </svg>
  );
}

function Stamp({
  entry, locale, onClick,
}: { entry: PassportEntry; locale: string; onClick: () => void }) {
  const { t } = useI18n();
  const info = countryByCode(entry.code, locale);
  const ink = INK[continentOf(entry.code) ?? ''] ?? '#5f3dc4';
  const h = hash(entry.code);
  const shape = h % 3; // circle, rounded rectangle or ticket
  const fromTrip = entry.trips.length > 0;
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      title={[info?.name, entry.date, ...entry.trips.map((trip) => trip.title)]
        .filter(Boolean).join(' · ')}
      style={{
        color: ink,
        borderColor: ink,
        transform: `translate(${(h % 13) - 6}px, ${(h % 11) - 5}px) rotate(${(h % 23) - 11}deg)`,
        filter: 'url(#stamp-ink)',
      }}
      className={cn(
        'relative flex flex-col items-center justify-center border-[3px] border-solid bg-transparent p-[6px] text-center cursor-pointer',
        'opacity-[0.88] mix-blend-multiply transition-transform hover:scale-[1.06]',
        'outline outline-[1.5px] outline-offset-[3px] outline-current',
        shape === 0 && 'size-[132px] rounded-full',
        shape === 1 && 'size-[128px] rounded-[20px]',
        shape === 2 && 'h-[112px] w-[146px] rounded-[6px] border-dashed',
      )}
    >
      <span className="text-[10px] font-bold uppercase tracking-[0.22em]">{fromTrip ? 'Arrived' : 'Visited'}</span>
      <span className="my-[2px] text-[28px] leading-none">{info?.flag}</span>
      <span className="max-w-[112px] truncate font-display text-[14px] font-bold uppercase leading-tight">
        {info?.nameEn ?? entry.code}
      </span>
      <span className="mt-[2px] font-mono text-[11px] font-bold tracking-[0.06em]">{entry.date.replaceAll('-', '.')}</span>
      <span className="absolute bottom-[4px] right-[10px] inline-flex" aria-label={fromTrip ? t('passport.fromTrip') : t('passport.manual')}>
        {fromTrip ? <Plane className="size-[12px] -rotate-45" /> : <PenLine className="size-[11px]" />}
      </span>
    </button>
  );
}

interface PassportBookProps {
  entries: PassportEntry[];
  name: string;
  photo: string;
  email?: string;
  stats: { value: ReactNode; label: string }[];
  onAdd: () => void;
  onStampClick: (code: string) => void;
}

/** A passport you can open and leaf through: cover, data page, then visa pages of stamps. */
export default function PassportBook({
  entries, name, photo, email, stats, onAdd, onStampClick,
}: PassportBookProps) {
  const { t, locale } = useI18n();
  const stageRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(BOOK_W);
  const [flipped, setFlipped] = useState(0);
  const [turning, setTurning] = useState<number | null>(null);
  const [peek, setPeek] = useState(false);
  const swipe = useRef<{ x: number; moved: boolean } | null>(null);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const scale = Math.min(1, width / BOOK_W);

  // Stamps fill the book oldest first, like a real passport.
  const chronological = useMemo(
    () => [...entries].sort((a, b) => a.date.localeCompare(b.date)),
    [entries],
  );
  // Faces in reading order: cover, inside cover, data page, visa pages. Each
  // leaf carries two faces, so the count is kept even.
  let visaPages = Math.max(3, Math.ceil((chronological.length + 1) / STAMPS_PER_PAGE));
  if ((3 + visaPages) % 2) visaPages += 1;
  const leaves = (3 + visaPages) / 2;
  const firstEmpty = chronological.length;

  const turnTo = useCallback((next: number) => {
    if (turning !== null || next < 0 || next > leaves || next === flipped) return;
    // The leaf that ends up on top rides above the rest while turning; when
    // closing from deep inside, that is the cover.
    setTurning(Math.min(next, flipped));
    setFlipped(next);
    setPeek(false);
    window.setTimeout(() => setTurning(null), TURN_MS);
  }, [flipped, leaves, turning]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea, [role=dialog]')) return;
      if (e.key === 'ArrowRight') turnTo(flipped + 1);
      if (e.key === 'ArrowLeft') turnTo(flipped - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flipped, turnTo]);

  const passportNo = `BV${String(hash(email ?? name) * 9973).padStart(7, '0').slice(0, 7)}`;
  const issued = chronological[0]?.date ?? new Date().toISOString().slice(0, 10);
  const mrzName = (email?.split('@')[0] ?? name).toUpperCase().replace(/[^A-Z]/g, '<');

  const pageNumber = (n: number) => (
    <p className="absolute inset-x-[0] bottom-[16px] m-0 text-center font-mono text-[11px] tracking-[0.2em] opacity-50">{`— ${n} —`}</p>
  );

  const visaPage = (index: number) => {
    const start = index * STAMPS_PER_PAGE;
    return (
      <div className="relative flex h-full flex-col px-[26px] pb-[44px] pt-[22px]">
        <div className="flex items-center justify-between border-0 border-b border-solid border-[#2b2740]/15 pb-[8px] text-[11px] font-bold uppercase tracking-[0.24em] opacity-70">
          <span>Visas</span>
          <span>{t('passport.visas')}</span>
        </div>
        <div className="grid flex-1 grid-cols-2 grid-rows-2 place-items-center">
          {Array.from({ length: STAMPS_PER_PAGE }, (_, slot) => {
            const entry = chronological[start + slot];
            if (entry) {
              return (
                <Stamp
                  key={entry.code}
                  entry={entry}
                  locale={locale}
                  onClick={() => onStampClick(entry.code)}
                />
              );
            }
            if (start + slot === firstEmpty) {
              return (
                <button
                  key="add"
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onAdd(); }}
                  className="flex size-[124px] flex-col items-center justify-center gap-[6px] rounded-full border-2 border-dashed border-[#5f3dc4]/40 bg-transparent text-[13px] font-semibold text-[#5f3dc4] cursor-pointer transition-colors hover:border-[#5f3dc4] hover:bg-[#5f3dc4]/5"
                >
                  <Plus className="size-[22px]" />
                  {t('passport.addHere')}
                </button>
              );
            }
            // eslint-disable-next-line react/no-array-index-key
            return <span key={slot} />;
          })}
        </div>
        {pageNumber(index + 2)}
      </div>
    );
  };

  const faces: ReactNode[] = [
    // 0 · Cover
    <div key="cover" className="flex h-full flex-col items-center justify-between px-[40px] py-[60px] text-center" style={LEATHER}>
      <div>
        <p className="m-0 font-display text-[34px] font-bold tracking-[0.32em] text-holo">PASSPORT</p>
        <p className="m-0 mt-[8px] text-[17px] font-semibold tracking-[0.6em] text-holo">{t('passport.coverTitle')}</p>
      </div>
      <Emblem size={170} />
      <div className="flex flex-col items-center gap-[14px]">
        <p className="m-0 font-display text-[20px] font-bold tracking-[0.36em] text-holo">BON VOYAGE</p>
        <svg width="44" height="28" viewBox="0 0 44 28" aria-hidden="true">
          <rect x="1.5" y="1.5" width="41" height="25" rx="3" fill="none" stroke="url(#passport-foil)" strokeWidth="2" />
          <circle cx="22" cy="14" r="6" fill="none" stroke="url(#passport-foil)" strokeWidth="2" />
          <path d="M2 14h14M28 14h14" stroke="url(#passport-foil)" strokeWidth="2" />
        </svg>
      </div>
    </div>,
    // 1 · Inside cover
    <div key="inside" className="relative flex h-full flex-col items-center justify-center px-[44px] text-center" style={PAPER}>
      <span className="absolute inset-[16px] rounded-[8px] border border-solid border-[#5f3dc4]/20" />
      <span className="text-[#5f3dc4]/35"><Emblem size={92} foil={false} /></span>
      <p className="m-0 mt-[18px] text-[11px] font-bold uppercase tracking-[0.3em] opacity-60">Bon Voyage Travel Union</p>
      <p className="m-0 mt-[18px] font-serif text-[15px] italic leading-[1.9] opacity-80">{t('passport.request')}</p>
      <p className="m-0 mt-[26px] font-serif text-[22px] italic text-[#5f3dc4]">— Bon Voyage</p>
    </div>,
    // 2 · Data page
    <div key="data" className="relative flex h-full flex-col px-[24px] pb-[16px] pt-[22px]" style={PAPER}>
      <div className="flex items-baseline justify-between">
        <p className="m-0 font-display text-[18px] font-bold tracking-[0.2em] text-[#5f3dc4]">{`PASSPORT · ${t('passport.coverTitle')}`}</p>
        <p className="m-0 font-mono text-[12px] font-bold opacity-60">P · BNV</p>
      </div>
      <div className="mt-[16px] flex gap-[16px]">
        <div className="relative shrink-0">
          <img src={photo} alt="" className="h-[150px] w-[118px] rounded-[6px] object-cover grayscale-[15%] ring-1 ring-[#2b2740]/20" />
          <span className="absolute -bottom-[10px] -right-[12px] text-[#5f3dc4]/40"><Emblem size={54} foil={false} /></span>
        </div>
        <dl className="m-0 grid min-w-0 flex-1 content-start gap-y-[8px] text-[13px]">
          {[
            [t('passport.holder'), name],
            [t('passport.nationalityLabel'), t('passport.nationality')],
            [t('passport.number'), passportNo],
            [t('passport.issued'), issued.replaceAll('-', '.')],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] opacity-55">{label}</dt>
              <dd className="m-0 truncate font-display text-[15px] font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="mt-[22px] grid grid-cols-2 gap-[8px]">
        {stats.map(({ value, label }) => (
          <div key={label} className="rounded-[10px] border border-solid border-[#5f3dc4]/15 bg-white/50 px-[12px] py-[8px]">
            <p className="m-0 font-display text-[24px] font-bold leading-tight text-[#5f3dc4]">{value}</p>
            <p className="m-0 text-[11px] opacity-65">{label}</p>
          </div>
        ))}
      </div>
      <p className="m-0 mt-auto -mx-[24px] overflow-hidden whitespace-nowrap bg-[#2b2740]/[0.06] px-[24px] py-[10px] font-mono text-[13px] leading-[1.6] tracking-[0.14em] opacity-75">
        {`P<BNV${mrzName}<<<<<<<<<<<<<<<<<<<<<<<<<<<<`}
        <br />
        {`${passportNo}<${String(entries.length).padStart(3, '0')}WORLD<`}
        {`${issued.replaceAll('-', '').slice(2)}<<<<<<<<<<<<`}
      </p>
    </div>,
    ...Array.from({ length: visaPages }, (_, i) => (
      // eslint-disable-next-line react/no-array-index-key
      <div key={`visa-${i}`} className="h-full" style={PAPER}>{visaPage(i)}</div>
    )),
  ];

  const backCover = (
    <div className="relative flex h-full flex-col items-center justify-center px-[44px] text-center" style={PAPER}>
      <span className="absolute inset-[16px] rounded-[8px] border border-solid border-[#5f3dc4]/20" />
      <Plane className="size-[40px] -rotate-45 text-[#5f3dc4]/50" />
      <p className="m-0 mt-[16px] font-serif text-[26px] italic text-[#5f3dc4]">{t('passport.endTitle')}</p>
      <p className="m-0 mt-[10px] text-[14px] leading-[1.8] opacity-70">{t('passport.endBody')}</p>
    </div>
  );

  // Click: right page turns forward, left page turns back. Swipe does the same.
  const pageClick = (leaf: number, side: 'front' | 'back') => () => {
    if (swipe.current?.moved) return;
    if (side === 'front' && leaf === flipped) turnTo(flipped + 1);
    if (side === 'back' && leaf === flipped - 1) turnTo(flipped - 1);
  };

  const closed = flipped === 0;
  const radius = (side: 'front' | 'back') => (side === 'front' ? 'rounded-r-[12px]' : 'rounded-l-[12px]');

  return (
    <div className="w-full">
      {/* Shared defs: holo foil gradient and the rough-ink filter for stamps */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <linearGradient id="passport-foil" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--holo-a)" />
            <stop offset="0.5" stopColor="var(--holo-b)" />
            <stop offset="1" stopColor="var(--holo-c)" />
          </linearGradient>
          <filter id="stamp-ink">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" />
            <feDisplacementMap in="SourceGraphic" scale="3" />
          </filter>
        </defs>
      </svg>

      <div
        ref={stageRef}
        className="relative w-full select-none"
        style={{ height: PAGE_H * scale }}
        onPointerDown={(e) => { swipe.current = { x: e.clientX, moved: false }; }}
        onPointerUp={(e) => {
          const start = swipe.current;
          if (!start) return;
          const dx = e.clientX - start.x;
          if (Math.abs(dx) > 40) {
            start.moved = true;
            turnTo(flipped + (dx < 0 ? 1 : -1));
          }
          // Let the click that follows see `moved`, then reset.
          window.setTimeout(() => { swipe.current = null; }, 0);
        }}
      >
        <div
          className="absolute top-[0]"
          style={{
            width: BOOK_W,
            height: PAGE_H,
            left: (width - BOOK_W * scale) / 2,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          <div
            className="relative h-full w-full text-left text-[#2b2740] [perspective:2400px]"
            style={{
              // Closed, only the cover (right half) shows, so centre it.
              transform: `translateX(${closed ? -PAGE_W / 2 : 0}px)`,
              transition: `transform ${TURN_MS}ms cubic-bezier(.645,.045,.355,1)`,
            }}
          >
            {/* Page block under the leaves, with stacked page edges */}
            <div
              className="absolute left-1/2 top-[0] h-full w-1/2 overflow-hidden rounded-r-[12px] shadow-[4px_4px_0_-1px_#e6dfcc,8px_8px_0_-2px_#d6ceb8,0_30px_60px_-24px_rgba(0,0,0,0.55)]"
            >
              {backCover}
            </div>
            <div
              className="absolute left-[0] top-[0] h-full w-1/2 rounded-l-[12px] bg-[#e6dfcc] shadow-[-4px_4px_0_-1px_#e6dfcc,-8px_8px_0_-2px_#d6ceb8,0_30px_60px_-24px_rgba(0,0,0,0.55)] transition-opacity"
              style={{ opacity: closed ? 0 : 1, transitionDuration: `${TURN_MS / 2}ms` }}
            />

            {Array.from({ length: leaves }, (_, leaf) => {
              const isFlipped = leaf < flipped;
              // Flipped leaves stack upwards on the left, unflipped downwards on
              // the right; the leaf being turned rides above both.
              let z = isFlipped ? leaf + 1 : leaves - leaf;
              if (turning === leaf) z = leaves + 10;
              const tease = leaf === 0 && closed && peek ? -16 : 0;
              return (
                <div
                  // eslint-disable-next-line react/no-array-index-key
                  key={leaf}
                  className="absolute left-1/2 top-[0] h-full w-1/2 [transform-style:preserve-3d]"
                  style={{
                    zIndex: z,
                    transformOrigin: 'left center',
                    transform: `rotateY(${isFlipped ? -180 : tease}deg)`,
                    transition: `transform ${TURN_MS}ms cubic-bezier(.645,.045,.355,1)`,
                  }}
                  onPointerEnter={leaf === 0 ? () => setPeek(true) : undefined}
                  onPointerLeave={leaf === 0 ? () => setPeek(false) : undefined}
                >
                  {(['front', 'back'] as const).map((side) => (
                    // Pages turn with the arrow keys and the buttons below too.
                    // eslint-disable-next-line max-len
                    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
                    <div
                      key={side}
                      onClick={pageClick(leaf, side)}
                      className={cn(
                        'group absolute inset-[0] overflow-hidden [backface-visibility:hidden] [-webkit-backface-visibility:hidden] cursor-pointer',
                        radius(side),
                        side === 'back' && '[transform:rotateY(180deg)]',
                      )}
                    >
                      {faces[leaf * 2 + (side === 'front' ? 0 : 1)]}
                      {/* Gutter shadow by the spine, and a turning sheen */}
                      <span
                        className={cn(
                          'pointer-events-none absolute inset-y-[0] w-[56px]',
                          side === 'front'
                            ? 'left-[0] bg-gradient-to-r from-black/25 via-black/5 to-transparent'
                            : 'right-[0] bg-gradient-to-l from-black/25 via-black/5 to-transparent',
                        )}
                      />
                      <span
                        className="pointer-events-none absolute inset-[0] bg-gradient-to-r from-white/0 via-white/25 to-black/10 transition-opacity"
                        style={{ opacity: turning === leaf ? 1 : 0, transitionDuration: `${TURN_MS / 2}ms` }}
                      />
                      {/* Dog-ear hint on the right page */}
                      {side === 'front' && leaf > 0 && (
                        <span className="pointer-events-none absolute bottom-[0] right-[0] size-[0] bg-[linear-gradient(135deg,transparent_50%,#ddd5bf_50%,#cfc6ad)] shadow-[-2px_-2px_6px_rgba(0,0,0,0.15)] transition-all duration-300 group-hover:size-[34px]" />
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-[18px] flex items-center justify-center gap-[10px]">
        {closed ? (
          <Button variant="holo" onClick={() => turnTo(1)}>
            <BookOpen />
            {t('passport.open')}
          </Button>
        ) : (
          <>
            <Button variant="outline" size="icon" aria-label={t('passport.prevPage')} onClick={() => turnTo(flipped - 1)}>
              <ChevronLeft />
            </Button>
            <span className="min-w-[96px] text-center text-[13px] font-semibold text-muted-foreground">
              {t('passport.page', { page: flipped, total: leaves })}
            </span>
            <Button variant="outline" size="icon" aria-label={t('passport.nextPage')} disabled={flipped >= leaves} onClick={() => turnTo(flipped + 1)}>
              <ChevronRight />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => turnTo(0)} disabled={turning !== null}>
              <X />
              {t('passport.close')}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
