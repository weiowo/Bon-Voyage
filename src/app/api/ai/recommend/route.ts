import { authorizeAiRequest } from '@/lib/server/ai-auth';
import { aiErrorResponse, generateStructured } from '@/lib/server/claude';
import { recommendationSchema, recommendRequestSchema, type RecommendRequest } from '@/lib/ai-schemas';

export const maxDuration = 60;

const SYSTEM = `你是 Bon Voyage 旅遊網站的景點推薦助手。
使用者正在排某一天的行程，你會拿到當天已經排好的地點，以及附近的候選地點（來自 Google Maps）。
請從候選清單中挑出 3～5 個最適合當作「下一站」的地點：
- 只能從候選清單挑，place_id 必須原封不動照抄。
- 優先選和當天行程風格互補、評價好、評論數多的地點；避開和已排地點重複或性質太接近的。
- 不要挑飯店、車站、便利商店這類不是旅遊目的地的地點。
- 推薦理由要具體，說明它和當天行程的關係，例如「離上一站步行 10 分鐘，適合傍晚看夕陽」。
所有文字使用繁體中文。`;

function buildPrompt(input: RecommendRequest) {
  const planned = input.dayPlaces.length
    ? input.dayPlaces.map((place, index) => `${index + 1}. ${place.title}（${place.address}）`).join('\n')
    : '（尚未排任何地點）';
  const candidates = input.candidates.map((place) => JSON.stringify({
    place_id: place.place_id,
    name: place.name,
    vicinity: place.vicinity,
    rating: place.rating,
    reviews: place.user_ratings_total,
    types: place.types,
  })).join('\n');
  return [
    input.scheduleTitle ? `行程名稱：${input.scheduleTitle}` : '',
    `當天已排的地點：\n${planned}`,
    `候選地點（每行一個 JSON）：\n${candidates}`,
  ].filter(Boolean).join('\n\n');
}

export async function POST(request: Request) {
  const auth = await authorizeAiRequest(request);
  if (!auth.ok) return auth.response;

  const parsed = recommendRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: '推薦條件格式不正確' }, { status: 400 });
  const input = parsed.data;

  try {
    const { picks } = await generateStructured({
      system: SYSTEM,
      prompt: buildPrompt(input),
      schema: recommendationSchema,
      effort: 'low',
      maxTokens: 4000,
    });
    // Drop anything the model invented or repeated.
    const candidateIds = new Set(input.candidates.map((place) => place.place_id));
    const seen = new Set<string>();
    const valid = picks.filter((pick) => {
      if (!candidateIds.has(pick.place_id) || seen.has(pick.place_id)) return false;
      seen.add(pick.place_id);
      return true;
    }).slice(0, 5).map((pick) => ({
      ...pick,
      stay_time: Math.min(Math.max(Math.round(pick.stay_time), 15), 480),
    }));
    return Response.json({ picks: valid });
  } catch (error) {
    return aiErrorResponse(error);
  }
}
