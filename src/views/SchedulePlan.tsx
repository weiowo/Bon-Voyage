import {
  GoogleMap, useLoadScript,
} from '@react-google-maps/api';
import React, {
  useEffect, useState, useRef, useCallback,
} from 'react';
import { ArrowLeft, Check, Plus } from 'lucide-react';
import Swal from 'sweetalert2';
import {
  doc, getDoc, updateDoc, onSnapshot,
} from 'firebase/firestore';
import { useImmer } from 'use-immer';
import type { Draft } from 'immer';
import { useLocation, Link } from '@/lib/router';
import tw from '@/lib/tw';
import db from '../utils/firebase-init';
import Map from './Map';
import GreyHeaderComponent from '../components/Headers/GreyHeader';
import TripChat from '../components/ChatRoom/TripChat';
import ResultsArea, {
  SearchedPlace, RecommendPlaces, RecommendPlace, RecommendPlaceLeftArea,
  RecommendPlaceTitle, SearchedPlaceTitle, RecommendPlcePhoto,
} from '../components/Schedule/SearchBox';
import ItineraryEditor from '../components/Schedule/ItineraryEditor';
import AiRecommend from '../components/Schedule/AiRecommend';
import { useAiAccess } from '../lib/ai-client';
import { useI18n } from '../lib/i18n';
import PLACE_PHOTO from '../constants/place.photo';
import type {
  RouteInfo, Schedule, SchedulePlace, TripDay,
} from '../types';

const ScheduleWrapper = tw.div`
  flex w-full h-[100vh] gap-[0px] pt-[60px]
`;

const LeftContainer = tw.div<{ active?: boolean; show?: boolean }>`
  flex-col items-center w-[45vw] overflow-y-auto h-[calc(100vh_-_60px)] bg-background
  border-r border-solid border-border border-y-0 border-l-0 z-[10]
  [&::-webkit-scrollbar-track]:[-webkit-box-shadow:transparent]
  [&::-webkit-scrollbar-track]:rounded-[10px] [&::-webkit-scrollbar]:w-[3px]
  [&::-webkit-scrollbar]:hidden [&::-webkit-scrollbar-thumb]:rounded-[10px]
  [&::-webkit-scrollbar-thumb]:[-webkit-box-shadow:transparent]
  [&::-webkit-scrollbar-thumb]:hidden max-tablet:w-full
  ${(p) => (p.active ? 'hidden' : 'flex')}
  ${(p) => (p.show ? 'max-tablet:flex' : 'max-tablet:hidden')}
`;

const RightContainer = tw.div`
  w-[55vw] max-tablet:block max-tablet:w-[0vw] max-tablet:h-[0vh]
`;

const AddAndSearchBox = tw.div<{ active?: boolean }>`
  w-[45vw] h-[calc(100vh_-_60px)] relative
  shadow-card outline outline-border z-[10]
  max-tablet:w-full
  ${(p) => (p.active ? 'block' : 'hidden')}
`;

const AddToPlaceButton = tw.button`
  h-[32px] px-[16px] bg-holo rounded-full [border:none] font-semibold text-white
  cursor-pointer shrink-0 transition-all hover:shadow-glow
`;

const ChooseShowMapOrSchedule = tw.div`
  hidden max-tablet:flex max-tablet:items-center max-tablet:justify-center
  max-tablet:gap-[10px] max-tablet:text-[15px] max-tablet:font-semibold
  max-tablet:text-white max-tablet:w-full max-tablet:h-[50px] max-tablet:[border:none]
  max-tablet:bg-primary max-tablet:pb-[10px] max-tablet:pt-[10px]
  max-tablet:cursor-pointer max-tablet:fixed max-tablet:bottom-[0] max-tablet:z-[50]
`;

const SeperateLine = tw.div`
  h-[90%] w-[1.2px] bg-card
`;

const SchdeuleMapButton = tw.button`
  bg-transparent font-semibold w-full text-white [border:none] cursor-pointer
`;

let keySeed = 0;
/** Local-only key so drag and drop can track a stop. */
const newPlaceKey = () => {
  keySeed += 1;
  return `p${Date.now().toString(36)}${keySeed}`;
};

