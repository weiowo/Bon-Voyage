import React, { useContext, useState } from 'react';
import { useNavigate, Link, useLocation } from '@/lib/router';
import {
  collection, doc,
  setDoc, arrayUnion, updateDoc,
} from 'firebase/firestore';
import Swal from 'sweetalert2';
import { useLoadScript } from '@react-google-maps/api';
import type { DateRange } from 'react-day-picker';
import { differenceInCalendarDays, format } from 'date-fns';
import { zhTW } from 'date-fns/locale/zh-TW';
import { enUS } from 'date-fns/locale/en-US';
import { ja } from 'date-fns/locale/ja';
import { enUS as dayPickerEn } from 'react-day-picker/locale/en-US';
import { ja as dayPickerJa } from 'react-day-picker/locale/ja';
import { zhTW as dayPickerZh } from 'react-day-picker/locale/zh-TW';
import {
  CalendarDays, MapPin, Sparkles, X,
} from 'lucide-react';
import tw from '@/lib/tw';
import { cn } from '@/lib/utils';
import { useI18n, type Locale } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import useMediaQuery from '@/lib/useMediaQuery';
import db from '../utils/firebase-init';
import UserContext from '../components/UserContextComponent';
import Loading from '../components/Loading';
import { findPlace, postAi, useAiAccess } from '../lib/ai-client';
import {
  MAX_AI_TRIP_DAYS, TRIP_PACES, TRIP_PREFERENCES, type Itinerary,
} from '../lib/ai-schemas';
import type { SchedulePlace, TripDay } from '../types';

const PageBackground = tw.div`
  min-h-[100vh] w-full flex justify-center items-center bg-holo-wash px-[16px] py-[40px]
`;

const Card = tw.div`
  relative w-[560px] max-w-full rounded-[24px] border-holo shadow-card px-[36px] py-[36px]
  flex flex-col gap-[22px] text-left max-tablet:px-[20px] max-tablet:py-[28px]
`;

const Eyebrow = tw.div`
  text-[12px] font-semibold tracking-[0.18em] uppercase text-holo w-fit
`;

const Title = tw.h1`
  m-0 font-display text-[26px] font-bold text-foreground
`;

const FieldLabel = tw.label`
  block mb-[8px] text-[13px] font-semibold text-muted-foreground
`;

const TextInput = tw.input`
  w-full h-[46px] rounded-[12px] border border-solid border-input bg-background px-[14px]
  text-[16px] text-foreground outline-none transition-shadow
  focus:border-primary focus:shadow-glow
`;

const ModeTabs = tw.div`
  grid grid-cols-2 gap-[4px] rounded-[14px] bg-muted p-[4px]
`;

const ModeTab = tw.button<{ active?: boolean }>`
  h-[36px] rounded-[10px] border-0 text-[14px] font-semibold cursor-pointer transition-all
  inline-flex items-center justify-center gap-[6px]
  ${(p) => (p.active ? 'bg-card text-foreground shadow-card' : 'bg-transparent text-muted-foreground')}
`;

const ChipRow = tw.div`
  flex flex-wrap gap-[8px]
`;

const Chip = tw.button<{ active?: boolean }>`
  h-[32px] px-[14px] rounded-full text-[13px] font-medium cursor-pointer transition-all
  border border-solid
  ${(p) => (p.active
    ? 'border-transparent bg-holo text-white shadow-glow'
    : 'border-border bg-background text-foreground hover:border-primary')}
`;

const CloseLink = tw.span`
  absolute right-[18px] top-[18px] inline-flex h-[34px] w-[34px] items-center justify-center
  rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors
`;

const GeneratingOverlay = tw.div`
  absolute inset-[0] z-[20] rounded-[24px] bg-glass backdrop-blur-md flex flex-col
  items-center justify-center gap-[12px] text-foreground font-semibold text-center px-[24px]
`;

