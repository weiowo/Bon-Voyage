import type { SchedulePlace } from '../types';

/**
 * Google Maps link for a schedule stop, or '' when there is nothing to search for.
 * Uses the cross-platform Maps URL, which opens the app on phones; a place ID,
 * when present, pins the exact place instead of the best text match.
 */
export default function googleMapsUrl(place: SchedulePlace): string {
  const query = [place.place_title, place.place_address]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');
  if (!query) return '';
  const params = new URLSearchParams({ api: '1', query });
  if (place.place_id) params.set('query_place_id', place.place_id);
  return `https://www.google.com/maps/search/?${params}`;
}
