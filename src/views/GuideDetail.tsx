import React, { useContext, useEffect, useState } from 'react';
import { addDays, format } from 'date-fns';
import { doc, getDoc } from 'firebase/firestore';
import {
  ArrowLeft, ArrowRight, BedDouble, CalendarDays, Clock, ExternalLink, Gauge, Lightbulb, Loader2,
  MapPin, Ship, Sparkles, Sun, TrainFront, Users, Wallet,
} from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { Link, useLocation, useNavigate } from '@/lib/router';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { Button, buttonVariants } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import Avatar from '@/components/ui/avatar';
import {
  Dialog, DialogContent, DialogDescription, DialogTitle,
} from '@/components/ui/dialog';
import {
  findGuide, type Guide, type GuidePlace, type GuideStay,
} from '@/data/guides';
import wikiImage, { guidePlaceImage } from '@/data/wiki';
import { useSignIn } from '@/components/Auth/SignInProvider';
import SiteHeader from '../components/Headers/SiteHeader';
import Footer from '../components/Footer';
import UserContext from '../components/UserContextComponent';
import { createSchedule, loadDocs } from '../lib/account-data';
import db from '../utils/firebase-init';
import type { Schedule, UserProfile } from '../types';

type ApplyMode = 'plan' | 'record';

