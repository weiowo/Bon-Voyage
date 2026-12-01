import { authorizeAiRequest } from '@/lib/server/ai-auth';
import { aiErrorResponse, generateStructured } from '@/lib/server/claude';
import { itineraryRequestSchema, itinerarySchema, type ItineraryRequest } from '@/lib/ai-schemas';

// A multi-day plan can take a while to generate.
export const maxDuration = 120;

const SYSTEM = `你是 Bon Voyage 旅遊網站的行程規劃師，熟悉世界各地的景點、交通與在地生活。
你要為使用者排出實際走得完的行程：
- 同一天的所有地點要在同一區，或沿著一條順路的路線排列：相鄰兩站的交通時間原則上在 30 分鐘內，不要來回折返，也不要在一天的最後跨到城市另一頭。
- 每一站都必須是單一、具體、能在 Google Maps 上找到的地點。不要寫「A 或 B」「某某周邊」「附近餐廳」這種模糊的描述；用餐也要指定一家具體的店或市場。
- 停留時間要符合現實：大型博物館或主題樂園 120～240 分鐘，一般景點 45～90 分鐘，用餐 60～90 分鐘。
- 每天的停留時間加上移動時間，大約落在 8～10 小時內。
- 依使用者偏好安排，並在合適的時段穿插在地餐廳或小吃。
- 只推薦真實存在、目前仍在營業的地點，不要捏造。
- 第一天和最後一天考慮抵達與離開，安排得鬆一點。
所有文字使用繁體中文。`;

const PACE_HINT: Record<ItineraryRequest['pace'], string> = {
  輕鬆: '每天 3～4 個點，留時間散步和休息',
  適中: '每天 4～5 個點',
  緊湊: '每天 5～7 個點，盡量多看',
};

function buildPrompt(input: ItineraryRequest) {
  return [
    `目的地：${input.destination}`,
    `出發日期：${input.startDate}，共 ${input.days} 天`,
    `旅遊偏好：${input.preferences.length ? input.preferences.join('、') : '沒有特別偏好，請均衡安排'}`,
    `步調：${input.pace}（${PACE_HINT[input.pace]}）`,
    input.notes ? `其他需求：${input.notes}` : '',
    `請剛好排出 ${input.days} 天的行程。`,
  ].filter(Boolean).join('\n');
}

export async function POST(request: Request) {
  const auth = await authorizeAiRequest(request);
  if (!auth.ok) return auth.response;

  const parsed = itineraryRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: '行程條件格式不正確' }, { status: 400 });
  const input = parsed.data;

  try {
    const itinerary = await generateStructured({
      system: SYSTEM,
      prompt: buildPrompt(input),
      schema: itinerarySchema,
      // Routing several days geographically benefits from deeper reasoning.
      effort: 'high',
    });
    // Keep exactly the requested number of days and sane stay times.
    const days = Array.from({ length: input.days }, (_, index) => {
      const day = itinerary.days[index] ?? { theme: '自由活動', places: [] };
      return {
        ...day,
        places: day.places.slice(0, 8).map((place) => ({
          ...place,
          stay_time: Math.min(Math.max(Math.round(place.stay_time), 15), 480),
        })),
      };
    });
    return Response.json({ ...itinerary, days });
  } catch (error) {
    return aiErrorResponse(error);
  }
}
