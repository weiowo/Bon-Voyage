// Data for the "My travel passport" page: countries inferred from finished
// trips plus countries the user added by hand.
import {
  useContext, useEffect, useMemo, useRef, useState,
} from 'react';
import {
  arrayRemove, arrayUnion, doc, updateDoc,
} from 'firebase/firestore';
import { format } from 'date-fns';
import db from '../utils/firebase-init';
import UserContext from '../components/UserContextComponent';
import { useUserProfile } from '../components/Account/AccountLayout';
import { useMySchedules } from './account-data';
import type { PassportStamp, Schedule, SchedulePlace } from '../types';

export interface PassportEntry {
  code: string;
  /** Most recent visit, yyyy-MM-dd. */
  date: string;
  trips: { id: string; title: string; date: string }[];
  manual: PassportStamp[];
}

const today = () => format(new Date(), 'yyyy-MM-dd');

/** Bump when the sampling changes, so trips classified the old way are checked again. */
const INFERENCE_VERSION = 2;
const MAX_LOOKUPS = 20;

/**
 * One stop from each day (the middle one), so a trip through several
 * countries gets all of them; at most MAX_LOOKUPS geocodes per trip.
 */
function sampleStops(schedule: Schedule): SchedulePlace[] {
  const perDay = schedule.trip_days
    .map((day) => day.places.filter((p) => p.place_id || p.place_address))
    .filter((stops) => stops.length > 0)
    .map((stops) => stops[Math.floor(stops.length / 2)]);
  if (perDay.length <= MAX_LOOKUPS) return perDay;
  const step = perDay.length / MAX_LOOKUPS;
  return Array.from({ length: MAX_LOOKUPS }, (_, i) => perDay[Math.floor(i * step)]);
}

const needsInference = (s: Schedule) => !s.country_codes || s.country_codes_v !== INFERENCE_VERSION;

async function countryOf(geocoder: google.maps.Geocoder, place: SchedulePlace) {
  try {
    const { results } = await geocoder.geocode(
      place.place_id ? { placeId: place.place_id } : { address: place.place_address },
    );
    return results[0]?.address_components
      .find((c) => c.types.includes('country'))?.short_name;
  } catch {
    return undefined;
  }
}

/**
 * Passport data for the signed-in user. Once Google Maps is loaded, finished
 * trips that have not been classified yet are geocoded once and their
 * countries saved on the trip, so each trip costs at most three lookups ever.
 */
export function usePassport(mapsLoaded: boolean) {
  const user = useContext(UserContext);
  const profile = useUserProfile();
  const [schedules] = useMySchedules();
  const inFlight = useRef(new Set<string>());
  // Countries found this visit; the loaded schedules are not live, so merge them in.
  const [inferred, setInferred] = useState<Record<string, string[]>>({});

  const finished = useMemo(
    () => (schedules ?? [])
      .filter((s) => s.end_date && s.end_date < today())
      .map((s) => (inferred[s.schedule_id]
        ? { ...s, country_codes: inferred[s.schedule_id], country_codes_v: INFERENCE_VERSION }
        : s)),
    [schedules, inferred],
  );

  useEffect(() => {
    if (!mapsLoaded || typeof google === 'undefined') return;
    const geocoder = new google.maps.Geocoder();
    finished
      .filter((s) => needsInference(s) && !inFlight.current.has(s.schedule_id))
      .forEach(async (schedule) => {
        inFlight.current.add(schedule.schedule_id);
        const codes = await Promise.all(sampleStops(schedule).map((p) => countryOf(geocoder, p)));
        const unique = [...new Set(codes.filter((c): c is string => Boolean(c)))];
        setInferred((prev) => ({ ...prev, [schedule.schedule_id]: unique }));
        // Saved even when empty so the trip is not geocoded again.
        await updateDoc(doc(db, 'schedules', schedule.schedule_id), {
          country_codes: unique, country_codes_v: INFERENCE_VERSION,
        })
          .catch(() => {});
      });
  }, [finished, mapsLoaded]);

  const entries = useMemo<PassportEntry[]>(() => {
    const byCode = new Map<string, PassportEntry>();
    const entry = (code: string) => {
      if (!byCode.has(code)) {
        byCode.set(code, {
          code, date: '', trips: [], manual: [],
        });
      }
      return byCode.get(code)!;
    };
    finished.forEach((s) => {
      (s.country_codes ?? []).forEach((code) => {
        entry(code).trips.push({ id: s.schedule_id, title: s.title, date: s.end_date });
      });
    });
    (profile?.passport_stamps ?? []).forEach((stamp) => entry(stamp.code).manual.push(stamp));
    return [...byCode.values()]
      .map((e) => ({
        ...e,
        date: [...e.trips.map((t) => t.date), ...e.manual.map((m) => m.date)].sort().pop() ?? '',
      }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [finished, profile?.passport_stamps]);

  async function addStamp(stamp: PassportStamp) {
    if (!user.uid) return;
    await updateDoc(doc(db, 'users', user.uid), { passport_stamps: arrayUnion(stamp) });
  }

  async function removeStamp(stamp: PassportStamp) {
    if (!user.uid) return;
    await updateDoc(doc(db, 'users', user.uid), { passport_stamps: arrayRemove(stamp) });
  }

  const pendingTrips = finished.filter((s) => needsInference(s)).length;

  return {
    entries, finishedTrips: finished.length, pendingTrips, profile, addStamp, removeStamp,
  };
}
