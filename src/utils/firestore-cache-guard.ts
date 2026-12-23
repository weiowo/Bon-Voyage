/** How long to wait for a cache that is stuck behind another tab before going on without it. */
const OPEN_TIMEOUT_MS = 3000;

/**
 * Firestore keeps its offline copy in IndexedDB, and a new SDK version may have to upgrade
 * that database. The browser holds the upgrade back while a tab or app window from before the
 * update is still open, and Firestore then waits for it forever: every page stays on "loading".
 *
 * This reports such a stuck open as "IndexedDB unavailable", which Firestore already handles by
 * keeping its data in memory for the visit. Once the old tab is closed the upgrade goes through
 * and the next page load uses the offline copy again; nothing stored in it is deleted.
 *
 * Call before the first Firestore read.
 */
export default function guardFirestoreCache() {
  const factory = window.indexedDB;
  if (!factory) return;
  const open = factory.open.bind(factory);
  let gaveUp = false;

  // Hands Firestore's own handler the error, as the real request may still be pending.
  const fail = (request: IDBOpenDBRequest) => {
    const error = new DOMException('Firestore cache is held by another tab', 'InvalidStateError');
    request.onerror?.call(request, { target: { error } } as unknown as Event);
  };

  factory.open = (name: string, version?: number) => {
    if (!name.startsWith('firestore/')) {
      return version === undefined ? open(name) : open(name, version);
    }

    // Firestore keeps retrying in the background. Letting it back in after the page has moved
    // to memory would make this tab the one the others wait for, without it fetching anything.
    if (gaveUp) {
      const refused = {} as IDBOpenDBRequest;
      setTimeout(() => fail(refused));
      return refused;
    }

    const request = version === undefined ? open(name) : open(name, version);
    let settled = false;
    const giveUp = () => {
      if (settled) return;
      settled = true;
      gaveUp = true;
      fail(request);
    };
    const timer = setTimeout(giveUp, OPEN_TIMEOUT_MS);
    const settle = () => {
      settled = true;
      clearTimeout(timer);
    };

    // Added before Firestore sets its own handlers, so these run first.
    request.addEventListener('blocked', giveUp);
    request.addEventListener('upgradeneeded', settle);
    request.addEventListener('error', settle);
    request.addEventListener('success', () => {
      settle();
      // Nobody is using a connection that arrives late; left open it would block the next upgrade.
      if (gaveUp) request.result.close();
    });
    return request;
  };
}