const DATE_LOCALES = { 'zh-TW': zhTW, en: enUS, ja } as const;
const DAY_PICKER_LOCALES = { 'zh-TW': dayPickerZh, en: dayPickerEn, ja: dayPickerJa } as const;

// The AI API takes the Chinese values; these are only display labels.
const PREFERENCE_LABELS: Record<string, Partial<Record<Locale, string>>> = {
  美食: { en: 'Food', ja: 'グルメ' },
  文化歷史: { en: 'History', ja: '歴史・文化' },
  自然風景: { en: 'Nature', ja: '自然' },
  購物: { en: 'Shopping', ja: 'ショッピング' },
  藝術: { en: 'Art', ja: 'アート' },
  夜生活: { en: 'Nightlife', ja: 'ナイトライフ' },
  親子: { en: 'Family', ja: '家族向け' },
  宗教: { en: 'Sacred sites', ja: '寺社・聖地' },
  輕鬆: { en: 'Relaxed', ja: 'ゆったり' },
  適中: { en: 'Balanced', ja: 'ふつう' },
  緊湊: { en: 'Packed', ja: '盛りだくさん' },
};

/** yyyy-MM-dd in local time (toISOString would shift the day in UTC+ time zones). */
const toDateKey = (date: Date) => format(date, 'yyyy-MM-dd');

