import React, { useContext, useState } from 'react';
import { useNavigate, Link, useLocation } from '@/lib/router';
import {
  collection, doc,
  setDoc, arrayUnion, updateDoc,
} from 'firebase/firestore';
import { toast } from '@/components/ui/sonner';
import { useLoadScript } from '@react-google-maps/api';
import { differenceInCalendarDays, format } from 'date-fns';
import {
  ArrowLeft, CalendarDays, MapPin, NotebookPen, Sparkles,
} from 'lucide-react';
import tw from '@/lib/tw';
import { useI18n, type Locale } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { useSignIn } from '@/components/Auth/SignInProvider';
import db from '../utils/firebase-init';
import UserContext from '../components/UserContextComponent';
import SiteHeader from '../components/Headers/SiteHeader';
import TripDatePicker, { type TripDates } from '../components/Schedule/TripDatePicker';
import Loading from '../components/Loading';
import { findPlace, postAi, useAiAccess } from '../lib/ai-client';
import {
  MAX_AI_TRIP_DAYS, TRIP_PACES, TRIP_PREFERENCES, type Itinerary,
} from '../lib/ai-schemas';
import type { SchedulePlace, TripDay } from '../types';

const FieldLabel = tw.label`
  block mb-[8px] text-[13px] font-semibold text-muted-foreground
`;

const TextInput = tw.input`
  w-full h-[46px] rounded-[12px] border border-solid border-input bg-background px-[14px]
  text-[16px] text-foreground outline-none transition-shadow
  focus:border-primary focus:shadow-glow
`;

const Panel = tw.section`
  rounded-[24px] bg-card p-[24px] text-left shadow-card outline outline-border
  max-tablet:p-[18px]
`;

const PanelTitle = tw.h2`
  m-0 mb-[16px] flex items-center gap-[8px] font-display text-[17px] font-bold text-foreground
  [&_svg]:size-[18px] [&_svg]:text-brand
`;

const ModeTabs = tw.div`
  grid grid-cols-2 gap-[4px] rounded-[14px] bg-muted p-[4px]
`;

const ModeTab = tw.button<{ active?: boolean }>`
  h-[38px] rounded-[10px] border-0 text-[14px] font-semibold cursor-pointer transition-all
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

const GeneratingOverlay = tw.div`
  fixed inset-[0] z-[3000] bg-glass backdrop-blur-md flex flex-col
  items-center justify-center gap-[12px] text-foreground font-semibold text-center px-[24px]
