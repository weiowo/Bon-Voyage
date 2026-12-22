// Data helpers shared by the member pages (my trips / stories / favorites).
import { useContext, useEffect, useState } from 'react';
import {
  arrayUnion, collection, doc, getDoc, onSnapshot, setDoc, Timestamp, updateDoc,
} from 'firebase/firestore';
import db from '../utils/firebase-init';
import UserContext from '../components/UserContextComponent';
import type {
  Article, Schedule, TripDay, UserProfile,
} from '../types';

/**
 * Fetches documents by ID in parallel, skipping ones that no longer exist or
 * that the security rules no longer let this user read (e.g. a trip they were
 * removed from).
 */
export async function loadDocs<T>(collectionName: string, ids: string[] = []): Promise<T[]> {
  const snaps = await Promise.all(
    ids.map((id) => getDoc(doc(db, collectionName, id)).catch(() => null)),
  );
  return snaps.filter((snap) => snap?.exists()).map((snap) => snap!.data() as T);
}

/**
 * The signed-in user's trips (not deleted), kept in sync with their profile.
 * Returns undefined while loading.
 */
export function useMySchedules() {
  const user = useContext(UserContext);
  const [schedules, setSchedules] = useState<Schedule[]>();
  useEffect(() => {
    if (!user.uid) return undefined;
    let cancelled = false;
    const unsubscribe = onSnapshot(doc(db, 'users', user.uid), async (snap) => {
      const profile = snap.data() as UserProfile | undefined;
      const list = await loadDocs<Schedule>('schedules', profile?.owned_schedule_ids);
      if (!cancelled) setSchedules(list.filter((s) => !s.deleted));
    });
    return () => { cancelled = true; unsubscribe(); };
  }, [user.uid]);
  return [schedules, setSchedules] as const;
}

/**
 * Creates a trip owned by `uid` (plus its chat room) and adds it to the user's
 * list. Returns the new schedule ID.
 */
export async function createSchedule({
  uid, title, embarkDate, endDate, tripDays, guideId,
}: {
  uid: string; title: string; embarkDate: string; endDate: string; tripDays: TripDay[];
  /** Set when the trip records a guide's route the user already travelled. */
  guideId?: string;
}): Promise<string> {
  const scheduleRef = doc(collection(db, 'schedules'));
  await setDoc(scheduleRef, {
    schedule_creator_user_id: uid,
    title,
    schedule_id: scheduleRef.id,
    embark_date: embarkDate,
    end_date: endDate,
    trip_days: tripDays,
    members: [uid],
    deleted: false,
    ...(guideId ? { guide_id: guideId } : {}),
  });
  const chatRef = doc(collection(db, 'chat_rooms'));
  await setDoc(chatRef, {
    chat_room_id: chatRef.id,
    schedule_id: scheduleRef.id,
    messages: [],
    creator_user_id: uid,
  });
  await updateDoc(doc(db, 'users', uid), { owned_schedule_ids: arrayUnion(scheduleRef.id) });
  return scheduleRef.id;
}

/** Creates a draft story pre-filled with a trip's stops; returns the editor URL. */
export async function createArticleFromSchedule(
  user: { uid: string; displayName?: string | null },
  schedule: Schedule,
): Promise<string> {
  const ref = doc(collection(db, 'articles'));
  const article: Article = {
    status: 'draft',
    cover_img: '',
    summary: '',
    author: user.displayName ?? null,
    time: Timestamp.fromDate(new Date()),
    article_creator_user_id: user.uid,
    schedule_id: schedule.schedule_id,
    article_id: ref.id,
    article_title: schedule.title,
    trip_days: schedule.trip_days.map((day) => ({
      places: day.places.map((place) => ({
        place_title: place.place_title,
        place_description: '',
        place_imgs: [],
      })),
    })),
  };
  await setDoc(ref, article);
  await updateDoc(doc(db, 'users', user.uid), { owned_article_ids: arrayUnion(ref.id) });
  return `/edit?art_id=${ref.id}&sch_id=${schedule.schedule_id}`;
}

/** Picks a stable placeholder image for an item that has no photo of its own. */
export function pickCover(id: string, covers: string[]): string {
  const hash = [...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return covers[hash % covers.length];
}

/** "2027/06/04 – 06/07" style date range. */
export function formatDateRange(start: string, end: string): string {
  const [sy, sm, sd] = start.split('-');
  const [ey, em, ed] = end.split('-');
  if (!sy || !ey) return '';
  return sy === ey ? `${sy}/${sm}/${sd} – ${em}/${ed}` : `${sy}/${sm}/${sd} – ${ey}/${em}/${ed}`;
}

/** Live member profiles of one trip. */
export function useMembers(scheduleId?: string) {
  const [members, setMembers] = useState<UserProfile[]>([]);
  useEffect(() => {
    if (!scheduleId) return undefined;
    let cancelled = false;
    const unsubscribe = onSnapshot(doc(db, 'schedules', scheduleId), async (snap) => {
      const ids = (snap.data() as Schedule | undefined)?.members ?? [];
      const list = await loadDocs<UserProfile>('users', ids);
      if (!cancelled) setMembers(list);
    });
    return () => { cancelled = true; unsubscribe(); setMembers([]); };
  }, [scheduleId]);
  return members;
}

/** Live profile document of the signed-in user. */
export function useUserProfile(): UserProfile | undefined {
  const user = useContext(UserContext);
  const [profile, setProfile] = useState<UserProfile>();
  useEffect(() => {
    if (!user.uid) return undefined;
    return onSnapshot(doc(db, 'users', user.uid), (snap) => {
      setProfile(snap.data() as UserProfile | undefined);
    });
  }, [user.uid]);
  return profile;
}
