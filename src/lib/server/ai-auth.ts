import 'server-only';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

// Verifying an ID token only needs Google's public keys, so no service account
// is required: the project ID is enough.
function adminAuth() {
  const app = getApps()[0]
    ?? initializeApp({ projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID });
  return getAuth(app);
}

/** Firebase UIDs allowed to call the AI routes, from `AI_ALLOWED_UIDS` (comma-separated). */
function allowedUids(): Set<string> {
  return new Set(
    (process.env.AI_ALLOWED_UIDS ?? '')
      .split(',')
      .map((uid) => uid.trim())
      .filter(Boolean),
  );
}

const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT ?? 30);

// Best-effort per-instance counter. Serverless instances don't share memory, so
// this is a guard against runaway loops, not a hard quota; the hard cap is the
// monthly spend limit set in the Anthropic Console.
const usage = new Map<string, { day: string; count: number }>();

function takeQuota(uid: string): boolean {
  const day = new Date().toISOString().slice(0, 10);
  const entry = usage.get(uid);
  if (!entry || entry.day !== day) {
    usage.set(uid, { day, count: 1 });
    return true;
  }
  if (entry.count >= DAILY_LIMIT) return false;
  entry.count += 1;
  return true;
}

export type AiAuthResult =
  | { ok: true; uid: string }
  | { ok: false; response: Response };

function deny(status: number, error: string): AiAuthResult {
  return { ok: false, response: Response.json({ error }, { status }) };
}

/**
 * Checks the `Authorization: Bearer <Firebase ID token>` header and the UID allowlist.
 * Pass `consume: false` for checks that should not count against the daily quota.
 */
export async function authorizeAiRequest(
  request: Request,
  { consume = true }: { consume?: boolean } = {},
): Promise<AiAuthResult> {
  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return deny(401, '請先登入');

  let uid: string;
  try {
    ({ uid } = await adminAuth().verifyIdToken(token));
  } catch {
    return deny(401, '登入狀態已失效，請重新登入');
  }

  if (!allowedUids().has(uid)) return deny(403, 'AI 功能目前只開放測試帳號使用');
  if (consume && !takeQuota(uid)) return deny(429, '今天的 AI 使用次數已達上限，明天再試試');
  return { ok: true, uid };
}