`;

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
  const { openSignIn } = useSignIn();
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const optionLabel = (value: string) => PREFERENCE_LABELS[value]?.[locale] ?? value;
  const aiAllowed = useAiAccess();
  const { isLoaded: mapsLoaded } = useLoadScript({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_API_KEY,
    libraries: ['places'],
  });

  // The home-page map links here with ?destination=<country>.
  const presetDestination = new URLSearchParams(useLocation().search).get('destination') ?? '';
  const [newScheduleTitle, setNewScheduleTitle] = useState(
    presetDestination ? t('newTrip.nameDefault', { destination: presetDestination }) : '',
  );
  const [dates, setDates] = useState<TripDates>({});
  const [aiMode, setAiMode] = useState(Boolean(presetDestination));
  const [destination, setDestination] = useState(presetDestination);
  const [preferences, setPreferences] = useState<string[]>([]);
  const [pace, setPace] = useState<(typeof TRIP_PACES)[number]>('適中');
  const [aiNotes, setAiNotes] = useState('');
  const [generating, setGenerating] = useState('');

  const startDate = dates.start;
  // Only a departure picked counts as a day trip.
  const finishDate = dates.end ?? dates.start;
  const tripLength = startDate && finishDate
    ? differenceInCalendarDays(finishDate, startDate) + 1
    : 0;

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
    navigate({ pathname: '/schedule', search: `?id=${createNewScheduleData.id}&edit=1` });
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
      openSignIn();
      return false;
    }
    if (newScheduleTitle.trim() === '') {
      toast.warning(t('newTrip.needName'));
      return false;
    }
    if (!tripLength) {
      toast.warning(t('newTrip.needDates'));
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
      toast.warning(t('newTrip.needDestination'));
      return;
    }
    if (tripLength > MAX_AI_TRIP_DAYS) {
      toast.warning(t('newTrip.tooLong', { max: MAX_AI_TRIP_DAYS }));
      return;
    }
    if (!mapsLoaded) {
      toast.info(t('newTrip.mapsLoading'));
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
        toast.success(t('newTrip.ready'), { description: itinerary.tips, duration: 12000 });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('newTrip.failed'));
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

  const submit = showAi ? (
    <Button variant="holo" size="lg" className="w-full" disabled={Boolean(generating)} onClick={() => generateScheduleWithAi()}>
      <Sparkles />
      {t('newTrip.generate')}
    </Button>
  ) : (
    <Button variant="holo" size="lg" className="w-full" onClick={() => setNewScheduleToDb()}>
      <CalendarDays />
      {t('newTrip.create')}
    </Button>
  );

  return (
    <>
      <SiteHeader />
      {generating && (
        <GeneratingOverlay>
          <Loading className="m-0 mt-0" />
          {generating}
        </GeneratingOverlay>
      )}
      <main className="min-h-[100vh] bg-holo-wash pb-[48px] pt-[84px] max-tablet:pt-[76px]">
        <div className="mx-auto w-[min(1120px,calc(100%-32px))] text-left">
          <Link
            to="/my-schedules"
            className="inline-flex items-center gap-[6px] text-[14px] font-semibold text-muted-foreground [text-decoration:none] hover:text-foreground"
          >
            <ArrowLeft className="size-[16px]" />
            {t('nav.mySchedules')}
          </Link>
          <p className="m-0 mt-[14px] w-fit text-[12px] font-semibold uppercase tracking-[0.2em] text-holo">{t('newTrip.eyebrow')}</p>
          <h1 className="m-0 mt-[4px] font-display text-[34px] font-bold tracking-[-0.02em] text-foreground max-tablet:text-[26px]">
            {t('newTrip.title')}
          </h1>

          {/* Desktop: form on the left, dates on the right. Phones: one column. */}
          <div className="mt-[22px] grid grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] items-start gap-[20px] max-laptop:grid-cols-1">
            <div className="flex flex-col gap-[20px]">
              <Panel>
                <PanelTitle>
                  <NotebookPen />
                  {t('newTrip.basics')}
                </PanelTitle>
                {aiAllowed && (
                  <ModeTabs className="mb-[18px]">
                    <ModeTab type="button" active={!aiMode} onClick={() => setAiMode(false)}>{t('newTrip.manual')}</ModeTab>
                    <ModeTab type="button" active={aiMode} onClick={() => setAiMode(true)}>
                      <Sparkles className="size-[15px]" />
                      {t('newTrip.ai')}
                    </ModeTab>
                  </ModeTabs>
                )}
                <FieldLabel htmlFor="trip-title">{t('newTrip.name')}</FieldLabel>
                <TextInput
                  id="trip-title"
                  type="text"
                  placeholder={t('newTrip.namePlaceholder')}
                  value={newScheduleTitle}
                  onChange={(e) => setNewScheduleTitle(e.target.value)}
                />

                {showAi && (
                  <div className="mt-[18px] flex flex-col gap-[18px]">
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
                  </div>
                )}
              </Panel>
              <div className="max-laptop:hidden">{submit}</div>
            </div>

            <Panel>
              <PanelTitle>
                <CalendarDays />
                {t('newTrip.dates')}
              </PanelTitle>
              <TripDatePicker value={dates} onChange={setDates} />
            </Panel>

            {/* On phones the button follows the calendar and stays in reach. */}
            <div className="sticky bottom-[16px] z-[5] hidden max-laptop:block">{submit}</div>
          </div>
        </div>
      </main>
    </>
  );
}

export default ChooseDate;
