import React, { useEffect, useMemo, useState } from 'react';
import usePlacesAutocomplete from 'use-places-autocomplete';
import { addDays, format } from 'date-fns';
import {
  Check, Heart, Loader2, MapPin, Plus, Search, Sparkles, X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { isFoodPlace, rankPlaces } from '@/lib/place-ranking';
import PlaceRating from '@/components/Places/PlaceRating';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogTitle,
} from '@/components/ui/dialog';
import { loadDocs, useUserProfile } from '../../lib/account-data';
import type { Attraction, SchedulePlace, TripDay } from '../../types';

interface Candidate {
  id: string;
  title: string;
  address: string;
  placeId?: string;
  photo?: string;
  rating?: number;
  reviews?: number;
}

interface AddPlaceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  days: TripDay[];
  embarkDate: string;
  dayIndex: number;
  onAdd: (dayIndex: number, place: SchedulePlace) => void;
}

const toPlace = (c: Candidate): SchedulePlace => ({
  place_title: c.title,
  place_address: c.address,
  stay_time: 60,
  // Firestore rejects undefined, so only set place_id when known.
  ...(c.placeId ? { place_id: c.placeId } : {}),
});

/** The last stop of this day, or failing that of any earlier day: where to look nearby. */
function anchorFor(days: TripDay[], dayIndex: number) {
  for (let i = dayIndex; i >= 0; i -= 1) {
    const stop = [...(days[i]?.places ?? [])].reverse().find((p) => p.place_id || p.place_address);
    if (stop) return stop;
  }
  return days.flatMap((d) => d.places).find((p) => p.place_id || p.place_address);
}

/** Tourist attractions around a stop, via one geocode + one nearby search. */
async function nearbyAttractions(anchor: SchedulePlace): Promise<Candidate[]> {
  const { results } = await new google.maps.Geocoder().geocode(
    anchor.place_id ? { placeId: anchor.place_id } : { address: anchor.place_address },
  );
  const location = results[0]?.geometry.location;
  if (!location) return [];
  const service = new google.maps.places.PlacesService(document.createElement('div'));
  return new Promise((resolve) => {
    service.nearbySearch({ location, radius: 3000, type: 'tourist_attraction' }, (places, status) => {
      if (status !== google.maps.places.PlacesServiceStatus.OK || !places) {
        resolve([]);
        return;
      }
      // Fetch-time ranking; stops already in the trip are hidden when rendering.
      const sights = places.filter((p) => p.name && !isFoodPlace(p));
      resolve(rankPlaces(sights, { excludeIds: [anchor.place_id] })
        .slice(0, 12)
        .map((p) => ({
          id: p.place_id!,
          placeId: p.place_id,
          title: p.name!,
          address: p.vicinity ?? '',
          photo: p.photos?.[0]?.getUrl({ maxWidth: 400 }),
          rating: p.rating,
          reviews: p.user_ratings_total,
        })));
    });
  });
}

function Row({
  candidate, added, onAdd, icon,
}: { candidate: Candidate; added: boolean; onAdd: () => void; icon?: React.ReactNode }) {
  const { t } = useI18n();
  // Saved favourites keep old Google photo URLs, which expire; fall back to the icon.
  const [photoFailed, setPhotoFailed] = useState(false);
  return (
    <li className="flex items-center gap-[12px] rounded-[14px] px-[10px] py-[8px] transition-colors hover:bg-muted">
      {candidate.photo && !photoFailed ? (
        <img
          src={candidate.photo}
          alt=""
          onError={() => setPhotoFailed(true)}
          className="size-[48px] shrink-0 rounded-[12px] object-cover"
        />
      ) : (
        <span className="flex size-[48px] shrink-0 items-center justify-center rounded-[12px] bg-holo-soft text-brand">
          {icon ?? <MapPin className="size-[20px]" />}
        </span>
      )}
      <div className="min-w-0 flex-1 text-left">
        <p className="m-0 truncate text-[15px] font-semibold text-foreground">{candidate.title}</p>
        <p className="m-0 flex items-center gap-[6px] truncate text-[12px] text-muted-foreground">
          <PlaceRating rating={candidate.rating} reviews={candidate.reviews} className="shrink-0 text-[12px]" />
          <span className="truncate">{candidate.address}</span>
        </p>
      </div>
      <button
        type="button"
        onClick={onAdd}
        disabled={added}
        aria-label={added ? t('planner.added') : `${t('planner.add')} ${candidate.title}`}
        className={cn(
          'inline-flex h-[34px] shrink-0 items-center gap-[4px] rounded-full px-[12px] text-[13px] font-semibold transition-all',
          added
            ? 'border-0 bg-primary/12 text-brand'
            : 'border-0 bg-holo text-white cursor-pointer hover:shadow-glow',
        )}
      >
        {added ? <Check className="size-[14px]" /> : <Plus className="size-[14px]" />}
        {added ? t('planner.added') : t('planner.add')}
      </button>
    </li>
  );
}

