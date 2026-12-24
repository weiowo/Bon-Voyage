// Shared by server code and client components: no file-system or server-only imports here.

export const POST_TYPES = {
  itinerary: '行程攻略',
  car: '租車自駕',
  stay: '住宿推薦',
  shopping: '必買清單',
  spot: '景點介紹',
  food: '美食',
  tips: '行前準備',
  diary: '旅行心得',
} as const;
export type PostType = keyof typeof POST_TYPES;

/** Top-level menu groups, in display order. A region only shows once it has guides. */
export const REGIONS: Record<string, string> = {
  taiwan: '台灣旅遊',
  asia: '亞洲自由行',
  europe: '歐洲自由行',
  americas: '美國加拿大',
  oceania: '澳洲紐西蘭',
};

export const DESTINATIONS: Record<
string,
{ name: string; flag: string; intro: string; region: string }
> = {
  yunlin: {
    name: '雲林', flag: '🇹🇼', region: 'taiwan', intro: '虎尾釀島、觀光工廠與糖都小旅行。',
  },
  iceland: {
    name: '冰島', flag: '🇮🇸', region: 'europe', intro: '環島自駕、冰河、瀑布與極光。',
  },
  turkey: {
    name: '土耳其', flag: '🇹🇷', region: 'europe', intro: '伊斯坦堡、卡帕多奇亞熱氣球、棉堡與愛琴海。',
  },
  'chiang-mai': {
    name: '清邁', flag: '🇹🇭', region: 'asia', intro: '古城、市集、按摩與泰北美食。',
  },
  usa: {
    name: '美國', flag: '🇺🇸', region: 'americas', intro: '大峽谷、羚羊谷、Key West 與洛杉磯近郊山湖。',
  },
  nordic: {
    name: '北歐', flag: '🇩🇰', region: 'europe', intro: '丹麥、挪威、芬蘭、瑞典，自駕峽灣與北極夜車。',
  },
};

export interface PostMeta {
  slug: string;
  title: string;
  description: string;
  destination: string;
  type: PostType;
  /** yyyy-MM-dd */
  date: string;
  updated: string;
  /** Wikipedia article title for the cover photo, or a /path to your own photo. */
  cover: string;
  coverUrl: string;
  /** Credit line (source, author, license) when the cover is a Wikimedia photo. */
  coverCreditHtml?: string;
  tags: string[];
  /** Number of `@day` sections; 0 when the post is not an itinerary. */
  itineraryDays: number;
  minutes: number;
}

/** One place from an `@stop` line, shaped for creating a schedule. */
export interface TripStop {
  place_title: string;
  place_address: string;
  stay_time: number;
}

/** One `@day` section of an itinerary post. */
export interface TripDay {
  places: TripStop[];
}
