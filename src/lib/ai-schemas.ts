// Request and response shapes shared by the AI route handlers and their callers.
import { z } from 'zod';

export const TRIP_PREFERENCES = ['美食', '文化歷史', '自然風景', '購物', '藝術', '夜生活', '親子', '宗教'] as const;
export const TRIP_PACES = ['輕鬆', '適中', '緊湊'] as const;
export const MAX_AI_TRIP_DAYS = 10;

export const itineraryRequestSchema = z.object({
  destination: z.string().trim().min(1).max(60),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  days: z.number().int().min(1).max(MAX_AI_TRIP_DAYS),
  preferences: z.array(z.enum(TRIP_PREFERENCES)).max(TRIP_PREFERENCES.length),
  pace: z.enum(TRIP_PACES),
  notes: z.string().trim().max(300).optional(),
});
export type ItineraryRequest = z.infer<typeof itineraryRequestSchema>;

// Output schemas stay free of min/max constraints: structured outputs accept a
// subset of JSON Schema, so ranges are enforced after parsing instead.
export const itinerarySchema = z.object({
  days: z.array(z.object({
    theme: z.string().describe('當天主題，10 個字以內'),
    places: z.array(z.object({
      name: z.string().describe('景點的正式名稱（繁體中文，沒有通用中文名就用當地名稱）'),
      search_query: z.string().describe('用來在 Google Maps 找到這個地點的查詢字串，例如「清水寺 京都」'),
      stay_time: z.number().describe('建議停留分鐘數'),
      note: z.string().describe('一句話說明為什麼排這裡或小提醒，30 字以內'),
    })),
  })),
  tips: z.string().describe('整趟旅程的 1～2 句實用提醒'),
});
export type Itinerary = z.infer<typeof itinerarySchema>;

export const recommendCandidateSchema = z.object({
  place_id: z.string().min(1).max(300),
  name: z.string().max(200),
  vicinity: z.string().max(300).optional(),
  rating: z.number().optional(),
  user_ratings_total: z.number().optional(),
  types: z.array(z.string().max(60)).max(20).optional(),
});
export type RecommendCandidate = z.infer<typeof recommendCandidateSchema>;

export const recommendRequestSchema = z.object({
  scheduleTitle: z.string().max(100).optional(),
  dayPlaces: z.array(z.object({
    title: z.string().max(200),
    address: z.string().max(300),
  })).max(30),
  candidates: z.array(recommendCandidateSchema).min(1).max(40),
});
export type RecommendRequest = z.infer<typeof recommendRequestSchema>;

export const recommendationSchema = z.object({
  picks: z.array(z.object({
    place_id: z.string().describe('必須是候選清單中的 place_id'),
    reason: z.string().describe('推薦理由，要連結到當天已排的行程，40 字以內'),
    stay_time: z.number().describe('建議停留分鐘數'),
  })),
});
export type Recommendation = z.infer<typeof recommendationSchema>;
