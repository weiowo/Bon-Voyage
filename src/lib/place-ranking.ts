// Turns a raw Google Places nearby search into a short list worth recommending.

type Ranked = Pick<google.maps.places.PlaceResult,
'place_id' | 'rating' | 'user_ratings_total' | 'business_status'>;

/** A place with fewer reviews is pulled towards this rating... */
const PRIOR_RATING = 4.0;
/** ...about as strongly as this many reviews. */
const PRIOR_REVIEWS = 150;
/** Below this many reviews a place only appears if there is little else. */
const MIN_REVIEWS = 30;
/** Never pad the list below this many places with the low-review ones. */
const MIN_RESULTS = 6;

/**
 * Rating weighted by review count (a Bayesian average): 4.8 from 10 reviews
 * scores below 4.5 from 3,000. Places with no rating score lowest.
 */
export function placeScore(place: Ranked): number {
  const reviews = place.user_ratings_total ?? 0;
  if (!place.rating || !reviews) return 0;
  return (place.rating * reviews + PRIOR_RATING * PRIOR_REVIEWS) / (reviews + PRIOR_REVIEWS);
}

/**
 * Drops closed places, duplicates and `excludeIds` (e.g. stops already in the
 * trip), then sorts by `placeScore`. Places with few reviews go to the end and
 * are kept only while the list would otherwise be shorter than MIN_RESULTS.
 */
export function rankPlaces<T extends Ranked>(
  places: T[],
  { excludeIds = [] }: { excludeIds?: Iterable<string | undefined> } = {},
): T[] {
  const skip = new Set(excludeIds);
  const seen = new Set<string>();
  const open = places.filter((place) => {
    if (!place.place_id || skip.has(place.place_id) || seen.has(place.place_id)) return false;
    seen.add(place.place_id);
    return !place.business_status || place.business_status === 'OPERATIONAL';
  });
  const byScore = (a: T, b: T) => placeScore(b) - placeScore(a);
  const trusted = open.filter((p) => (p.user_ratings_total ?? 0) >= MIN_REVIEWS).sort(byScore);
  const rest = open.filter((p) => (p.user_ratings_total ?? 0) < MIN_REVIEWS).sort(byScore);
  return [...trusted, ...rest.slice(0, Math.max(0, MIN_RESULTS - trusted.length))];
}

/** Types that make a place somewhere to eat or drink rather than to visit. */
const FOOD_TYPES = new Set(['restaurant', 'cafe', 'bar', 'bakery', 'meal_takeaway', 'meal_delivery']);

/**
 * Google tags some restaurants as tourist attractions too. Markets and food
 * halls only carry the generic `food` type, so they stay attractions.
 */
export function isFoodPlace(place: Pick<google.maps.places.PlaceResult, 'types'>): boolean {
  return Boolean(place.types?.some((type) => FOOD_TYPES.has(type)));
}

/**
 * Moves eateries out of `tourist_attraction` into `restaurant` (re-ranked with
 * the rest) when the page shows restaurants; otherwise just drops them.
 */
export function splitFoodFromAttractions<
  T extends Ranked & Pick<google.maps.places.PlaceResult, 'types'>,
>(lists: Partial<Record<string, T[]>>): Partial<Record<string, T[]>> {
  const attractions = lists.tourist_attraction;
  if (!attractions) return lists;
  const food = attractions.filter(isFoodPlace);
  if (!food.length) return lists;
  const result: Partial<Record<string, T[]>> = {
    ...lists,
    tourist_attraction: attractions.filter((p) => !isFoodPlace(p)),
  };
  if (lists.restaurant) result.restaurant = rankPlaces([...lists.restaurant, ...food]);
  return result;
}