function ChooseDate() {
  const user = useContext(UserContext);
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const optionLabel = (value: string) => PREFERENCE_LABELS[value]?.[locale] ?? value;
  const aiAllowed = useAiAccess();
  const isSmallScreen = useMediaQuery('(max-width: 800px)');
  const { isLoaded: mapsLoaded } = useLoadScript({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_API_KEY,
    libraries: ['places'],
  });

  // The home-page map links here with ?destination=<country>.
  const presetDestination = new URLSearchParams(useLocation().search).get('destination') ?? '';
  const [newScheduleTitle, setNewScheduleTitle] = useState(
    presetDestination ? t('newTrip.nameDefault', { destination: presetDestination }) : '',
  );
  const [range, setRange] = useState<DateRange | undefined>(
    () => ({ from: new Date(), to: new Date() }),
  );
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [aiMode, setAiMode] = useState(Boolean(presetDestination));
  const [destination, setDestination] = useState(presetDestination);
  const [preferences, setPreferences] = useState<string[]>([]);
  const [pace, setPace] = useState<(typeof TRIP_PACES)[number]>('適中');
  const [aiNotes, setAiNotes] = useState('');
  const [generating, setGenerating] = useState('');

  const startDate = range?.from;
  const finishDate = range?.to ?? range?.from;
  const tripLength = startDate && finishDate
    ? differenceInCalendarDays(finishDate, startDate) + 1
    : 0;

  const dateLabel = startDate && finishDate
    ? [startDate, finishDate]
      .map((date) => format(date, 'M/d (EEE)', { locale: DATE_LOCALES[locale] }))
      .join(' – ')
    : t('newTrip.pickDates');

  async function saveSchedule(tripDays: TripDay[]) {
    if (!user.uid || !startDate || !finishDate) return;
    const createNewScheduleData = doc(collection(db, 'schedules'));
    await setDoc(createNewScheduleData, {
      schedule_creator_user_id: user.uid,
      title: newScheduleTitle,
      schedule_id: createNewScheduleData.id,
      embark_date: toDateKey(startDate),
      end_date: toDateKey(finishDate),
      trip_days: tripDays,
      members: [user.uid],
      deleted: false,
    });
    navigate({ pathname: '/schedule', search: `?id=${createNewScheduleData.id}` });
    const createNewChatRoomData = doc(collection(db, 'chat_rooms'));
    await setDoc(createNewChatRoomData, {
      chat_room_id: createNewChatRoomData.id,
      schedule_id: createNewScheduleData.id,
      messages: [],
      creator_user_id: user.uid,
    });
    await updateDoc(doc(db, 'users', user.uid), {
      owned_schedule_ids: arrayUnion(createNewScheduleData.id),
    });
  }

  function validateBasics(): boolean {
    if (!user.uid) {
      Swal.fire({ title: t('common.loginFirst'), text: t('newTrip.loginBody'), icon: 'info' });
      navigate({ pathname: '/profile' });
      return false;
    }
    if (newScheduleTitle.trim() === '') {
      Swal.fire({ text: t('newTrip.needName'), icon: 'warning' });
      return false;
    }
    if (!tripLength) {
      Swal.fire({ text: t('newTrip.needDates'), icon: 'warning' });
      return false;
    }
    return true;
  }

  async function setNewScheduleToDb() {
    if (!validateBasics()) return;
    await saveSchedule(Array.from({ length: tripLength }, () => ({ places: [] })));
  }

  /** Turns an AI plan into schedule days, swapping each stop for its Google Places match. */
  async function resolveItinerary(itinerary: Itinerary): Promise<TripDay[]> {
    const service = new google.maps.places.PlacesService(document.createElement('div'));
    return Promise.all(itinerary.days.map(async (day) => ({
      places: await Promise.all(day.places.map(async (place): Promise<SchedulePlace> => {
        const match = await findPlace(service, place.search_query);
        return {
          place_title: match?.name ?? place.name,
          place_address: match?.formatted_address ?? place.search_query,
          stay_time: place.stay_time,
          // Firestore rejects undefined fields, so only set place_id when found.
          ...(match?.place_id ? { place_id: match.place_id } : {}),
        };
      })),
    })));
  }

  async function generateScheduleWithAi() {
    if (!validateBasics() || !startDate) return;
    if (destination.trim() === '') {
      Swal.fire({ text: t('newTrip.needDestination'), icon: 'warning' });
      return;
    }
    if (tripLength > MAX_AI_TRIP_DAYS) {
      Swal.fire({ text: t('newTrip.tooLong', { max: MAX_AI_TRIP_DAYS }), icon: 'warning' });
      return;
    }
    if (!mapsLoaded) {
      Swal.fire({ text: t('newTrip.mapsLoading'), icon: 'info' });
      return;
    }
    try {
      setGenerating(t('newTrip.generating'));
      const itinerary = await postAi<Itinerary>('/api/ai/itinerary', {
        destination: destination.trim(),
        startDate: toDateKey(startDate),
        days: tripLength,
        preferences,
        pace,
        notes: aiNotes.trim() || undefined,
      });
      setGenerating(t('newTrip.resolving'));
      const tripDays = await resolveItinerary(itinerary);
      await saveSchedule(tripDays);
      if (itinerary.tips) {
        Swal.fire({ title: t('newTrip.ready'), text: itinerary.tips, icon: 'success' });
      }
    } catch (error) {
      Swal.fire({ text: error instanceof Error ? error.message : t('newTrip.failed'), icon: 'error' });
    } finally {
      setGenerating('');
    }
  }

  function togglePreference(preference: string) {
    setPreferences((prev) => (prev.includes(preference)
      ? prev.filter((item) => item !== preference)
      : [...prev, preference]));
  }

  const showAi = aiAllowed && aiMode;

  return (
    <PageBackground>
      <Card>
        {generating && (
          <GeneratingOverlay>
            <Loading className="m-0 mt-0" />
            {generating}
          </GeneratingOverlay>
        )}
        <Link to="/my-schedules" aria-label={t('common.close')}>
          <CloseLink><X className="size-[18px]" /></CloseLink>
        </Link>

        <div>
          <Eyebrow>{t('newTrip.eyebrow')}</Eyebrow>
          <Title>{t('newTrip.title')}</Title>
        </div>

        {aiAllowed && (
          <ModeTabs>
            <ModeTab type="button" active={!aiMode} onClick={() => setAiMode(false)}>{t('newTrip.manual')}</ModeTab>
            <ModeTab type="button" active={aiMode} onClick={() => setAiMode(true)}>
              <Sparkles className="size-[15px]" />
              {t('newTrip.ai')}
            </ModeTab>
          </ModeTabs>
        )}

        <div>
          <FieldLabel htmlFor="trip-title">{t('newTrip.name')}</FieldLabel>
          <TextInput
            id="trip-title"
            type="text"
            placeholder={t('newTrip.namePlaceholder')}
            value={newScheduleTitle}
            onChange={(e) => setNewScheduleTitle(e.target.value)}
          />
        </div>

        <div>
          <FieldLabel>{t('newTrip.dates')}</FieldLabel>
          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className={cn(
                  `w-full h-[46px] rounded-[12px] border border-solid border-input bg-background
                  px-[14px] flex items-center gap-[10px] text-[15px] text-foreground cursor-pointer
                  transition-shadow hover:border-primary`,
                  calendarOpen && 'border-primary shadow-glow',
                )}
              >
                <CalendarDays className="size-[18px] text-brand" />
                <span className="flex-1 text-left">{dateLabel}</span>
                {tripLength > 0 && (
                  <span className="rounded-full bg-holo px-[10px] py-[2px] text-[12px] font-semibold text-white">
                    {t('common.days', { count: tripLength })}
                  </span>
                )}
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-auto">
              <Calendar
                mode="range"
                locale={DAY_PICKER_LOCALES[locale]}
                numberOfMonths={isSmallScreen ? 1 : 2}
                selected={range}
                onSelect={setRange}
                defaultMonth={startDate}
                disabled={{ before: new Date() }}
                autoFocus
              />
              <div className="flex justify-end pt-[8px]">
                <Button size="sm" onClick={() => setCalendarOpen(false)}>{t('newTrip.done')}</Button>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {showAi && (
          <>
            <div>
              <FieldLabel htmlFor="trip-destination">{t('newTrip.destination')}</FieldLabel>
              <div className="relative">
                <MapPin className="absolute left-[14px] top-[14px] size-[18px] text-accent" />
                <TextInput
                  id="trip-destination"
                  className="pl-[40px]"
                  placeholder={t('newTrip.destinationPlaceholder')}
                  value={destination}
                  maxLength={60}
                  onChange={(e) => setDestination(e.target.value)}
                />
              </div>
            </div>
            <div>
              <FieldLabel>{t('newTrip.preferences')}</FieldLabel>
              <ChipRow>
                {TRIP_PREFERENCES.map((preference) => (
                  <Chip
                    key={preference}
                    type="button"
                    active={preferences.includes(preference)}
                    onClick={() => togglePreference(preference)}
                  >
                    {optionLabel(preference)}
                  </Chip>
                ))}
              </ChipRow>
            </div>
            <div>
              <FieldLabel>{t('newTrip.pace')}</FieldLabel>
              <ChipRow>
                {TRIP_PACES.map((option) => (
                  <Chip key={option} type="button" active={pace === option} onClick={() => setPace(option)}>
                    {optionLabel(option)}
                  </Chip>
                ))}
              </ChipRow>
            </div>
            <div>
              <FieldLabel htmlFor="trip-notes">{t('newTrip.notes')}</FieldLabel>
              <TextInput
                id="trip-notes"
                placeholder={t('newTrip.notesPlaceholder')}
                value={aiNotes}
                maxLength={300}
                onChange={(e) => setAiNotes(e.target.value)}
              />
            </div>
          </>
        )}

        {showAi ? (
          <Button variant="holo" size="lg" disabled={Boolean(generating)} onClick={() => generateScheduleWithAi()}>
            <Sparkles />
            {t('newTrip.generate')}
          </Button>
        ) : (
          <Button size="lg" onClick={() => setNewScheduleToDb()}>{t('newTrip.create')}</Button>
        )}
      </Card>
    </PageBackground>
  );
}

export default ChooseDate;
