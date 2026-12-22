import React, { useContext, useEffect, useState } from 'react';
import {
  arrayRemove, arrayUnion, collection, doc, getDocs, limit, query, updateDoc, where,
} from 'firebase/firestore';
import {
  ArrowUpRight, CalendarDays, Loader2, LogOut, MapPin, NotebookPen, Plane, Plus, Search, Trash2,
  UserPlus, X,
} from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { Link, useNavigate } from '@/lib/router';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { Button, buttonVariants } from '@/components/ui/button';
import Avatar from '@/components/ui/avatar';
import {
  Dialog, DialogContent, DialogDescription, DialogTitle,
} from '@/components/ui/dialog';
import AccountLayout from '../components/Account/AccountLayout';
import EmptyState from '../components/Account/EmptyState';
import UserContext from '../components/UserContextComponent';
import SQUARE_COVER from '../constants/schedule.square.cover';
import db from '../utils/firebase-init';
import {
  createArticleFromSchedule, formatDateRange, pickCover, useMembers, useMySchedules,
} from '../lib/account-data';
import type { Schedule, UserProfile } from '../types';

const placeCount = (schedule: Schedule) => schedule.trip_days
  .reduce((sum, day) => sum + day.places.length, 0);

function InviteDialog({ schedule, open, onOpenChange }: {
  schedule: Schedule; open: boolean; onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<{ id: string; profile: UserProfile } | null | undefined>();

  useEffect(() => {
    if (!open) { setEmail(''); setResult(undefined); }
  }, [open]);

  async function search() {
    if (!email.trim()) return;
    setSearching(true);
    const snap = await getDocs(query(collection(db, 'users'), where('email', '==', email.trim()), limit(1)));
    const found = snap.docs[0];
    setResult(found ? { id: found.id, profile: found.data() as UserProfile } : null);
    setSearching(false);
  }

  async function add() {
    if (!result) return;
    await updateDoc(doc(db, 'users', result.id), { owned_schedule_ids: arrayUnion(schedule.schedule_id) });
    await updateDoc(doc(db, 'schedules', schedule.schedule_id), { members: arrayUnion(result.id) });
    onOpenChange(false);
    toast.success(t('schedules.added'));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{t('schedules.inviteTitle')}</DialogTitle>
        <DialogDescription>{t('schedules.inviteBody')}</DialogDescription>
        <form
          className="mt-[18px] flex gap-[8px]"
          onSubmit={(e) => { e.preventDefault(); search(); }}
        >
          <input
            type="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setResult(undefined); }}
            placeholder="friend@example.com"
            className="h-[44px] min-w-0 flex-1 rounded-[12px] border border-solid border-input bg-background px-[14px] text-[15px] text-foreground outline-none focus:border-primary focus:shadow-glow"
          />
          <Button type="submit" variant="outline" disabled={searching}>
            {searching ? <Loader2 className="animate-spin" /> : <Search />}
            {t('schedules.search')}
          </Button>
        </form>
        {result && (
          <div className="mt-[16px] flex items-center gap-[12px] rounded-[16px] bg-muted p-[12px]">
            <Avatar src={result.profile.photo_url} name={result.profile.name || result.profile.email} decorative className="h-[44px] w-[44px]" />
            <p className="m-0 flex-1 text-[14px]">{t('schedules.found', { name: result.profile.name || result.profile.email })}</p>
            <Button variant="holo" size="sm" onClick={() => add()}>{t('schedules.addMember')}</Button>
          </div>
        )}
        {result === null && (
          <p className="m-0 mt-[14px] text-[14px] text-pink">{t('schedules.notFound')}</p>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ScheduleDetail({ schedule }: { schedule: Schedule }) {
  const { t } = useI18n();
  const user = useContext(UserContext);
  const navigate = useNavigate();
  const members = useMembers(schedule.schedule_id);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [writing, setWriting] = useState(false);
  const isOwner = schedule.schedule_creator_user_id === user.uid;

  /** Only the trip's creator can remove travel buddies; the account itself is kept. */
  async function removeMember(member: UserProfile) {
    await updateDoc(doc(db, 'schedules', schedule.schedule_id), { members: arrayRemove(member.user_id) });
    await updateDoc(doc(db, 'users', member.user_id), { owned_schedule_ids: arrayRemove(schedule.schedule_id) })
      .catch(() => {});
    toast.success(t('schedules.memberRemoved', { name: member.name || member.email }));
  }

  const [pendingRemoval, setPendingRemoval] = useState<UserProfile>();

  async function confirmRemoval() {
    if (!pendingRemoval) return;
    const member = pendingRemoval;
    setPendingRemoval(undefined);
    await removeMember(member);
  }

  async function writeArticle() {
    if (!user.uid) return;
    setWriting(true);
    const author = { uid: user.uid, displayName: user.displayName };
    navigate(await createArticleFromSchedule(author, schedule));
  }

  return (
    <div className="overflow-hidden rounded-[24px] bg-card shadow-card outline outline-border">
      <Link to={`/schedule?id=${schedule.schedule_id}`} className="group relative block h-[170px] overflow-hidden bg-holo [text-decoration:none]">
        <img src={pickCover(schedule.schedule_id, SQUARE_COVER)} alt="" className="absolute inset-[0] h-full w-full object-cover opacity-35 mix-blend-luminosity transition-transform duration-700 group-hover:scale-[1.05]" />
        <div className="absolute inset-[0] bg-gradient-to-t from-black/50 to-transparent" />
        <div className="absolute inset-x-[0] bottom-[0] p-[20px] text-white">
          <p className="m-0 flex items-center gap-[6px] text-[13px] font-medium text-white/85">
            <CalendarDays className="size-[14px]" />
            {formatDateRange(schedule.embark_date, schedule.end_date)}
          </p>
          <h2 className="m-0 mt-[4px] font-display text-[26px] font-bold [text-shadow:0_2px_10px_rgb(0_0_0/0.25)]">{schedule.title}</h2>
        </div>
      </Link>

      <div className="flex flex-col gap-[20px] p-[20px]">
        <div className="grid grid-cols-2 gap-[10px]">
          {[
            { icon: CalendarDays, label: t('common.days', { count: schedule.trip_days.length }) },
            { icon: MapPin, label: t('schedules.places', { count: placeCount(schedule) }) },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-[10px] rounded-[14px] bg-muted px-[14px] py-[12px] text-[14px] font-semibold">
              <Icon className="size-[17px] text-brand" />
              {label}
            </div>
          ))}
        </div>

        <div>
          <p className="m-0 mb-[10px] text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {t('schedules.members')}
          </p>
          <div className="flex flex-wrap items-center gap-[8px]">
            {members.map((member) => (
              <span key={member.user_id || member.email} title={member.name || member.email} className="group relative inline-flex">
                <Avatar
                  src={member.photo_url}
                  name={member.name || member.email}
                  className="h-[40px] w-[40px] ring-2 ring-card shadow-card"
                />
                {isOwner && member.user_id !== user.uid && (
                  <button
                    type="button"
                    aria-label={t('schedules.removeMember', { name: member.name || member.email })}
                    title={t('schedules.removeMember', { name: member.name || member.email })}
                    onClick={() => setPendingRemoval(member)}
                    className="absolute -right-[4px] -top-[4px] inline-flex h-[18px] w-[18px] items-center justify-center rounded-full border-0 bg-pink text-white cursor-pointer shadow-card pointer-fine:hidden pointer-fine:group-hover:inline-flex focus-visible:inline-flex"
                  >
                    <X className="size-[11px]" />
                  </button>
                )}
              </span>
            ))}
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="inline-flex h-[40px] items-center gap-[6px] rounded-full border border-dashed border-border bg-transparent px-[14px] text-[13px] font-semibold text-foreground cursor-pointer hover:border-primary hover:text-brand"
            >
              <UserPlus className="size-[15px]" />
              {t('schedules.invite')}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-[8px]">
          {schedule.trip_days.slice(0, 3).map((day, index) => (
            <div key={`day-${index + 1}`} className="flex items-start gap-[10px] text-[13px]">
              <span className="shrink-0 rounded-full bg-primary/12 px-[8px] py-[2px] font-semibold text-brand">
                {`D${index + 1}`}
              </span>
              <span className="line-clamp-1 text-muted-foreground">
                {day.places.map((p) => p.place_title).filter(Boolean).join(' → ') || '—'}
              </span>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-[10px]">
          <Link
            to={`/schedule?id=${schedule.schedule_id}`}
            className={cn(buttonVariants({ variant: 'holo' }), 'flex-1 [text-decoration:none]')}
          >
            <ArrowUpRight />
            {t('schedules.open')}
          </Link>
          <Button variant="outline" className="flex-1" disabled={writing} onClick={() => writeArticle()}>
            {writing ? <Loader2 className="animate-spin" /> : <NotebookPen />}
            {t('schedules.writeArticle')}
          </Button>
        </div>
      </div>
      <InviteDialog schedule={schedule} open={inviteOpen} onOpenChange={setInviteOpen} />
      <Dialog
        open={Boolean(pendingRemoval)}
        onOpenChange={(open) => {
          if (!open) setPendingRemoval(undefined);
        }}
      >
        <DialogContent className="w-[380px]">
          <DialogTitle>
            {t('schedules.removeMemberConfirm', { name: pendingRemoval?.name || pendingRemoval?.email || '' })}
          </DialogTitle>
          <DialogDescription>{t('schedules.removeMemberBody')}</DialogDescription>
          <div className="mt-[18px] flex justify-end gap-[8px]">
            <Button variant="outline" onClick={() => setPendingRemoval(undefined)}>{t('common.cancel')}</Button>
            <Button variant="holo" onClick={() => confirmRemoval()}>{t('schedules.removeMemberAction')}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Trips without a recorded creator stay deletable by whoever has them. */
const ownsTrip = (schedule: Schedule, uid?: string) => (
  !schedule.schedule_creator_user_id || schedule.schedule_creator_user_id === uid
);

function MySchedules() {
  const { t } = useI18n();
  const user = useContext(UserContext);
  const [schedules, setSchedules] = useMySchedules();
  const [selectedId, setSelectedId] = useState<string>();
  const [deleteTarget, setDeleteTarget] = useState<Schedule>();

  const selected = schedules?.find((s) => s.schedule_id === selectedId) ?? schedules?.[0];

  async function confirmDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.schedule_id;
    setDeleteTarget(undefined);
    setSchedules((list) => list?.filter((s) => s.schedule_id !== id));
    if (ownsTrip(deleteTarget, user.uid)) {
      await updateDoc(doc(db, 'schedules', id), { deleted: true });
      return;
    }
    // A travel buddy only leaves: the trip stays for its creator and everyone else.
    if (!user.uid) return;
    await updateDoc(doc(db, 'users', user.uid), { owned_schedule_ids: arrayRemove(id) });
    await updateDoc(doc(db, 'schedules', id), { members: arrayRemove(user.uid) }).catch(() => {});
    toast.success(t('schedules.left', { title: deleteTarget.title }));
  }

  const leaving = deleteTarget ? !ownsTrip(deleteTarget, user.uid) : false;

  const newTripButton = (
    <Link to="/choose-date" className={cn(buttonVariants({ variant: 'holo' }), '[text-decoration:none]')}>
      <Plus />
      {t('schedules.new')}
    </Link>
  );

  return (
    <AccountLayout title={t('schedules.title')} description={t('schedules.description')} actions={newTripButton}>
      {schedules === undefined && (
        <p className="flex items-center gap-[8px] text-muted-foreground">
          <Loader2 className="size-[16px] animate-spin" />
          {t('common.loading')}
        </p>
      )}
      {schedules?.length === 0 && (
        <EmptyState icon={Plane} title={t('schedules.empty')} body={t('schedules.emptyBody')} action={newTripButton} />
      )}
      {schedules && schedules.length > 0 && (
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-start gap-[20px] max-laptop:grid-cols-1">
          <div className="flex flex-col gap-[12px]">
            {schedules.map((schedule) => {
              const isSelected = schedule.schedule_id === selected?.schedule_id;
              return (
                <div
                  key={schedule.schedule_id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedId(schedule.schedule_id)}
                  onKeyDown={(e) => { if (e.key === 'Enter') setSelectedId(schedule.schedule_id); }}
                  className={cn(
                    `group relative flex items-center gap-[14px] rounded-[20px] p-[12px] cursor-pointer
                    transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring`,
                    isSelected
                      ? 'border-holo shadow-glow'
                      : 'bg-card shadow-card outline outline-border hover:-translate-y-[2px]',
                  )}
                >
                  <img
                    src={pickCover(schedule.schedule_id, SQUARE_COVER)}
                    alt=""
                    className="h-[76px] w-[76px] shrink-0 rounded-[16px] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="m-0 truncate text-[16px] font-semibold text-foreground">{schedule.title}</p>
                    <p className="m-0 mt-[4px] text-[13px] text-muted-foreground">
                      {formatDateRange(schedule.embark_date, schedule.end_date)}
                    </p>
                    <div className="mt-[8px] flex gap-[6px]">
                      <span className="rounded-full bg-primary/12 px-[8px] py-[2px] text-[12px] font-semibold text-brand">
                        {t('common.days', { count: schedule.trip_days.length })}
                      </span>
                      <span className="rounded-full bg-muted px-[8px] py-[2px] text-[12px] font-medium text-muted-foreground">
                        {t('schedules.places', { count: placeCount(schedule) })}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={ownsTrip(schedule, user.uid) ? t('common.delete') : t('schedules.leave')}
                    title={ownsTrip(schedule, user.uid) ? t('common.delete') : t('schedules.leave')}
                    onClick={(e) => { e.stopPropagation(); setDeleteTarget(schedule); }}
                    className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border-0 bg-transparent text-muted-foreground cursor-pointer opacity-60 transition-all hover:bg-pink hover:text-white group-hover:opacity-100"
                  >
                    {ownsTrip(schedule, user.uid)
                      ? <Trash2 className="size-[16px]" />
                      : <LogOut className="size-[16px]" />}
                  </button>
                </div>
              );
            })}
          </div>
          <div className="sticky top-[84px] max-laptop:static">
            {selected ? <ScheduleDetail key={selected.schedule_id} schedule={selected} /> : null}
          </div>
        </div>
      )}

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => { if (!open) setDeleteTarget(undefined); }}
      >
        <DialogContent>
          <DialogTitle>{leaving ? t('schedules.leaveTitle') : t('schedules.deleteTitle')}</DialogTitle>
          <DialogDescription>
            {t(leaving ? 'schedules.leaveBody' : 'schedules.deleteBody', { title: deleteTarget?.title ?? '' })}
          </DialogDescription>
          <div className="mt-[22px] flex justify-end gap-[10px]">
            <Button variant="outline" onClick={() => setDeleteTarget(undefined)}>{t('common.cancel')}</Button>
            <Button variant="destructive" onClick={() => confirmDelete()}>
              {leaving ? t('schedules.leave') : t('common.delete')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AccountLayout>
  );
}

export default MySchedules;