function ApplyDialog({ guide, open, onOpenChange }: {
  guide: Guide; open: boolean; onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  const user = useContext(UserContext);
  const navigate = useNavigate();
  const [mode, setMode] = useState<ApplyMode>('plan');
  const [title, setTitle] = useState(guide.title);
  const [start, setStart] = useState<Date | undefined>(() => addDays(new Date(), 30));
  const [saving, setSaving] = useState(false);
  const today = new Date();
  // A recorded trip must already be over.
  const lastStart = addDays(today, -(guide.days - 1));

  function switchMode(next: ApplyMode) {
    setMode(next);
    setStart(next === 'plan' ? addDays(today, 30) : undefined);
  }

  async function create() {
    if (!start || !user.uid || !title.trim()) return;
    setSaving(true);
    const id = await createSchedule({
      uid: user.uid,
      title: title.trim(),
      embarkDate: format(start, 'yyyy-MM-dd'),
      endDate: format(addDays(start, guide.days - 1), 'yyyy-MM-dd'),
      tripDays: guide.itinerary.map((day) => ({
        places: day.places.map((place) => ({
          place_title: place.name,
          place_address: place.query,
          stay_time: place.stay,
        })),
      })),
      guideId: mode === 'record' ? guide.id : undefined,
    });
    toast.success(t(mode === 'record' ? 'guides.recorded' : 'guides.created'));
    navigate({ pathname: '/schedule', search: `?id=${id}` });
  }

  const tab = (value: ApplyMode, label: string) => (
    <button
      type="button"
      onClick={() => switchMode(value)}
      aria-pressed={mode === value}
      className={cn(
        'h-[36px] rounded-[10px] border-0 text-[14px] font-semibold cursor-pointer transition-all',
        mode === value ? 'bg-card text-foreground shadow-card' : 'bg-transparent text-muted-foreground',
      )}
    >
      {label}
    </button>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[420px]">
        <DialogTitle>{t(mode === 'record' ? 'guides.recordTitle' : 'guides.applyTitle', { title: guide.title })}</DialogTitle>
        <DialogDescription>
          {t(mode === 'record' ? 'guides.recordBody' : 'guides.applyBody', { days: guide.days })}
        </DialogDescription>
        <div className="mt-[14px] grid grid-cols-2 gap-[4px] rounded-[14px] bg-muted p-[4px]">
          {tab('plan', t('guides.modePlan'))}
          {tab('record', t('guides.modeRecord'))}
        </div>
        <label htmlFor="apply-title" className="mt-[14px] block text-[13px] font-semibold text-muted-foreground">
          {t('newTrip.name')}
        </label>
        <input
          id="apply-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="mt-[6px] h-[42px] w-full rounded-[12px] border border-solid border-input bg-background px-[12px] text-[15px] text-foreground outline-none focus:border-primary"
        />
        <p className="m-0 mt-[14px] text-[13px] font-semibold text-muted-foreground">{t('guides.startDate')}</p>
        <div className="mt-[8px] flex justify-center rounded-[16px] bg-background p-[8px]">
          <Calendar
            key={mode}
            mode="single"
            selected={start}
            onSelect={setStart}
            disabled={mode === 'plan' ? { before: today } : { after: lastStart }}
            defaultMonth={start ?? (mode === 'plan' ? today : lastStart)}
          />
        </div>
        {start && (
          <p className="m-0 mt-[10px] text-center text-[14px] font-semibold text-foreground">
            {`${format(start, 'yyyy/MM/dd')} – ${format(addDays(start, guide.days - 1), 'MM/dd')}`}
          </p>
        )}
        <Button variant="holo" size="lg" className="mt-[16px] w-full" disabled={!start || !title.trim() || saving} onClick={() => create()}>
          {saving ? <Loader2 className="animate-spin" /> : <CalendarDays />}
          {t(mode === 'record' ? 'guides.recordCreate' : 'guides.create')}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

/**
 * The people who travelled the guide's source trip. Everyone counts towards
 * the number; only those who opted in show their photo and name.
 */
function TripCompanions({ tripId }: { tripId: string }) {
  const { t } = useI18n();
  const user = useContext(UserContext);
  const [members, setMembers] = useState<UserProfile[]>();
  const [memberIds, setMemberIds] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    getDoc(doc(db, 'schedules', tripId)).then(async (snap) => {
      const ids = (snap.data() as Schedule | undefined)?.members ?? [];
      const profiles = await loadDocs<UserProfile>('users', ids);
      if (!cancelled) { setMemberIds(ids); setMembers(profiles); }
    }).catch(() => { /* the trip is private to its members */ });
    return () => { cancelled = true; };
  }, [tripId]);

  if (!members?.length) return null;
  const shown = members.filter((m) => m.show_on_guides);
  const isMember = Boolean(user.uid && memberIds.includes(user.uid));

  return (
    <div className="mt-[18px] rounded-[18px] bg-muted p-[14px]">
      <p className="m-0 flex items-center gap-[6px] text-[13px] font-semibold text-foreground">
        <Users className="size-[15px] text-brand" />
        {t('guides.companions', { count: memberIds.length })}
      </p>
      <div className="mt-[10px] flex items-center">
        {shown.map((m) => (
          <span key={m.user_id} title={m.name} className="-ml-[8px] first:ml-0 inline-flex">
            <Avatar src={m.photo_url} name={m.name || m.email} className="h-[34px] w-[34px] ring-2 ring-card" />
          </span>
        ))}
        {memberIds.length > shown.length && (
          <span className="-ml-[8px] first:ml-0 inline-flex h-[34px] min-w-[34px] items-center justify-center rounded-full bg-card px-[8px] text-[12px] font-bold text-muted-foreground ring-2 ring-card">
            {`+${memberIds.length - shown.length}`}
          </span>
        )}
      </div>
      {isMember && (
        <Link
          to={`/schedule?id=${tripId}`}
          className="mt-[12px] inline-flex items-center gap-[4px] text-[13px] font-semibold text-brand [text-decoration:none] hover:underline"
        >
          {t('guides.openMyTrip')}
          <ArrowRight className="size-[14px]" />
        </Link>
      )}
    </div>
  );
}

const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Commons file name of a thumbnail URL, ignoring the size prefix. */
const fileName = (url = '') => url.split('?')[0].split('/').pop()?.replace(/^\d+px-/, '');

/** Gallery photos with the stop and day they belong to, so each one has a caption. */
function galleryHighlights(guide: Guide) {
  const stops = guide.itinerary.flatMap(
    (day, dayIndex) => day.places.map((place) => ({ place, dayIndex })),
  );
  return guide.gallery.map((title) => {
    const key = fold(title.replace(/ \(.*\)$/, ''));
    const file = fileName(wikiImage(title));
    const match = stops.find(({ place }) => guidePlaceImage(place.query)?.title === title)
      // Same photo under another article name (e.g. Sultan Ahmed / Blue Mosque).
      ?? stops.find(({ place }) => fileName(guidePlaceImage(place.query)?.image) === file)
      ?? stops.find(({ place }) => (
        fold(place.query).includes(key) || fold(place.name).includes(key)
      ));
    return {
      title, image: wikiImage(title), place: match?.place, dayIndex: match?.dayIndex,
    };
  });
}

function scrollToDay(dayIndex: number) {
  document.getElementById(`guide-day-${dayIndex + 1}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function StopPhoto({ place }: { place: GuidePlace }) {
  const photo = guidePlaceImage(place.query);
  if (!photo) {
    return (
      <span className="flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-[12px] bg-holo-soft max-mobile:h-[72px] max-mobile:w-[72px]">
        <MapPin className="size-[22px] text-brand" />
      </span>
    );
  }
  return (
    <img
      src={photo.image}
      alt={place.name}
      loading="lazy"
      className="h-[88px] w-[88px] shrink-0 rounded-[12px] bg-muted object-cover max-mobile:h-[72px] max-mobile:w-[72px]"
    />
  );
}

const mapsLink = (query: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

const STAY_ICONS = { hotel: BedDouble, train: TrainFront, ship: Ship };

/** Where the night is spent: hotel, night train or ferry. */
function StayCard({ stay }: { stay: GuideStay }) {
  const { t } = useI18n();
  const Icon = STAY_ICONS[stay.kind];
  return (
    <div className="flex gap-[14px] rounded-[16px] border border-dashed border-primary/40 bg-primary/5 p-[12px] pr-[14px]">
      <span className="flex size-[44px] shrink-0 items-center justify-center rounded-[12px] bg-holo text-white shadow-glow">
        <Icon className="size-[20px]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="m-0 text-[11px] font-bold uppercase tracking-[0.12em] text-brand">
          {t(stay.kind === 'hotel' ? 'guides.stayHotel' : 'guides.stayOnboard')}
        </p>
        <p className="m-0 mt-[2px] text-[15px] font-bold text-foreground">{stay.name}</p>
        {stay.note && <p className="m-0 mt-[4px] text-[14px] leading-[1.6] text-muted-foreground max-mobile:text-[13px]">{stay.note}</p>}
        {stay.kind === 'hotel' && (
          <a
            href={stay.mapsUrl ?? mapsLink(stay.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-[6px] inline-flex items-center gap-[4px] text-[12px] font-semibold text-brand [text-decoration:none] hover:underline"
          >
            <ExternalLink className="size-[12px]" />
            {t('guides.openMaps')}
          </a>
        )}
      </div>
    </div>
  );
}

/** One curated guide: overview, gallery, day-by-day plan and tips. */
export default function GuideDetail() {
  const { t } = useI18n();
  const user = useContext(UserContext);
  const { openSignIn } = useSignIn();
  const { search } = useLocation();
  const guide = findGuide(new URLSearchParams(search).get('id'));
  const [applyOpen, setApplyOpen] = useState(false);

  if (!guide) {
    return (
      <>
        <SiteHeader />
        <main className="flex min-h-[100vh] flex-col items-center justify-center gap-[16px] bg-holo-wash">
          <p className="m-0 text-[18px] font-semibold text-foreground">{t('guides.notFound')}</p>
          <Link to="/guides" className={cn(buttonVariants({ variant: 'holo' }), '[text-decoration:none]')}>{t('guides.back')}</Link>
        </main>
      </>
    );
  }

  function apply() {
    if (!user.uid) {
      openSignIn();
      return;
    }
    setApplyOpen(true);
  }

  const stats = [
    { icon: CalendarDays, label: t('guides.days', { count: guide.days }), title: '' },
    { icon: Sun, label: guide.bestSeason, title: t('guides.bestSeason') },
    { icon: Wallet, label: guide.budget, title: t('guides.budget') },
    { icon: Gauge, label: guide.pace, title: t('guides.pace') },
  ];

  return (
    <>
      <SiteHeader />
      <main className="min-h-[100vh] bg-background pb-[40px]">
        {/* Cover */}
        <header className="relative flex h-[min(70vh,620px)] min-h-[420px] items-end overflow-hidden">
          <img src={wikiImage(guide.cover)} alt={guide.title} className="absolute inset-[0] h-full w-full object-cover" />
          <div className="absolute inset-[0] bg-gradient-to-t from-[var(--background)] via-black/30 to-black/45" />
          <div className="relative mx-auto w-[min(1180px,calc(100%-32px))] pb-[40px] text-left">
            <Link to="/guides" className="mb-[18px] inline-flex items-center gap-[6px] rounded-full bg-black/35 px-[14px] py-[6px] text-[13px] font-semibold text-white [text-decoration:none] backdrop-blur-md hover:bg-black/55">
              <ArrowLeft className="size-[15px]" />
              {t('guides.back')}
            </Link>
            <p className="m-0 text-[14px] font-semibold tracking-[0.12em] text-foreground">{`${guide.flag}  ${guide.country}`}</p>
            <h1 className="m-0 mt-[8px] font-display text-[clamp(36px,5.6vw,68px)] font-bold leading-[1.05] tracking-[-0.03em] text-foreground [text-shadow:0_2px_30px_var(--background)]">
              {guide.title}
            </h1>
            <p className="m-0 mt-[10px] text-[18px] font-medium text-foreground">{guide.subtitle}</p>
            {guide.author && (
              <div className="mt-[14px] flex items-center gap-[10px] text-foreground">
                <Avatar name={guide.author} decorative className="h-[36px] w-[36px] ring-2 ring-white/70" />
                <div className="text-left leading-tight">
                  <p className="m-0 text-[14px] font-bold">{guide.author}</p>
                  {guide.travelledOn && (
                    <p className="m-0 mt-[2px] inline-flex items-center gap-[4px] text-[12px] font-semibold text-muted-foreground">
                      <CalendarDays className="size-[13px]" />
                      {t('guides.travelledOn', { date: guide.travelledOn })}
                    </p>
                  )}
                </div>
              </div>
            )}
            <div className="mt-[16px] flex flex-wrap gap-[8px]">
              {guide.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-glass px-[12px] py-[5px] text-[13px] font-semibold text-foreground backdrop-blur-md">{`#${tag}`}</span>
              ))}
            </div>
          </div>
        </header>

        <div className="mx-auto grid w-[min(1180px,calc(100%-32px))] grid-cols-[minmax(0,1fr)_320px] gap-[40px] pt-[24px] max-laptop:grid-cols-1">
          <div className="min-w-0 text-left">
            {/* Quick facts */}
            <div className="grid grid-cols-4 gap-[10px] max-tablet:grid-cols-2">
              {stats.map(({ icon: Icon, label, title }) => (
                <div key={label} className="rounded-[18px] bg-card p-[14px] shadow-card outline outline-border">
                  <Icon className="size-[18px] text-brand" />
                  {title && <p className="m-0 mt-[6px] text-[12px] text-muted-foreground">{title}</p>}
                  <p className="m-0 mt-[2px] text-[14px] font-bold text-foreground">{label}</p>
                </div>
              ))}
            </div>

            <p className="m-0 mt-[28px] text-[17px] leading-[1.9] text-foreground">{guide.intro}</p>

            {/* Route */}
            <h2 className="m-0 mt-[36px] font-display text-[24px] font-bold text-foreground">{t('guides.route')}</h2>
            <div className="mt-[14px] flex flex-wrap items-center gap-[8px]">
              {guide.route.map((city, i) => (
                <React.Fragment key={`${city}-${i + 1}`}>
                  {i > 0 && <ArrowRight className="size-[16px] text-muted-foreground" />}
                  <span className="rounded-full border border-solid border-border bg-card px-[14px] py-[6px] text-[14px] font-semibold text-foreground">
                    {city}
                  </span>
                </React.Fragment>
              ))}
            </div>

            {/* Highlights: each photo says what it is and jumps to its day */}
            <div className="mt-[28px] grid grid-cols-4 gap-[10px] max-tablet:grid-cols-2">
              {galleryHighlights(guide).map(({
                title, image, place, dayIndex,
              }) => (
                <button
                  key={title}
                  type="button"
                  disabled={dayIndex === undefined}
                  onClick={() => dayIndex !== undefined && scrollToDay(dayIndex)}
                  className="group relative aspect-[4/5] overflow-hidden rounded-[18px] border-0 p-0 text-left shadow-card cursor-pointer disabled:cursor-default"
                >
                  <img src={image} alt={place?.name ?? title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]" />
                  <span className="absolute inset-[0] bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                  <span className="absolute inset-x-[12px] bottom-[12px] text-white">
                    {dayIndex !== undefined && (
                      <span className="mb-[4px] inline-block rounded-full bg-white/20 px-[8px] py-[2px] text-[11px] font-bold tracking-[0.08em] backdrop-blur-md">
                        {`DAY ${dayIndex + 1}`}
                      </span>
                    )}
                    <span className="block text-[15px] font-bold leading-[1.3]">{place?.name ?? title}</span>
                  </span>
                </button>
              ))}
            </div>

            {/* Day by day */}
            <h2 className="m-0 mt-[44px] font-display text-[24px] font-bold text-foreground">{t('guides.itinerary')}</h2>
            <ol className="m-0 mt-[18px] list-none p-0">
              {guide.itinerary.map((day, i) => (
                <li key={`${guide.id}-day-${i + 1}`} id={`guide-day-${i + 1}`} className="relative scroll-mt-[84px] pb-[28px] pl-[64px] last:pb-0 max-mobile:pl-[56px]">
                  {/* Timeline rail */}
                  <span className="absolute bottom-[0] left-[23px] top-[48px] w-[2px] bg-border" />
                  <span className="absolute left-[0] top-[0] inline-flex h-[48px] w-[48px] flex-col items-center justify-center rounded-[16px] bg-holo text-white shadow-glow">
                    <span className="text-[10px] font-semibold leading-none opacity-85">DAY</span>
                    <span className="font-display text-[18px] font-bold leading-none">{i + 1}</span>
                  </span>
                  <p className="m-0 pt-[2px] text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{day.city}</p>
                  <h3 className="m-0 mt-[2px] text-[19px] font-bold text-foreground">{day.title}</h3>
                  <div className="mt-[12px] flex flex-col gap-[8px]">
                    {day.places.map((place) => (
                      <div key={place.name} className="flex gap-[14px] rounded-[16px] bg-card p-[10px] pr-[14px] shadow-card outline outline-border">
                        <StopPhoto place={place} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-[10px]">
                            <p className="m-0 text-[15px] font-bold text-foreground">{place.name}</p>
                            <span className="inline-flex items-center gap-[4px] text-[12px] text-muted-foreground">
                              <Clock className="size-[12px]" />
                              {t('guides.minutes', { count: place.stay })}
                            </span>
                          </div>
                          <p className="m-0 mt-[4px] text-[14px] leading-[1.6] text-muted-foreground max-mobile:text-[13px]">{place.note}</p>
                          <a
                            href={mapsLink(place.query)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-[6px] inline-flex items-center gap-[4px] text-[12px] font-semibold text-brand [text-decoration:none] hover:underline"
                          >
                            <MapPin className="size-[12px]" />
                            {t('guides.openMaps')}
                          </a>
                        </div>
                      </div>
                    ))}
                    {day.stay && <StayCard stay={day.stay} />}
                  </div>
                </li>
              ))}
            </ol>

            {/* Tips */}
            <div className="mt-[40px] rounded-[24px] border-holo p-[22px]">
              <h2 className="m-0 flex items-center gap-[8px] font-display text-[20px] font-bold text-foreground">
                <Lightbulb className="size-[20px] text-brand" />
                {t('guides.tips')}
              </h2>
              <ul className="m-0 mt-[12px] flex flex-col gap-[8px] pl-[20px] text-[15px] leading-[1.7] text-foreground">
                {guide.tips.map((tip) => <li key={tip}>{tip}</li>)}
              </ul>
            </div>
          </div>

          {/* Sticky action card */}
          <aside className="sticky top-[84px] h-fit rounded-[24px] bg-card p-[22px] text-left shadow-card outline outline-border max-laptop:static">
            <p className="m-0 font-display text-[20px] font-bold text-foreground">{guide.title}</p>
            <p className="m-0 mt-[4px] text-[14px] text-muted-foreground">
              {`${t('guides.days', { count: guide.days })} · ${t('guides.stops', { count: guide.itinerary.reduce((n, d) => n + d.places.length, 0) })}`}
            </p>
            <Button variant="holo" size="lg" className="mt-[18px] w-full" onClick={() => apply()}>
              <CalendarDays />
              {t('guides.apply')}
            </Button>
            <Link
              to={`/choose-date?${new URLSearchParams({ destination: guide.country })}`}
              className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'mt-[10px] w-full [text-decoration:none]')}
            >
              <Sparkles />
              {t('guides.customize')}
            </Link>
            {guide.tripId && <TripCompanions tripId={guide.tripId} />}
          </aside>
        </div>
      </main>
      <Footer />
      <ApplyDialog guide={guide} open={applyOpen} onOpenChange={setApplyOpen} />
    </>
  );
}
