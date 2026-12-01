import React, {
  useContext, useEffect, useMemo, useRef, useState,
} from 'react';
import { useLoadScript, type LoadScriptProps } from '@react-google-maps/api';
import { format } from 'date-fns';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check, ChevronLeft, ChevronRight, Loader2, PenLine, Plane, Plus, Search, X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogTitle,
} from '@/components/ui/dialog';
import {
  ALL_COUNTRY_CODES, continentOf, countryByCode, countryFromNumericId, type CountryInfo,
} from '@/lib/geo/countries';
import { usePassport, type PassportEntry } from '@/lib/passport';
import AccountLayout from '../components/Account/AccountLayout';
import UserContext from '../components/UserContextComponent';
import Globe, { type GlobeCountry, type GlobeHandle } from '../components/Hero/Globe';
import useCountryShapes from '../components/Hero/useCountryShapes';
import type { PassportStamp } from '../types';

const libraries: LoadScriptProps['libraries'] = ['places'];
const STAMPS_PER_PAGE = 6;
const WORLD_COUNTRIES = 195;

/** Ink colour per continent, so the stamp pages look varied. */
const INK: Record<string, string> = {
  AS: '#e0408f', EU: '#6d4aff', NA: '#0aa5c2', SA: '#e8590c', AF: '#c48a00', OC: '#12a58a', AN: '#64748b',
};

const hash = (text: string) => [...text].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 997, 7);

function Stamp({ entry, locale }: { entry: PassportEntry; locale: string }) {
  const { t } = useI18n();
  const info = countryByCode(entry.code, locale);
  const ink = INK[continentOf(entry.code) ?? ''] ?? '#6d4aff';
  const h = hash(entry.code);
  const shape = h % 3; // circle, rounded rectangle or ticket
  const fromTrip = entry.trips.length > 0;
  return (
    <motion.div
      initial={{ scale: 1.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 0.92 }}
      transition={{ type: 'spring', stiffness: 380, damping: 18 }}
      style={{ color: ink, borderColor: ink, rotate: `${(h % 17) - 8}deg` }}
      title={[info?.name, entry.date].filter(Boolean).join(' · ')}
      className={cn(
        'relative mx-auto flex aspect-square w-full max-w-[124px] flex-col items-center justify-center border-[2.5px] border-solid text-center',
        'outline outline-[1.5px] outline-offset-[3px] outline-current mix-blend-multiply dark:mix-blend-normal',
        shape === 0 && 'rounded-full',
        shape === 1 && 'rounded-[18px]',
        shape === 2 && 'aspect-[5/4] rounded-[6px] border-dashed',
      )}
    >
      <span className="text-[9px] font-bold uppercase tracking-[0.2em]">
        {fromTrip ? 'Arrived' : 'Visited'}
      </span>
      <span className="text-[26px] leading-[1.1]">{info?.flag}</span>
      <span className="max-w-[92%] truncate font-display text-[13px] font-bold uppercase leading-tight">
        {info?.nameEn ?? entry.code}
      </span>
      <span className="mt-[2px] text-[10px] font-semibold tracking-[0.06em]">
        {entry.date.replaceAll('-', '.')}
      </span>
      <span className="absolute -bottom-[2px] right-[6px] inline-flex" aria-label={fromTrip ? t('passport.fromTrip') : t('passport.manual')}>
        {fromTrip ? <Plane className="size-[12px] -rotate-45" /> : <PenLine className="size-[11px]" />}
      </span>
    </motion.div>
  );
}

