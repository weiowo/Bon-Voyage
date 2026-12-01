'use client';

import React, { useEffect, useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { Check } from 'lucide-react';
import Swal from 'sweetalert2';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogTitle,
} from '@/components/ui/dialog';
import db from '../../utils/firebase-init';
import { formatDateRange, useMySchedules } from '../../lib/account-data';
import type { SchedulePlace } from '../../types';

/** Two-step picker: which trip, then which day, to add a saved place to. */
export default function AddToScheduleDialog({ place, open, onOpenChange }: {
  place: google.maps.places.PlaceResult;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  const [schedules] = useMySchedules();
  const [scheduleId, setScheduleId] = useState<string>();
  const [dayIndex, setDayIndex] = useState<number>();
  const schedule = schedules?.find((s) => s.schedule_id === scheduleId);

  useEffect(() => {
    if (!open) { setScheduleId(undefined); setDayIndex(undefined); }
  }, [open]);

  async function add() {
    if (!schedule || dayIndex === undefined) return;
    const newPlace: SchedulePlace = {
      place_title: place.name ?? '',
      place_address: place.formatted_address ?? '',
      stay_time: 60,
      ...(place.place_id ? { place_id: place.place_id } : {}),
    };
    const tripDays = schedule.trip_days.map((day, index) => (
      index === dayIndex ? { ...day, places: [...day.places, newPlace] } : day
    ));
    await updateDoc(doc(db, 'schedules', schedule.schedule_id), { trip_days: tripDays });
    onOpenChange(false);
    Swal.fire({ text: t('schedules.added'), icon: 'success' });
  }

  const option = (active: boolean) => cn(
    `flex items-center justify-between gap-[10px] rounded-[14px] border border-solid px-[14px] py-[12px]
    text-left cursor-pointer transition-all`,
    active ? 'border-primary bg-primary/10' : 'border-border bg-background hover:border-primary',
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{schedule ? t('favorites.pickDay') : t('favorites.pickSchedule')}</DialogTitle>
        <DialogDescription>{place.name}</DialogDescription>
        <div className="mt-[18px] flex max-h-[320px] flex-col gap-[8px] overflow-y-auto">
          {!schedule && schedules?.length === 0 && (
            <p className="m-0 text-[14px] text-muted-foreground">{t('articles.noSchedules')}</p>
          )}
          {!schedule && schedules?.map((s) => (
            <button key={s.schedule_id} type="button" className={option(false)} onClick={() => setScheduleId(s.schedule_id)}>
              <span>
                <span className="block font-semibold text-foreground">{s.title}</span>
                <span className="block text-[12px] text-muted-foreground">{formatDateRange(s.embark_date, s.end_date)}</span>
              </span>
            </button>
          ))}
          {schedule && schedule.trip_days.map((day, index) => (
            <button
              key={`day-${index + 1}`}
              type="button"
              className={option(dayIndex === index)}
              onClick={() => setDayIndex(index)}
            >
              <span className="font-semibold text-foreground">{t('favorites.day', { day: index + 1 })}</span>
              {dayIndex === index && <Check className="size-[18px] text-brand" />}
            </button>
          ))}
        </div>
        {schedule && (
          <div className="mt-[20px] flex justify-between gap-[10px]">
            <Button variant="ghost" onClick={() => { setScheduleId(undefined); setDayIndex(undefined); }}>
              {t('common.back')}
            </Button>
            <Button variant="holo" disabled={dayIndex === undefined} onClick={() => add()}>
              {t('favorites.add')}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
