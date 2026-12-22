// Trip reminders scheduled on the phone by the Bon Voyage app.
// Browsers never load the plugin, so everything here is a no-op on the website.

/** The slice of @capacitor/local-notifications this site calls. */
interface LocalNotificationsPlugin {
  checkPermissions: () => Promise<{ display: string }>;
  requestPermissions: () => Promise<{ display: string }>;
  getPending: () => Promise<{ notifications: { id: number }[] }>;
  cancel: (options: { notifications: { id: number }[] }) => Promise<void>;
  schedule: (options: { notifications: TripNotification[] }) => Promise<unknown>;
  addListener: (
    event: 'localNotificationActionPerformed',
    listener: (action: { notification: { extra?: { url?: string } } }) => void,
  ) => Promise<{ remove: () => Promise<void> }>;
}

interface TripNotification {
  id: number;
  title: string;
  body: string;
  schedule: { at: Date; allowWhileIdle: boolean };
  extra: { url: string };
}

export interface TripReminder {
  scheduleId: string;
  /** `YYYY-MM-DD`, the first day of the trip. */
  embarkDate: string;
  title: string;
  body: string;
}

/** Reminders go off at 20:00 the evening before the trip starts. */
const REMIND_HOUR = 20;
/** iOS keeps at most 64 pending notifications per app. */
const MAX_PENDING = 30;

interface AppBridge {
  isNativePlatform?: () => boolean;
  Plugins?: { LocalNotifications?: LocalNotificationsPlugin };
}

/** Defined only inside the Bon Voyage app (once it ships the plugin). */
export function nativeNotifications(): LocalNotificationsPlugin | undefined {
  if (typeof window === 'undefined') return undefined;
  const bridge = (window as unknown as { Capacitor?: AppBridge }).Capacitor;
  return bridge?.isNativePlatform?.() ? bridge.Plugins?.LocalNotifications : undefined;
}

/** A stable positive 31-bit id per trip, so rescheduling replaces rather than duplicates. */
function notificationId(scheduleId: string): number {
  let hash = 0;
  for (let i = 0; i < scheduleId.length; i += 1) {
    hash = (hash * 31 + scheduleId.charCodeAt(i)) % 2147483647;
  }
  return hash || 1;
}

function remindAt(embarkDate: string): Date | undefined {
  const [year, month, day] = embarkDate.split('-').map(Number);
  if (!year || !month || !day) return undefined;
  return new Date(year, month - 1, day - 1, REMIND_HOUR);
}

/**
 * Replaces every pending reminder with one per upcoming trip. Asks for the
 * notification permission only when there is something to remind about.
 */
export async function syncTripReminders(
  plugin: LocalNotificationsPlugin,
  trips: TripReminder[],
): Promise<void> {
  const now = Date.now();
  const notifications = trips
    .map((trip) => ({ trip, at: remindAt(trip.embarkDate) }))
    .filter((item): item is { trip: TripReminder; at: Date } => (
      !!item.at && item.at.getTime() > now
    ))
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_PENDING)
    .map(({ trip, at }) => ({
      id: notificationId(trip.scheduleId),
      title: trip.title,
      body: trip.body,
      schedule: { at, allowWhileIdle: true },
      extra: { url: `/schedule?id=${encodeURIComponent(trip.scheduleId)}` },
    }));

  const { notifications: pending } = await plugin.getPending();
  if (pending.length) {
    await plugin.cancel({ notifications: pending.map(({ id }) => ({ id })) });
  }
  if (!notifications.length) return;

  let { display } = await plugin.checkPermissions();
  if (display === 'prompt' || display === 'prompt-with-rationale') {
    ({ display } = await plugin.requestPermissions());
  }
  if (display !== 'granted') return;
  await plugin.schedule({ notifications });
}

/** Clears pending reminders, e.g. after signing out. */
export async function clearTripReminders(plugin: LocalNotificationsPlugin): Promise<void> {
  const { notifications: pending } = await plugin.getPending();
  if (pending.length) {
    await plugin.cancel({ notifications: pending.map(({ id }) => ({ id })) });
  }
}
