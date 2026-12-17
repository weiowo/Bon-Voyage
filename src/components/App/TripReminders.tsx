'use client';

import {
  useContext, useEffect, useRef, useState,
} from 'react';
import UserContext from '@/components/UserContextComponent';
import { useMySchedules } from '@/lib/account-data';
import { useI18n } from '@/lib/i18n';
import {
  clearTripReminders, nativeNotifications, syncTripReminders,
} from '@/lib/app-reminders';

type Plugin = NonNullable<ReturnType<typeof nativeNotifications>>;

function Reminders({ plugin }: { plugin: Plugin }) {
  const user = useContext(UserContext);
  const [schedules] = useMySchedules();
  const { t } = useI18n();
  const lastUid = useRef<string | undefined>(undefined);

  // Tapping a reminder opens that trip.
  useEffect(() => {
    const listener = plugin.addListener('localNotificationActionPerformed', ({ notification }) => {
      const url = notification.extra?.url;
      if (url?.startsWith('/')) window.location.assign(url);
    });
    return () => { listener.then((handle) => handle.remove()); };
  }, [plugin]);

  // Signing out drops the previous account's reminders.
  useEffect(() => {
    if (user.uid) lastUid.current = user.uid;
    else if (lastUid.current) {
      lastUid.current = undefined;
      clearTripReminders(plugin).catch(() => {});
    }
  }, [plugin, user.uid]);

  useEffect(() => {
    if (!user.uid || !schedules) return;
    syncTripReminders(plugin, schedules.map((schedule) => ({
      scheduleId: schedule.schedule_id,
      embarkDate: schedule.embark_date,
      title: t('reminder.title', { title: schedule.title }),
      body: t('reminder.body'),
    }))).catch(() => {});
  }, [plugin, user.uid, schedules, t]);

  return null;
}

/** Schedules "your trip starts tomorrow" reminders; renders nothing outside the app. */
export default function TripReminders() {
  const [plugin] = useState(nativeNotifications);
  return plugin ? <Reminders plugin={plugin} /> : null;
}
