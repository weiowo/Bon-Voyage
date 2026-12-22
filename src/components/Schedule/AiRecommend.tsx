import React, { useEffect, useState } from 'react';
import { toast } from '@/components/ui/sonner';
import tw from '@/lib/tw';
import { postAi } from '../../lib/ai-client';
import { isFoodPlace, rankPlaces } from '../../lib/place-ranking';
import { useI18n } from '../../lib/i18n';
import type { Recommendation, RecommendCandidate } from '../../lib/ai-schemas';
import type { Schedule, SchedulePlace } from '../../types';
import PLACE_PHOTO from '../../constants/place.photo';

const Wrapper = tw.div`
  w-[40vw] flex flex-col items-center gap-[10px] mt-[10px] mb-[10px] max-tablet:w-[90%]
`;

const RecommendButton = tw.button`
  h-[34px] px-[16px] rounded-[17px] [border:2px_solid_var(--brand)] bg-card text-brand
  font-semibold text-[14px] cursor-pointer disabled:opacity-60 disabled:cursor-wait
`;

const PickCard = tw.div`
  w-full flex gap-[12px] items-center rounded-[12px] [border:1.5px_solid_var(--brand)] bg-muted
  p-[10px]
`;

const PickPhoto = tw.img`
  w-[64px] h-[64px] rounded-[10px] object-cover shrink-0
`;

const PickBody = tw.div`
  flex-1 flex flex-col gap-[4px] min-w-0
`;

const PickTitle = tw.div`
  font-semibold text-[15px] text-brand
`;

const PickReason = tw.div`
  text-[13px] text-muted-foreground
`;

const AddButton = tw.button`
  h-[30px] px-[12px] bg-primary rounded-[8px] [border:none] font-semibold text-white
  text-[13px] cursor-pointer shrink-0
`;

const DismissButton = tw.button`
  text-[13px] text-[grey] bg-transparent [border:none] cursor-pointer underline
`;

interface Pick {
  place: google.maps.places.PlaceResult;
  reason: string;
  stayTime: number;
}

interface AiRecommendProps {
  map: () => google.maps.Map | undefined;
  scheduleData: Schedule;
  dayIndex: number;
  onAdd: (place: SchedulePlace) => void;
}

/** Address (or place ID) of the most recent stop on or before `dayIndex`, to search around. */
function findAnchor(schedule: Schedule, dayIndex: number): SchedulePlace | undefined {
  for (let day = dayIndex; day >= 0; day -= 1) {
    const places = schedule.trip_days[day]?.places ?? [];
    const last = [...places].reverse().find((place) => place.place_address || place.place_id);
    if (last) return last;
  }
  return undefined;
}

function geocode(place: SchedulePlace): Promise<google.maps.LatLng | null> {
  const request: google.maps.GeocoderRequest = place.place_id
    ? { placeId: place.place_id }
    : { address: place.place_address };
  return new google.maps.Geocoder().geocode(request)
    .then(({ results }) => results[0]?.geometry.location ?? null)
    .catch(() => null);
}

function nearbyAttractions(
  map: google.maps.Map,
  location: google.maps.LatLng,
): Promise<google.maps.places.PlaceResult[]> {
  return new Promise((resolve) => {
    new google.maps.places.PlacesService(map).nearbySearch(
      { location, radius: 2500, type: 'tourist_attraction' },
      (results, status) => {
        // The model picks from these, so hand it the strongest candidates first.
        const ok = status === google.maps.places.PlacesServiceStatus.OK;
        resolve(ok ? rankPlaces((results ?? []).filter((p) => !isFoodPlace(p))) : []);
      },
    );
  });
}

function AiRecommend({
  map, scheduleData, dayIndex, onAdd,
}: AiRecommendProps) {
  const [loading, setLoading] = useState(false);
  const [picks, setPicks] = useState<Pick[]>([]);
  const { t } = useI18n();

  // Suggestions are for one day; drop them when the user switches days.
  useEffect(() => { setPicks([]); }, [dayIndex]);

  async function recommend() {
    const anchor = findAnchor(scheduleData, dayIndex);
    const mapInstance = map();
    if (!anchor) {
      toast.info('先加入至少一個景點，AI 才知道要在哪附近推薦喔！');
      return;
    }
    if (!mapInstance) return;
    setLoading(true);
    try {
      const location = await geocode(anchor);
      if (!location) throw new Error(`找不到「${anchor.place_title}」的位置，請確認地址`);

      const plannedTitles = new Set(
        scheduleData.trip_days.flatMap((day) => day.places.map((place) => place.place_title)),
      );
      const plannedIds = new Set(
        scheduleData.trip_days.flatMap((day) => day.places.map((place) => place.place_id)),
      );
      const nearby = (await nearbyAttractions(mapInstance, location)).filter((place) => (
        place.place_id && place.name
        && !plannedIds.has(place.place_id) && !plannedTitles.has(place.name)
      ));
      if (nearby.length === 0) throw new Error('附近找不到其他景點，試試換一天或換個地點');

      const candidates: RecommendCandidate[] = nearby.slice(0, 20).map((place) => ({
        place_id: place.place_id!,
        name: place.name!,
        vicinity: place.vicinity,
        rating: place.rating,
        user_ratings_total: place.user_ratings_total,
        types: place.types?.slice(0, 5),
      }));
      const { picks: aiPicks } = await postAi<Recommendation>('/api/ai/recommend', {
        scheduleTitle: scheduleData.title,
        dayPlaces: (scheduleData.trip_days[dayIndex]?.places ?? []).map((place) => ({
          title: place.place_title,
          address: place.place_address,
        })),
        candidates,
      });

      const byId = new Map(nearby.map((place) => [place.place_id, place]));
      const resolved = aiPicks.flatMap((pick) => {
        const place = byId.get(pick.place_id);
        return place ? [{ place, reason: pick.reason, stayTime: pick.stay_time }] : [];
      });
      if (resolved.length === 0) throw new Error('AI 這次沒有挑出合適的景點，再試一次看看');
      setPicks(resolved);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'AI 推薦失敗');
    } finally {
      setLoading(false);
    }
  }

  function add(pick: Pick) {
    onAdd({
      place_title: pick.place.name ?? '',
      place_address: pick.place.vicinity ?? '',
      stay_time: pick.stayTime,
      ...(pick.place.place_id ? { place_id: pick.place.place_id } : {}),
    });
    setPicks((prev) => prev.filter((item) => item !== pick));
  }

  return (
    <Wrapper>
      <RecommendButton type="button" disabled={loading} onClick={() => recommend()}>
        {loading ? t('ai.thinking') : `✨ ${t('ai.recommend')}`}
      </RecommendButton>
      {picks.map((pick, index) => (
        <PickCard key={pick.place.place_id}>
          <PickPhoto
            alt={pick.place.name}
            src={pick.place.photos?.[0]?.getUrl?.({ maxWidth: 200 }) ?? PLACE_PHOTO[index % 5]}
          />
          <PickBody>
            <PickTitle>
              {pick.place.name}
              {pick.place.rating ? ` ★${pick.place.rating}` : ''}
            </PickTitle>
            <PickReason>{pick.reason}</PickReason>
            <PickReason>{t('ai.stay', { minutes: pick.stayTime })}</PickReason>
          </PickBody>
          <AddButton type="button" onClick={() => add(pick)}>{t('ai.add')}</AddButton>
        </PickCard>
      ))}
      {picks.length > 0 && (
        <DismissButton type="button" onClick={() => setPicks([])}>{t('ai.dismiss')}</DismissButton>
      )}
    </Wrapper>
  );
}

export default AiRecommend;
