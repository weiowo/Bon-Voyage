import { authorizeAiRequest } from '@/lib/server/ai-auth';

/** Lets the UI decide whether to show AI features for the signed-in user. */
export async function GET(request: Request) {
  const auth = await authorizeAiRequest(request, { consume: false });
  return Response.json({ allowed: auth.ok });
}
