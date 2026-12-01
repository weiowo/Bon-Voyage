import React, { useContext, useEffect, useState } from 'react';
import {
  arrayRemove, deleteDoc, doc, getDoc, updateDoc,
} from 'firebase/firestore';
import {
  Check, Loader2, NotebookPen, PenLine,
} from 'lucide-react';
import { Link, useNavigate } from '@/lib/router';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogTitle,
} from '@/components/ui/dialog';
import AccountLayout from '../components/Account/AccountLayout';
import EmptyState from '../components/Account/EmptyState';
import PageTabs from '../components/Account/PageTabs';
import StoryCard from '../components/Account/StoryCard';
import UserContext from '../components/UserContextComponent';
import ARTICLE_COVER from '../constants/article.cover';
import db from '../utils/firebase-init';
import {
  createArticleFromSchedule, formatDateRange, loadDocs, pickCover, useMySchedules,
} from '../lib/account-data';
import type { Article, UserProfile } from '../types';

type Tab = 'published' | 'draft';

/** Lets the user pick one of their trips to turn into a story draft. */
function PickScheduleDialog({ open, onOpenChange }: {
  open: boolean; onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  const user = useContext(UserContext);
  const navigate = useNavigate();
  const [schedules] = useMySchedules();
  const [pickedId, setPickedId] = useState<string>();
  const [creating, setCreating] = useState(false);
  const picked = schedules?.find((s) => s.schedule_id === pickedId);

  async function start() {
    if (!picked || !user.uid) return;
    setCreating(true);
    const author = { uid: user.uid, displayName: user.displayName };
    navigate(await createArticleFromSchedule(author, picked));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{t('articles.pickSchedule')}</DialogTitle>
        <DialogDescription>{t('articles.pickScheduleBody')}</DialogDescription>
        {schedules?.length === 0 ? (
          <div className="mt-[18px] flex flex-col items-start gap-[12px]">
            <p className="m-0 text-[14px] text-muted-foreground">{t('articles.noSchedules')}</p>
            <Link to="/choose-date" className={cn(buttonVariants({ variant: 'holo', size: 'sm' }), '[text-decoration:none]')}>
              {t('schedules.new')}
            </Link>
          </div>
        ) : (
          <div className="mt-[18px] flex max-h-[320px] flex-col gap-[8px] overflow-y-auto">
            {schedules?.map((schedule) => {
              const active = schedule.schedule_id === pickedId;
              return (
                <button
                  key={schedule.schedule_id}
                  type="button"
                  onClick={() => setPickedId(schedule.schedule_id)}
                  className={cn(
                    `flex items-center justify-between gap-[10px] rounded-[14px] border border-solid px-[14px]
                    py-[12px] text-left cursor-pointer transition-all`,
                    active ? 'border-primary bg-primary/10' : 'border-border bg-background hover:border-primary',
                  )}
                >
                  <span>
                    <span className="block font-semibold text-foreground">{schedule.title}</span>
                    <span className="block text-[12px] text-muted-foreground">
                      {formatDateRange(schedule.embark_date, schedule.end_date)}
                    </span>
                  </span>
                  {active && <Check className="size-[18px] text-brand" />}
                </button>
              );
            })}
          </div>
        )}
        {Boolean(schedules?.length) && (
          <div className="mt-[20px] flex justify-end">
            <Button variant="holo" disabled={!picked || creating} onClick={() => start()}>
              {creating ? <Loader2 className="animate-spin" /> : <PenLine />}
              {t('articles.start')}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function MyArticles() {
  const { t } = useI18n();
  const user = useContext(UserContext);
  const [articles, setArticles] = useState<Article[]>();
  const [tab, setTab] = useState<Tab>('published');
  const [deleteTarget, setDeleteTarget] = useState<Article>();
  const [pickOpen, setPickOpen] = useState(false);

  useEffect(() => {
    if (!user.uid) return undefined;
    let cancelled = false;
    (async () => {
      const profile = (await getDoc(doc(db, 'users', user.uid!))).data() as UserProfile | undefined;
      const list = await loadDocs<Article>('articles', profile?.owned_article_ids);
      if (!cancelled) setArticles(list);
    })();
    return () => { cancelled = true; };
  }, [user.uid]);

  async function confirmDelete() {
    if (!deleteTarget || !user.uid) return;
    const id = deleteTarget.article_id;
    setDeleteTarget(undefined);
    setArticles((list) => list?.filter((a) => a.article_id !== id));
    await updateDoc(doc(db, 'users', user.uid), { owned_article_ids: arrayRemove(id) });
    await deleteDoc(doc(db, 'articles', id));
  }

  const published = articles?.filter((a) => a.status === 'published') ?? [];
  const drafts = articles?.filter((a) => a.status !== 'published') ?? [];
  const shown = tab === 'published' ? published : drafts;

  const writeButton = (
    <Button variant="holo" onClick={() => setPickOpen(true)}>
      <PenLine />
      {t('articles.write')}
    </Button>
  );

  return (
    <AccountLayout title={t('articles.title')} description={t('articles.description')} actions={writeButton}>
      <PageTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'published', label: t('articles.published'), count: published.length },
          { value: 'draft', label: t('articles.drafts'), count: drafts.length },
        ]}
      />
      {articles === undefined && (
        <p className="flex items-center gap-[8px] text-muted-foreground">
          <Loader2 className="size-[16px] animate-spin" />
          {t('common.loading')}
        </p>
      )}
      {articles && shown.length === 0 && (
        <EmptyState icon={NotebookPen} title={t('articles.empty')} body={t('articles.emptyBody')} action={writeButton} />
      )}
      {shown.length > 0 && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-[18px]">
          {shown.map((article) => (
            <StoryCard
              key={article.article_id}
              to={article.status === 'published'
                ? `/article?art_id=${article.article_id}&sch_id=${article.schedule_id}`
                : `/edit?art_id=${article.article_id}&sch_id=${article.schedule_id}`}
              image={article.cover_img || pickCover(article.article_id, ARTICLE_COVER)}
              title={article.article_title}
              subtitle={article.summary || undefined}
              badge={article.status === 'published' ? undefined : t('articles.drafts')}
              onDelete={() => setDeleteTarget(article)}
              deleteLabel={t('common.delete')}
            />
          ))}
        </div>
      )}

      <PickScheduleDialog open={pickOpen} onOpenChange={setPickOpen} />
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => { if (!open) setDeleteTarget(undefined); }}
      >
        <DialogContent>
          <DialogTitle>{t('articles.deleteTitle')}</DialogTitle>
          <DialogDescription>{t('articles.deleteBody')}</DialogDescription>
          <div className="mt-[22px] flex justify-end gap-[10px]">
            <Button variant="outline" onClick={() => setDeleteTarget(undefined)}>{t('common.cancel')}</Button>
            <Button variant="destructive" onClick={() => confirmDelete()}>{t('common.delete')}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </AccountLayout>
  );
}

export default MyArticles;