function AddStampDialog({
  open, onOpenChange, initialCode, onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialCode?: string;
  onSave: (stamp: PassportStamp) => Promise<void>;
}) {
  const { t, locale } = useI18n();
  const [query, setQuery] = useState('');
  const [code, setCode] = useState<string | undefined>(initialCode);
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [saving, setSaving] = useState(false);

  // Reset whenever the dialog opens (possibly with a country from the globe).
  useEffect(() => {
    if (!open) return;
    setCode(initialCode);
    setQuery('');
  }, [open, initialCode]);

  const options = useMemo(() => ALL_COUNTRY_CODES
    .map((c) => countryByCode(c, locale))
    .filter((c): c is CountryInfo => Boolean(c))
    .sort((a, b) => a.name.localeCompare(b.name, locale)), [locale]);
  const k = query.trim().toLowerCase();
  const shown = k
    ? options.filter((c) => `${c.name} ${c.nameEn} ${c.nativeName} ${c.code}`.toLowerCase().includes(k))
    : options;

  async function save() {
    if (!code) return;
    setSaving(true);
    await onSave({ code, date });
    setSaving(false);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[440px]">
        <DialogTitle>{t('passport.addTitle')}</DialogTitle>
        <DialogDescription>{t('passport.addBody')}</DialogDescription>
        <div className="mt-[16px] flex h-[42px] items-center gap-[8px] rounded-[12px] border border-solid border-input bg-background px-[12px] focus-within:border-primary">
          <Search className="size-[16px] text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('passport.search')}
            aria-label={t('passport.search')}
            className="h-full min-w-0 flex-1 border-0 bg-transparent text-[15px] text-foreground outline-none"
          />
        </div>
        <div className="mt-[10px] grid max-h-[240px] grid-cols-2 gap-[6px] overflow-y-auto pr-[4px]">
          {shown.map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => setCode(c.code)}
              className={cn(
                'flex items-center gap-[8px] rounded-[10px] border border-solid px-[10px] py-[8px] text-left text-[14px] cursor-pointer',
                code === c.code ? 'border-primary bg-primary/12 font-semibold text-foreground' : 'border-border bg-background text-foreground hover:border-primary',
              )}
            >
              <span className="text-[18px]">{c.flag}</span>
              <span className="min-w-0 flex-1 truncate">{c.name}</span>
              {code === c.code && <Check className="size-[15px] text-brand" />}
            </button>
          ))}
        </div>
        <label htmlFor="passport-date" className="mt-[16px] block text-[13px] font-semibold text-muted-foreground">
          {t('passport.date')}
        </label>
        <input
          id="passport-date"
          type="date"
          value={date}
          max={format(new Date(), 'yyyy-MM-dd')}
          onChange={(e) => setDate(e.target.value)}
          className="mt-[6px] h-[42px] w-full rounded-[12px] border border-solid border-input bg-background px-[12px] text-[15px] text-foreground outline-none focus:border-primary"
        />
        <Button variant="holo" size="lg" className="mt-[18px] w-full" disabled={!code || !date || saving} onClick={() => save()}>
          {saving ? <Loader2 className="animate-spin" /> : <Check />}
          {t('passport.stamp')}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

