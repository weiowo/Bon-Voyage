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

export const DESTINATIONS: Record<string, { name: string; flag: string; intro: string }> = {
  iceland: { name: '冰島', flag: '🇮🇸', intro: '環島自駕、冰河、瀑布與極光。' },
  turkey: { name: '土耳其', flag: '🇹🇷', intro: '伊斯坦堡、卡帕多奇亞熱氣球、棉堡與愛琴海。' },
  'chiang-mai': { name: '清邁', flag: '🇹🇭', intro: '古城、市集、按摩與泰北美食。' },
  nordic: { name: '北歐', flag: '🇩🇰', intro: '丹麥、挪威、芬蘭、瑞典，自駕峽灣與北極夜車。' },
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
  /** Link to the photo's Wikimedia page when the cover is not your own photo. */
  coverCredit?: string;
  tags: string[];
  /** id of a trip guide that can be applied to the reader's own trips */
  guide?: string;
  minutes: number;
}
