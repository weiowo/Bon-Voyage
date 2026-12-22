'use client';

import React, { useContext, useState } from 'react';
import { addDays, format } from 'date-fns';
import {
  CalendarDays, ChevronRight, Loader2, Route,
} from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { useNavigate } from '@/lib/router';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Dialog, DialogContent, DialogDescription, DialogTitle,
} from '@/components/ui/dialog';
import { useSignIn } from '@/components/Auth/SignInProvider';
import UserContext from '@/components/UserContextComponent';
import { createSchedule } from '@/lib/account-data';
import type { TripDay } from '@/lib/blog-meta';

function ApplyDialog({
  title: initialTitle, tripDays, open, onOpenChange,
}: {
  title: string; tripDays: TripDay[]; open: boolean; onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  const user = useContext(UserContext);
  const navigate = useNavigate();
  const [title, setTitle] = useState(initialTitle);
  const [start, setStart] = useState<Date | undefined>(() => addDays(new Date(), 30));
  const [saving, setSaving] = useState(false);
  const today = new Date();

  async function create() {
    if (!start || !user.uid || !title.trim()) return;
    setSaving(true);
    const id = await createSchedule({
      uid: user.uid,
      title: title.trim(),
      embarkDate: format(start, 'yyyy-MM-dd'),
      endDate: format(addDays(start, tripDays.length - 1), 'yyyy-MM-dd'),
      tripDays,
    });
    toast.success(t('guides.created'));
    navigate({ pathname: '/schedule', search: `?id=${id}&edit=1` });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[420px]">
        <DialogTitle>{t('guides.applyTitle', { title: initialTitle })}</DialogTitle>
        <DialogDescription>{t('guides.applyBody', { days: tripDays.length })}</DialogDescription>
        <label htmlFor="apply-title" className="mt-[14px] block text-[13px] font-semibold text-muted-foreground">
          {t('newTrip.name')}
        </label>
        <input
          id="apply-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="mt-[6px] h-[42px] w-full rounded-[12px] border border-solid border-input bg-background px-[12px] text-[15px] text-foreground outline-none focus:border-primary"
        />
        <p className="m-0 mt-[14px] text-[13px] font-semibold text-muted-foreground">{t('guides.startDate')}</p>
        <div className="mt-[8px] flex justify-center rounded-[16px] bg-background p-[8px]">
          <Calendar
            mode="single"
            selected={start}
            onSelect={setStart}
            disabled={{ before: today }}
            defaultMonth={start ?? today}
          />
        </div>
        {start && (
          <p className="m-0 mt-[10px] text-center text-[14px] font-semibold text-foreground">
            {`${format(start, 'yyyy/MM/dd')} – ${format(addDays(start, tripDays.length - 1), 'MM/dd')}`}
          </p>
        )}
        <Button variant="holo" size="lg" className="mt-[16px] w-full" disabled={!start || !title.trim() || saving} onClick={() => create()}>
          {saving ? <Loader2 className="animate-spin" /> : <CalendarDays />}
          {t('guides.create')}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

/** "Apply this route": creates a schedule from the article's @day / @stop lines. */
export default function ApplyGuideButton({
  title, tripDays, variant = 'card',
}: { title: string; tripDays: TripDay[]; variant?: 'card' | 'compact' | 'floating' }) {
  const user = useContext(UserContext);
  const { openSignIn } = useSignIn();
  const [open, setOpen] = useState(false);

  const start = () => (user.uid ? setOpen(true) : openSignIn());

  if (variant !== 'card') {
    return (
      <>
        <Button
          variant="holo"
          size="lg"
          onClick={start}
          className={variant === 'floating'
            ? 'fixed bottom-[20px] left-[16px] z-[40] h-[46px] rounded-full px-[18px] shadow-glow laptop:hidden'
            : 'w-full'}
        >
          <Route />
          套用到我的行程
        </Button>
        <ApplyDialog title={title} tripDays={tripDays} open={open} onOpenChange={setOpen} />
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={start}
        className="mb-[24px] flex w-full cursor-pointer items-center gap-[12px] rounded-[18px] border border-dashed border-primary/40 bg-primary/5 p-[14px] text-left text-foreground transition-colors hover:bg-primary/10"
      >
        <span className="flex size-[42px] shrink-0 items-center justify-center rounded-[12px] bg-holo text-white">
          <Route className="size-[20px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold">把這條路線套用到你的行程</span>
          <span className="block text-[13px] text-muted-foreground">{`選好出發日，一鍵建立 ${tripDays.length} 天行程`}</span>
        </span>
        <ChevronRight className="size-[18px] shrink-0 text-brand" />
      </button>
      <ApplyDialog title={title} tripDays={tripDays} open={open} onOpenChange={setOpen} />
    </>
  );
}