/** Body of the dialog; mounted only while open so Places autocomplete starts fresh. */
function AddPlaceBody({
  days, embarkDate, dayIndex, onAdd, onDone,
}: Omit<AddPlaceDialogProps, 'open' | 'onOpenChange'> & { onDone: () => void }) {
  const { t } = useI18n();
  const profile = useUserProfile();
  const [day, setDay] = useState(dayIndex);
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [nearby, setNearby] = useState<Candidate[]>();
  const [favorites, setFavorites] = useState<Candidate[]>([]);
  const {
    ready, value, setValue, suggestions: { status, data, loading }, clearSuggestions,
  } = usePlacesAutocomplete({ debounce: 250 });

  const anchor = useMemo(() => anchorFor(days, day), [days, day]);
  const plannedIds = useMemo(
    () => new Set(days.flatMap((d) => d.places.map((p) => p.place_id)).filter(Boolean)),
    [days],
  );
  const nearbyToShow = nearby?.filter((c) => !plannedIds.has(c.placeId)).slice(0, 8);

  useEffect(() => {
    let cancelled = false;
    setNearby(undefined);
    if (!anchor) { setNearby([]); return undefined; }
    nearbyAttractions(anchor)
      .then((list) => { if (!cancelled) setNearby(list); })
      .catch(() => setNearby([]));
    return () => { cancelled = true; };
  }, [anchor]);

  const lovedIds = profile?.loved_attraction_ids;
  useEffect(() => {
    if (!lovedIds?.length) return;
    loadDocs<Attraction>('attractions', lovedIds.slice(-12).reverse()).then((list) => {
      setFavorites(list.map((a) => ({
        id: a.place_id,
        placeId: a.place_id,
        title: a.place_title,
        address: a.place_address,
        photo: a.place_url,
      })));
    });
  }, [lovedIds]);

  function add(candidate: Candidate) {
    onAdd(day, toPlace(candidate));
    setAdded((prev) => new Set(prev).add(`${day}:${candidate.id}`));
  }
  const isAdded = (c: Candidate) => added.has(`${day}:${c.id}`);
  const row = (c: Candidate, icon?: React.ReactNode) => (
    <Row key={c.id} candidate={c} added={isAdded(c)} onAdd={() => add(c)} icon={icon} />
  );

  const results: Candidate[] = status === 'OK'
    ? data.map((s) => ({
      id: s.place_id,
      placeId: s.place_id,
      title: s.structured_formatting.main_text,
      address: s.structured_formatting.secondary_text ?? s.description,
    }))
    : [];

  const section = (title: string, icon: React.ReactNode, children: React.ReactNode) => (
    <section className="mt-[14px]">
      <h3 className="m-0 mb-[4px] flex items-center gap-[6px] px-[10px] text-[12px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
        {icon}
        {title}
      </h3>
      {children}
    </section>
  );

  return (
    <>
      <div className="border-0 border-b border-solid border-border px-[22px] pb-[14px] pt-[22px]">
        <DialogTitle>{t('planner.addPlace')}</DialogTitle>
        <DialogDescription>{t('planner.addPlaceBody')}</DialogDescription>
        {/* Which day */}
        <div className="-mx-[22px] mt-[14px] flex gap-[6px] overflow-x-auto px-[22px] pb-[2px] [scrollbar-width:none]">
          {days.map((d, i) => (
            <button
              key={d.key ?? i}
              type="button"
              onClick={() => setDay(i)}
              aria-pressed={day === i}
              className={cn(
                'flex h-[44px] min-w-[64px] shrink-0 flex-col items-center justify-center rounded-[12px] border border-solid px-[10px] cursor-pointer transition-all',
                day === i
                  ? 'border-transparent bg-holo text-white shadow-glow'
                  : 'border-border bg-background text-foreground hover:border-primary',
              )}
            >
              <span className="text-[12px] font-bold leading-tight">{`Day ${i + 1}`}</span>
              <span className={cn('text-[11px] leading-tight', day === i ? 'text-white/85' : 'text-muted-foreground')}>
                {format(addDays(new Date(`${embarkDate}T00:00:00`), i), 'M/d')}
              </span>
            </button>
          ))}
        </div>
        {/* Search */}
        <div className="mt-[14px] flex h-[48px] items-center gap-[10px] rounded-[14px] border border-solid border-input bg-background px-[14px] transition-shadow focus-within:border-primary focus-within:shadow-glow">
          <Search className="size-[18px] shrink-0 text-muted-foreground" />
          <input
            // Focus the search as soon as the dialog opens.
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            value={value}
            disabled={!ready}
            onChange={(e) => setValue(e.target.value)}
            placeholder={t('planner.searchPlaceholder')}
            aria-label={t('planner.searchPlaceholder')}
            className="h-full min-w-0 flex-1 border-0 bg-transparent text-[16px] text-foreground outline-none"
          />
          {loading && <Loader2 className="size-[16px] animate-spin text-muted-foreground" />}
          {value && (
            <button
              type="button"
              aria-label={t('planner.clearSearch')}
              onClick={() => { setValue('', false); clearSuggestions(); }}
              className="inline-flex size-[28px] items-center justify-center rounded-full border-0 bg-transparent text-muted-foreground cursor-pointer hover:bg-muted"
            >
              <X className="size-[15px]" />
            </button>
          )}
        </div>
      </div>

      <div className="min-h-[260px] flex-1 overflow-y-auto px-[12px] pb-[12px]">
        {value ? (
          <ul className="m-0 mt-[10px] list-none p-0">
            {results.map((c) => row(c))}
            {status && status !== 'OK' && (
              <p className="m-0 py-[40px] text-center text-[14px] text-muted-foreground">{t('planner.noResults')}</p>
            )}
          </ul>
        ) : (
          <>
            {section(
              anchor ? t('planner.nearby', { place: anchor.place_title }) : t('planner.nearbyEmpty'),
              <Sparkles className="size-[13px]" />,
              nearbyToShow === undefined ? (
                <div className="flex justify-center py-[30px]"><Loader2 className="size-[22px] animate-spin text-brand" /></div>
              ) : (
                <ul className="m-0 list-none p-0">
                  {nearbyToShow.map((c) => row(c))}
                  {nearbyToShow.length === 0 && (
                    <p className="m-0 px-[10px] py-[12px] text-[13px] text-muted-foreground">{t('planner.nearbyHint')}</p>
                  )}
                </ul>
              ),
            )}
            {favorites.length > 0 && section(
              t('nav.myFavorites'),
              <Heart className="size-[13px]" />,
              <ul className="m-0 list-none p-0">
                {favorites.map((c) => row(c, <Heart className="size-[18px]" />))}
              </ul>,
            )}
          </>
        )}
      </div>

      <div className="flex items-center justify-between gap-[12px] border-0 border-t border-solid border-border px-[22px] py-[14px]">
        <span className="text-[13px] font-semibold text-muted-foreground">
          {added.size > 0 ? t('planner.addedCount', { count: added.size }) : ' '}
        </span>
        <Button variant="holo" onClick={onDone}>
          <Check />
          {t('planner.done')}
        </Button>
      </div>
    </>
  );
}

/** Search Google Places, nearby attractions or favourites, and add stops to a chosen day. */
export default function AddPlaceDialog({
  open, onOpenChange, days, embarkDate, dayIndex, onAdd,
}: AddPlaceDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(680px,88vh)] w-[560px] flex-col overflow-hidden p-0">
        {open && (
          <AddPlaceBody
            days={days}
            embarkDate={embarkDate}
            dayIndex={dayIndex}
            onAdd={onAdd}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
