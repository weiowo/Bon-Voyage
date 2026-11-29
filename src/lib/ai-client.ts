// Browser-side helpers for calling the /api/ai routes with the user's Firebase ID token.
import { useEffect, useState } from 'react';
import { onIdTokenChanged } from 'firebase/auth';
import { auth } from '../utils/firebase-init';

async function authHeader(): Promise<Record<string, string>> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('請先登入');
  return { Authorization: `Bearer ${token}` };
}

/** POSTs `body` to an AI route; throws an Error with the server's message on failure. */
export async function postAi<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(await authHeader()) },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? 'AI 服務暫時無法使用');
  return data as T;
}

/** Whether the signed-in user may use AI features. False until the check completes. */
export function useAiAccess(): boolean {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const unsubscribe = onIdTokenChanged(auth, async (user) => {
      if (!user) { setAllowed(false); return; }
      try {
        const response = await fetch('/api/ai/access', { headers: await authHeader() });
        const data = await response.json();
        if (!cancelled) setAllowed(Boolean(data.allowed));
      } catch {
        if (!cancelled) setAllowed(false);
      }
    });
    return () => { cancelled = true; unsubscribe(); };
  }, []);
  return allowed;
}

/** Resolves a free-text query to a real place via Places "find place from query". */
export function findPlace(
  service: google.maps.places.PlacesService,
  queryText: string,
): Promise<google.maps.places.PlaceResult | null> {
  return new Promise((resolve) => {
    service.findPlaceFromQuery(
      { query: queryText, fields: ['name', 'formatted_address', 'place_id'] },
      (results, status) => {
        resolve(status === google.maps.places.PlacesServiceStatus.OK ? results?.[0] ?? null : null);
      },
    );
  });
}
