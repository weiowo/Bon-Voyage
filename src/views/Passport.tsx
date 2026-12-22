import React, {
  useContext, useEffect, useMemo, useRef, useState,
} from 'react';
import { useLoadScript, type LoadScriptProps } from '@react-google-maps/api';
import { format } from 'date-fns';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check, Loader2, Plus, Search, X,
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
import { usePassport } from '@/lib/passport';
import AccountLayout from '../components/Account/AccountLayout';
import PassportBook from '../components/Passport/PassportBook';
import UserContext from '../components/UserContextComponent';
import Globe, { type GlobeCountry, type GlobeHandle } from '../components/Hero/Globe';
import useCountryShapes from '../components/Hero/useCountryShapes';
import type { PassportStamp } from '../types';

const libraries: LoadScriptProps['libraries'] = ['places'];
const WORLD_COUNTRIES = 195;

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
  const listRef = useRef<HTMLDivElement>(null);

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
  const selected = options.find((c) => c.code === code);
  const k = query.trim().toLowerCase();
  const shown = k
    ? options.filter((c) => `${c.name} ${c.nameEn} ${c.nativeName} ${c.code}`.toLowerCase().includes(k))
    : options;

  // Bring the chosen country (e.g. picked on the globe) into view in the list.
  useEffect(() => {
    if (!open || !code) return undefined;
    const timer = setTimeout(() => {
      listRef.current?.querySelector('[data-selected="true"]')?.scrollIntoView({ block: 'center' });
    }, 50);
    return () => clearTimeout(timer);
  }, [open, code, query]);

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
        {selected && (
          <p className="m-0 mt-[14px] flex items-center gap-[8px] rounded-[12px] bg-primary/12 px-[12px] py-[9px] text-[15px]">
            <span className="text-[20px]">{selected.flag}</span>
            <span className="text-muted-foreground">{t('passport.selected')}</span>
            <span className="font-semibold text-foreground">{selected.name}</span>
          </p>
        )}
        <div className="mt-[12px] flex h-[42px] items-center gap-[8px] rounded-[12px] border border-solid border-input bg-background px-[12px] focus-within:border-primary">
          <Search className="size-[16px] text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('passport.search')}
            aria-label={t('passport.search')}
            className="h-full min-w-0 flex-1 border-0 bg-transparent text-[15px] text-foreground outline-none"
          />
        </div>
        <div ref={listRef} className="mt-[10px] grid max-h-[240px] grid-cols-2 gap-[6px] overflow-y-auto pr-[4px]">
          {shown.map((c) => (
            <button
              key={c.code}
              type="button"
              data-selected={code === c.code}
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
  const [addOpen, setAddOpen] = useState(false);
  const [addCode, setAddCode] = useState<string>();

  const countries = useMemo<GlobeCountry[]>(
    () => shapes.map((f) => ({ feature: f, info: countryFromNumericId(f.id, locale) })),
    [shapes, locale],
  );
  const visitedCodes = useMemo(() => entries.map((e) => e.code), [entries]);
  const continents = new Set(visitedCodes.map(continentOf).filter(Boolean)).size;
  const name = profile?.name || user.displayName || t('account.traveler');
  const photo = profile?.photo_url || user.photoURL || undefined;

  const focusCountry = (code: string) => {
    const shape = countries.find((c) => c.info?.code === code);
    if (shape) globeRef.current?.focus(shape.feature);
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
        <PassportBook
          entries={entries}
          name={name}
          photo={photo}
          email={profile?.email}
          stats={stats}
          onAdd={() => openAdd()}
          onStampClick={focusCountry}
        />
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
                    onClick={() => focusCountry(entry.code)}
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