/** Gives days and stops local keys for React and drag and drop; never saved. */
function withDayKeys(schedule: Schedule): Schedule {
  return {
    ...schedule,
    trip_days: schedule.trip_days.map((day, index) => ({
      ...day,
      key: index,
      places: day.places.map((place) => ({ ...place, localKey: newPlaceKey() })),
    })),
  };
}

/** The schedule as stored in Firestore, without the local keys. */
function withoutLocalKeys(schedule: Schedule): Schedule {
  return {
    ...schedule,
    trip_days: schedule.trip_days.map(({ key: _dayKey, ...day }) => ({
      ...day,
      places: day.places.map(({ localKey: placeKey, ...place }) => place),
    })),
  };
}

function SchedulePlan() {
  const { isLoaded } = useLoadScript({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_API_KEY,
    libraries: ['places'],
  });
  const mapRef = useRef<google.maps.Map | undefined>(undefined);

  const mapStyle: React.CSSProperties = {
    height: '0vh',
    width: '0vw',
    position: 'absolute',
  };

  const onMapLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
  }, []);

  const [scheduleData, updateScheduleData] = useImmer<Schedule | undefined>(undefined);
  /** Applies `recipe` only once the schedule has loaded. */
  const updateSchedule = (recipe: (draft: Draft<Schedule>) => void) => {
    updateScheduleData((draft) => {
      if (draft) recipe(draft);
    });
  };
  const [recommendList, setRecommendList] = useState<google.maps.places.PlaceResult[]>([]);
  const [active, setActive] = useState(false);
  const [selected, setSelected] = useState<Partial<google.maps.places.AutocompletePrediction>>({});
  const [clickedDayIndex, setClickedDayIndex] = useState(0);
  const [schdeuleDisplay, setScheduleDisplay] = useState(true);
  const [mapDisplay, setMapDisplay] = useState(false);
  const [distance, setDistance] = useImmer<RouteInfo>({});
  const [duration, setDuration] = useImmer<RouteInfo>({});
  const [choosedDayIndex, setChoosedDayIndex] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const { search } = useLocation();
  const existScheduleId = new URLSearchParams(search).get('id');
  const aiAllowed = useAiAccess();
  const { t } = useI18n();

  useEffect(() => {
    if (!existScheduleId) return;
    const scheduleId = existScheduleId;
    async function getCertainSchedule() {
      const docRef = doc(db, 'schedules', scheduleId);
      const docSnap = await getDoc(docRef);
      const snapData = docSnap.data() as Schedule | undefined;
      if (docSnap.exists() && snapData) updateScheduleData(withDayKeys(snapData));
    }
    getCertainSchedule();
  }, [updateScheduleData, existScheduleId]);

  function addDayInSchedule() {
    updateSchedule((draft) => {
      const nextKey = Math.max(-1, ...draft.trip_days.map((day) => day.key ?? -1)) + 1;
      draft.trip_days.push({ places: [], key: nextKey });
      const originalEndDateToMilliSecond = Date.parse(draft.end_date);
      const MilliSecondsToDate = new Date(originalEndDateToMilliSecond + 86400000)
        .toISOString();
      const addedDateEndDate = MilliSecondsToDate.split('T')[0];
      draft.end_date = addedDateEndDate;
    });
    setIsEditing(true);
  }

  function addPlaceInDay(dayIndex: number) {
    updateSchedule((draft) => {
      draft.trip_days[dayIndex]?.places.push({
        place_title: '', place_address: '', stay_time: 60, localKey: newPlaceKey(),
      });
    });
    setIsEditing(true);
  }

  function addRecommendedPlace(place: SchedulePlace) {
    updateSchedule((draft) => {
      draft.trip_days[choosedDayIndex]?.places.push({ ...place, localKey: newPlaceKey() });
    });
    setIsEditing(true);
  }

  function deleteCertainDay(targetDeleteDayIndex: number) {
    updateSchedule((draft) => {
      draft.trip_days = draft.trip_days.filter(
        (item, index) => index !== targetDeleteDayIndex,
      );
    });
    setChoosedDayIndex((current) => Math.max(0, Math.min(
      current > targetDeleteDayIndex ? current - 1 : current,
      (scheduleData?.trip_days.length ?? 1) - 2,
    )));
    setIsEditing(true);
  }

  function deleteCertainPlace(targetDeleteDayIndex: number, targetDeletePlaceIndex: number) {
    updateSchedule(((draft) => {
      draft.trip_days[targetDeleteDayIndex]
        .places = draft.trip_days[targetDeleteDayIndex].places.filter(
          (item, index) => index !== targetDeletePlaceIndex,
        );
    }));
    setIsEditing(true);
  }

  function updatePlace(dayIndex: number, placeIndex: number, patch: Partial<SchedulePlace>) {
    updateSchedule((draft) => {
      Object.assign(draft.trip_days[dayIndex].places[placeIndex], patch);
    });
    setIsEditing(true);
  }

  function replaceDays(days: TripDay[], nextSelectedDay?: number) {
    updateSchedule((draft) => { draft.trip_days = days; });
    if (nextSelectedDay !== undefined && nextSelectedDay >= 0) setChoosedDayIndex(nextSelectedDay);
    setIsEditing(true);
  }

  function updatePlaceTitleBySearch(placeTitle: string, selectedDayIndex: number) {
    updateSchedule((draft) => {
      draft.trip_days[selectedDayIndex]
        .places[draft.trip_days[clickedDayIndex].places.length - 1].place_title = placeTitle;
    });
    setIsEditing(true);
  }

  function updatePlaceAddressBySearch(placeAddress: string, selectedDayIndex: number) {
    updateSchedule((draft) => {
      draft.trip_days[selectedDayIndex]
        .places[draft.trip_days[choosedDayIndex].places.length - 1].place_address = placeAddress;
    });
    setIsEditing(true);
  }

  async function setCompletedScheduleToDb() {
    if (existScheduleId && scheduleData) {
      const scheduleRef = doc(db, 'schedules', existScheduleId);
      await updateDoc(scheduleRef, { ...withoutLocalKeys(scheduleData) });
      setIsEditing(false);
      Swal.fire({
        toast: true, position: 'top', timer: 1600, showConfirmButton: false, icon: 'success', title: t('planner.saved'),
      });
    }
  }

  useEffect(() => {
    if (existScheduleId) {
      const theScheduleBeingEdited = doc(db, 'schedules', existScheduleId);
      return onSnapshot(theScheduleBeingEdited, (querySnapshot) => {
        const snapData = querySnapshot.data() as Schedule | undefined;
        updateScheduleData(snapData && withDayKeys(snapData));
      });
    }
    return undefined;
  }, [existScheduleId, updateScheduleData]);

  if (!isLoaded) return <div>...</div>;

  return (
    <>
      <GreyHeaderComponent />
      <ScheduleWrapper>
        <AddAndSearchBox active={active}>
          <ResultsArea>
            <SearchedPlace>
              <SearchedPlaceTitle>
                {selected.structured_formatting ? selected.structured_formatting.main_text : ''}
              </SearchedPlaceTitle>
              <AddToPlaceButton
                onClick={() => {
                  if (!selected.structured_formatting) return;
                  updatePlaceTitleBySearch(
                    selected.structured_formatting.main_text,
                    clickedDayIndex,
                  );
                  updatePlaceAddressBySearch(
                    selected.structured_formatting.secondary_text,
                    clickedDayIndex,
                  ); setActive(false); setScheduleDisplay(true);
                }}
              >
                加入行程
              </AddToPlaceButton>
            </SearchedPlace>
            <RecommendPlaces>
              周邊推薦景點：
              {recommendList?.map((place, index) => (
                <RecommendPlace
                  key={place?.name}
                >
                  <RecommendPlaceLeftArea>
                    <RecommendPlaceTitle>
                      {place?.name}
                    </RecommendPlaceTitle>
                    <AddToPlaceButton onClick={() => { updatePlaceTitleBySearch(place?.name ?? '', clickedDayIndex); updatePlaceAddressBySearch(place?.vicinity ?? '', clickedDayIndex); setActive(false); setScheduleDisplay(true); }} type="button">加入行程</AddToPlaceButton>
                  </RecommendPlaceLeftArea>
                  <RecommendPlcePhoto alt="place" src={place?.photos?.[0]?.getUrl?.() ?? PLACE_PHOTO[index % 5]} />
                </RecommendPlace>
              ))}
            </RecommendPlaces>
          </ResultsArea>
        </AddAndSearchBox>
        <LeftContainer active={active} show={schdeuleDisplay}>
          <div className="sticky top-[0] z-[5] w-full border-b border-solid border-border border-x-0 border-t-0 bg-glass px-[20px] py-[14px] backdrop-blur-xl">
            <div className="flex items-center gap-[12px]">
              <Link
                to="/my-schedules"
                aria-label={t('planner.back')}
                className="inline-flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full border border-solid border-border bg-card text-foreground hover:border-primary"
              >
                <ArrowLeft className="size-[17px]" />
              </Link>
              <div className="min-w-0 flex-1 text-left">
                <h1 className="m-0 truncate font-display text-[20px] font-bold text-foreground">{scheduleData?.title}</h1>
                {scheduleData && (
                  <p className="m-0 text-[13px] text-muted-foreground">
                    {`${scheduleData.embark_date.replaceAll('-', '/')} – ${new Date(Date.parse(scheduleData.embark_date)
                      + (scheduleData.trip_days.length - 1) * 86400000).toISOString().slice(5, 10).replace('-', '/')}`}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setCompletedScheduleToDb()}
                className={`inline-flex h-[38px] shrink-0 items-center gap-[6px] rounded-full px-[16px] text-[14px] font-semibold cursor-pointer transition-all ${isEditing
                  ? 'border-0 bg-holo text-white shadow-glow'
                  : 'border border-solid border-border bg-card text-foreground'}`}
              >
                <Check className="size-[15px]" />
                {t('planner.save')}
              </button>
            </div>
          </div>
          {scheduleData && (
            <div className="w-full">
              <ItineraryEditor
                days={scheduleData.trip_days}
                embarkDate={scheduleData.embark_date}
                selectedDay={choosedDayIndex}
                distance={distance}
                duration={duration}
                onSelectDay={setChoosedDayIndex}
                onAddDay={() => addDayInSchedule()}
                onDeleteDay={(index) => deleteCertainDay(index)}
                onChangeDays={(days, next) => replaceDays(days, next)}
                onUpdatePlace={(day, place, patch) => updatePlace(day, place, patch)}
                onDeletePlace={(dayIndex, placeIndex) => deleteCertainPlace(dayIndex, placeIndex)}
              />
            </div>
          )}
          {aiAllowed && scheduleData && (
            <AiRecommend
              map={() => mapRef.current}
              scheduleData={scheduleData}
              dayIndex={choosedDayIndex}
              onAdd={(place) => addRecommendedPlace(place)}
            />
          )}
          <div className="sticky bottom-[0] mt-auto w-full bg-gradient-to-t from-[var(--background)] via-[var(--background)] to-transparent px-[16px] pb-[16px] pt-[24px] max-tablet:pb-[66px]">
            <button
              type="button"
              onClick={() => {
                setActive(true);
                setScheduleDisplay(false);
                addPlaceInDay(choosedDayIndex);
                setClickedDayIndex(choosedDayIndex);
              }}
              className="inline-flex h-[48px] w-full items-center justify-center gap-[8px] rounded-[16px] border-0 bg-holo text-[15px] font-semibold text-white cursor-pointer shadow-glow transition-all hover:brightness-105"
            >
              <Plus className="size-[18px]" />
              {t('planner.addPlace')}
            </button>
          </div>
        </LeftContainer>
        <ChooseShowMapOrSchedule>
          <SchdeuleMapButton type="button" onClick={() => { setScheduleDisplay(true); setActive(false); setMapDisplay(false); }}>{t('planner.showSchedule')}</SchdeuleMapButton>
          <SeperateLine />
          <SchdeuleMapButton type="button" onClick={() => { setScheduleDisplay(false); setMapDisplay(true); }}>{t('planner.showMap')}</SchdeuleMapButton>
        </ChooseShowMapOrSchedule>
        <RightContainer>
          <Map
            setRecommendList={setRecommendList}
            setSelected={setSelected}
            active={active}
            scheduleData={scheduleData}
            setDistance={setDistance}
            setDuration={setDuration}
            mapDisplay={mapDisplay}
            dayIndex={choosedDayIndex}
            onClickClose={() => {
              setScheduleDisplay(true);
              setActive(false);
            }}
          />
        </RightContainer>
        {existScheduleId && <TripChat scheduleId={existScheduleId} />}
      </ScheduleWrapper>
      <GoogleMap
        id="map"
        zoom={10}
        onLoad={onMapLoad}
        mapContainerStyle={mapStyle}
      />
    </>
  );
}

export default SchedulePlan;