/** Globe of visited countries next to a passport book full of stamps. */
export default function Passport() {
  const { t, locale } = useI18n();
  const user = useContext(UserContext);
  const { isLoaded } = useLoadScript({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_API_KEY,
    libraries,
  });
  const {
    entries, finishedTrips, pendingTrips, profile, addStamp, removeStamp,
  } = usePassport(isLoaded);
  const shapes = useCountryShapes();
  const globeRef = useRef<GlobeHandle>(null);
  const [hovered, setHovered] = useState<CountryInfo>();
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState(1);
  const [addOpen, setAddOpen] = useState(false);
  const [addCode, setAddCode] = useState<string>();

  const countries = useMemo<GlobeCountry[]>(
    () => shapes.map((f) => ({ feature: f, info: countryFromNumericId(f.id, locale) })),
    [shapes, locale],
  );
  const visitedCodes = useMemo(() => entries.map((e) => e.code), [entries]);
  const continents = new Set(visitedCodes.map(continentOf).filter(Boolean)).size;
  const pages = Math.max(1, Math.ceil(entries.length / STAMPS_PER_PAGE));
  const currentPage = Math.min(page, pages - 1);
  const pageStart = currentPage * STAMPS_PER_PAGE;
  const pageEntries = entries.slice(pageStart, pageStart + STAMPS_PER_PAGE);
  const name = profile?.name || user.displayName || t('account.traveler');
  const photo = profile?.photo_url || user.photoURL || '/images/seal.webp';
  const mrzName = (profile?.email?.split('@')[0] ?? 'TRAVELER').toUpperCase().replace(/[^A-Z]/g, '<');

  const turn = (delta: number) => {
    setDirection(delta);
    setPage((p) => Math.min(pages - 1, Math.max(0, p + delta)));
  };

  const openAdd = (code?: string) => {
    setAddCode(code);
    setAddOpen(true);
  };

  const stats = [
    { value: entries.length, label: t('passport.countries') },
    { value: continents, label: t('passport.continents') },
    { value: `${Math.round((entries.length / WORLD_COUNTRIES) * 100)}%`, label: t('passport.world') },
    { value: finishedTrips, label: t('passport.trips') },
  ];

  return (
    <AccountLayout
      title={t('passport.title')}
      description={t('passport.description')}
      actions={(
        <Button variant="holo" onClick={() => openAdd()}>
          <Plus />
          {t('passport.add')}
        </Button>
      )}
    >
      {pendingTrips > 0 && (
        <p className="m-0 mb-[14px] flex items-center gap-[8px] text-[13px] text-muted-foreground">
          <Loader2 className="size-[14px] animate-spin" />
          {t('passport.inferring', { count: pendingTrips })}
        </p>
      )}

      <div className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] items-center gap-[24px] max-desktop:grid-cols-1">
        {/* Globe with visited countries lit up */}
        <div className="relative mx-auto aspect-square w-[min(440px,100%)]">
          {countries.length > 0 && (
            <Globe
              ref={globeRef}
              countries={countries}
              pins={[]}
              highlightCodes={visitedCodes}
              hoveredCode={hovered?.code}
              onHover={setHovered}
              onSelect={(c) => { if (c.info) openAdd(c.info.code); }}
              onPin={() => {}}
              className="h-full w-full"
              ariaLabel={t('passport.visited')}
              pinTitle={() => ''}
            />
          )}
          <AnimatePresence>
            {hovered && (
              <motion.span
                key={hovered.code}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none absolute left-1/2 top-[2%] -translate-x-1/2 whitespace-nowrap rounded-full border border-solid border-border bg-glass px-[14px] py-[6px] text-[14px] font-semibold text-foreground shadow-card backdrop-blur-md"
              >
                {`${hovered.flag} ${hovered.name}`}
              </motion.span>
            )}
          </AnimatePresence>
          <p className="m-0 text-center text-[12px] text-muted-foreground">{t('passport.hint')}</p>
        </div>

        {/* The passport book */}
        <div className="rounded-[26px] bg-holo p-[6px] shadow-glow">
          <div className="grid grid-cols-2 overflow-hidden rounded-[22px] bg-[#fbf8f1] text-[#2a2540] max-mobile-lg:grid-cols-1 dark:bg-[#2b2f3d] dark:text-[#ece9f5]">
            {/* Identity page */}
            <div className="relative flex flex-col gap-[14px] border-r border-dashed border-[#d8cfe8] border-y-0 border-l-0 p-[20px] text-left max-mobile-lg:border-r-0 max-mobile-lg:border-b dark:border-[#454b5e]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-holo">Passport</span>
                <span className="text-[11px] font-semibold tracking-[0.14em] opacity-70">BON VOYAGE</span>
              </div>
              <div className="flex gap-[12px]">
                <img src={photo} alt="" className="h-[96px] w-[78px] shrink-0 rounded-[10px] object-cover ring-2 ring-[#d8cfe8] dark:ring-[#454b5e]" />
                <div className="min-w-0 text-[12px] leading-[1.5]">
                  <p className="m-0 text-[10px] uppercase tracking-[0.12em] opacity-60">{t('passport.holder')}</p>
                  <p className="m-0 truncate font-display text-[17px] font-bold">{name}</p>
                  <p className="m-0 mt-[6px] text-[10px] uppercase tracking-[0.12em] opacity-60">Nationality</p>
                  <p className="m-0 font-semibold">{t('passport.nationality')}</p>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-[6px] text-center">
                {stats.map(({ value, label }) => (
                  <div key={label} className="rounded-[12px] bg-white/70 px-[4px] py-[8px] dark:bg-white/5">
                    <p className="m-0 font-display text-[20px] font-bold text-brand">{value}</p>
                    <p className="m-0 text-[10px] leading-tight opacity-70">{label}</p>
                  </div>
                ))}
              </div>
              <p className="m-0 mt-auto overflow-hidden whitespace-nowrap font-mono text-[11px] tracking-[0.12em] opacity-60">
                {`P<BNV${mrzName}<<<<<<<<<<<<<<<<<<<<<<<<`}
                <br />
                {`${String(entries.length).padStart(3, '0')}<WORLD<${format(new Date(), 'yyMMdd')}<<<<<<<<<<<<<<`}
              </p>
            </div>

            {/* Stamp pages */}
            <div className="relative flex min-h-[340px] flex-col p-[18px]">
              <p className="m-0 mb-[10px] text-left text-[11px] font-bold uppercase tracking-[0.2em] opacity-60">
                {t('passport.stamps')}
              </p>
              <div className="relative flex-1 [perspective:1200px]">
                <AnimatePresence mode="wait" custom={direction}>
                  <motion.div
                    key={currentPage}
                    custom={direction}
                    initial={{ rotateY: direction > 0 ? -70 : 70, opacity: 0 }}
                    animate={{ rotateY: 0, opacity: 1 }}
                    exit={{ rotateY: direction > 0 ? 70 : -70, opacity: 0 }}
                    transition={{ duration: 0.35 }}
                    style={{ transformOrigin: direction > 0 ? 'left center' : 'right center' }}
                    className="grid h-full grid-cols-3 content-start gap-[12px] max-tablet:grid-cols-2"
                  >
                    {pageEntries.map((entry) => (
                      <Stamp key={entry.code} entry={entry} locale={locale} />
                    ))}
                    {entries.length === 0 && (
                      <p className="col-span-3 m-auto max-w-[240px] py-[40px] text-center text-[14px] leading-[1.7] opacity-70">
                        {t('passport.empty')}
                      </p>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
              {pages > 1 && (
                <div className="mt-[10px] flex items-center justify-between text-[12px] font-semibold opacity-80">
                  <button type="button" aria-label={t('passport.prevPage')} disabled={currentPage === 0} onClick={() => turn(-1)} className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-full border-0 bg-black/5 text-current cursor-pointer disabled:opacity-30 dark:bg-white/10">
                    <ChevronLeft className="size-[16px]" />
                  </button>
                  {t('passport.page', { page: currentPage + 1, total: pages })}
                  <button type="button" aria-label={t('passport.nextPage')} disabled={currentPage >= pages - 1} onClick={() => turn(1)} className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-full border-0 bg-black/5 text-current cursor-pointer disabled:opacity-30 dark:bg-white/10">
                    <ChevronRight className="size-[16px]" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Visited list */}
      {entries.length > 0 && (
        <section className="mt-[32px]">
          <h2 className="m-0 mb-[12px] font-display text-[20px] font-bold text-foreground">{t('passport.visited')}</h2>
          <div className="flex flex-wrap gap-[8px]">
            {entries.map((entry) => {
              const info = countryByCode(entry.code, locale);
              return (
                <div key={entry.code} className="flex items-center gap-[8px] rounded-full border border-solid border-border bg-card py-[5px] pl-[12px] pr-[6px] text-[14px] shadow-card">
                  <span>{info?.flag}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const shape = countries.find((c) => c.info?.code === entry.code);
                      if (shape) globeRef.current?.focus(shape.feature);
                    }}
                    className="border-0 bg-transparent p-0 font-semibold text-foreground cursor-pointer hover:text-brand"
                  >
                    {info?.name ?? entry.code}
                  </button>
                  <span className="text-[12px] text-muted-foreground">
                    {entry.trips.length > 0 ? entry.trips.map((trip) => trip.title).join('、') : t('passport.manual')}
                  </span>
                  {entry.manual.map((stamp) => (
                    <button
                      key={`${stamp.code}-${stamp.date}`}
                      type="button"
                      aria-label={t('passport.remove')}
                      title={`${t('passport.remove')} (${stamp.date})`}
                      onClick={() => removeStamp(stamp)}
                      className="inline-flex h-[24px] w-[24px] items-center justify-center rounded-full border-0 bg-transparent text-muted-foreground cursor-pointer hover:bg-pink hover:text-white"
                    >
                      <X className="size-[13px]" />
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <AddStampDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        initialCode={addCode}
        onSave={addStamp}
      />
    </AccountLayout>
  );
}
