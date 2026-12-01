// Place details with a Firestore cache and a free Wikipedia introduction.
//
// Google bills Place Details by the fields requested; calling getDetails
// without `fields` returns (and bills) everything. We request only what the
// details card shows and keep the result in `place_info/{place_id}` for 30
// days, so a place's details cost one Google call per month at most,
// however many people open it.
import { doc, getDoc, setDoc } from 'firebase/firestore';
import db from '../utils/firebase-init';

const CACHE_DAYS = 30;
const FIELDS = [
  'place_id', 'name', 'formatted_address', 'rating', 'user_ratings_total', 'website',
  'formatted_phone_number', 'url', 'opening_hours', 'reviews', 'photos', 'types',
];

export interface WikiSummary {
  title: string;
  extract: string;
  url: string;
  image?: string;
}

export interface PlaceReviewSummary {
  author: string;
  rating: number;
  text: string;
  when: string;
}

/** What the details card shows. Field names match PlaceResult where they overlap. */
export interface PlaceDetails {
  place_id?: string;
  name?: string;
  formatted_address?: string;
  rating?: number;
  user_ratings_total?: number;
  website?: string;
  formatted_phone_number?: string;
  /** Google Maps link for the place. */
  url?: string;
  weekday_text?: string[];
  types?: string[];
  top_reviews?: PlaceReviewSummary[];
  /** Wikipedia summary in the requested interface language. */
  wiki?: WikiSummary | null;
  /** Cached summaries by Wikipedia language (zh / en / ja); null = none found. */
  wiki_by_lang?: Record<string, WikiSummary | null>;
  /** Photo URLs for this visit only; Google photo URLs are not cached. */
  photo_urls?: string[];
  cached_at?: number;
}

/** Firestore rejects undefined, so drop those fields before saving. */
const clean = <T extends object>(value: T): T => JSON.parse(JSON.stringify(value));

async function readCache(placeId: string): Promise<PlaceDetails | undefined> {
  try {
    const snap = await getDoc(doc(db, 'place_info', placeId));
    const data = snap.data() as PlaceDetails | undefined;
    if (data?.cached_at && Date.now() - data.cached_at < CACHE_DAYS * 86400000) return data;
  } catch { /* reading the cache is best effort */ }
  return undefined;
}

async function writeCache(placeId: string, data: Partial<PlaceDetails>) {
  try {
    await setDoc(doc(db, 'place_info', placeId), clean(data), { merge: true });
  } catch { /* e.g. signed-out visitors may not be allowed to write */ }
}

const wikiLang = (locale: string) => (locale === 'zh-TW' ? 'zh' : locale);

function fetchFromGoogle(map: google.maps.Map, placeId: string) {
  return new Promise<{ details: PlaceDetails; photos: string[] } | undefined>((resolve) => {
    const service = new google.maps.places.PlacesService(map);
    service.getDetails({ placeId, fields: FIELDS }, (place, status) => {
      if (status !== google.maps.places.PlacesServiceStatus.OK || !place) {
        resolve(undefined);
        return;
      }
      resolve({
        details: {
          place_id: place.place_id,
          name: place.name,
          formatted_address: place.formatted_address,
          rating: place.rating,
          user_ratings_total: place.user_ratings_total,
          website: place.website,
          formatted_phone_number: place.formatted_phone_number,
          url: place.url,
          weekday_text: place.opening_hours?.weekday_text,
          types: place.types,
          top_reviews: (place.reviews ?? [])
            .filter((r) => r.text)
            .slice(0, 3)
            .map((r) => ({
              author: r.author_name,
              rating: r.rating ?? 0,
              text: r.text,
              when: r.relative_time_description,
            })),
        },
        photos: (place.photos ?? []).slice(0, 4).map((p) => p.getUrl({ maxWidth: 900 })),
      });
    });
  });
}

/** Wikipedia's lead summary for the best search match, in the interface language. */
export async function fetchWikiSummary(query: string, locale: string): Promise<WikiSummary | null> {
  const lang = wikiLang(locale);
  try {
    const params = new URLSearchParams({
      action: 'query', list: 'search', srsearch: query, srlimit: '1', format: 'json', origin: '*',
    });
    const search = await fetch(`https://${lang}.wikipedia.org/w/api.php?${params}`).then((r) => r.json());
    const title: string | undefined = search?.query?.search?.[0]?.title;
    if (!title) return null;
    // `zh-tw` asks for Traditional Chinese text from zh.wikipedia.
    const res = await fetch(
      `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
      { headers: lang === 'zh' ? { 'Accept-Language': 'zh-tw' } : {} },
    );
    if (!res.ok) return null;
    const page = await res.json();
    if (page.type === 'disambiguation' || !page.extract) return null;
    return {
      title: page.title,
      extract: page.extract,
      url: page.content_urls?.desktop?.page ?? `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`,
      image: page.thumbnail?.source,
    };
  } catch {
    return null;
  }
}

/**
 * Details for a place: from the Firestore cache when fresh, otherwise from
 * Google (then cached). `knownPhoto` is shown when the cache supplies no
 * photos, e.g. the photo from the card that was clicked.
 */
export async function loadPlaceDetails(
  map: google.maps.Map,
  placeId: string,
  locale: string,
  knownPhoto?: string,
): Promise<PlaceDetails | undefined> {
  const lang = wikiLang(locale);
  const cached = await readCache(placeId);
  if (cached) {
    let wiki = cached.wiki_by_lang?.[lang];
    if (wiki === undefined && cached.name) {
      // First visit in this language: look it up once and remember it.
      wiki = await fetchWikiSummary(cached.name, locale);
      writeCache(placeId, { wiki_by_lang: { ...cached.wiki_by_lang, [lang]: wiki } });
    }
    const photos = [knownPhoto, wiki?.image].filter((p): p is string => Boolean(p));
    return { ...cached, wiki, photo_urls: photos };
  }

  const fresh = await fetchFromGoogle(map, placeId);
  if (!fresh) return undefined;
  const wiki = fresh.details.name ? await fetchWikiSummary(fresh.details.name, locale) : null;
  writeCache(placeId, { ...fresh.details, wiki_by_lang: { [lang]: wiki }, cached_at: Date.now() });
  const photos = fresh.photos.length
    ? fresh.photos
    : [wiki?.image].filter((p): p is string => Boolean(p));
  return { ...fresh.details, wiki, photo_urls: photos };
}
