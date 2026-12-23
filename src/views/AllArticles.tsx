import React, {
  useEffect, useMemo, useRef, useState,
} from 'react';
import {
  collection, onSnapshot, query, where,
} from 'firebase/firestore';
import { CalendarDays, MapPin, Search } from 'lucide-react';
import { Link } from '@/lib/router';
import { useI18n } from '@/lib/i18n';
import Avatar from '@/components/ui/avatar';
import SiteHeader from '../components/Headers/SiteHeader';
import Footer from '../components/Footer';
import db from '../utils/firebase-init';
import ARTICLE_COVER from '../constants/article.cover';
import { loadDocs, pickCover } from '../lib/account-data';
import type { Article, UserProfile } from '../types';

const coverOf = (article: Article) => (
  article.cover_img || pickCover(article.article_id, ARTICLE_COVER)
);
const placeCount = (article: Article) => article.trip_days
  ?.reduce((sum, day) => sum + (day.places?.length ?? 0), 0) ?? 0;
const dateOf = (article: Article) => (article.time?.toDate ? article.time.toDate() : new Date(0));

const cardClass = `group block overflow-hidden bg-card text-left [text-decoration:none] shadow-card
  outline outline-border transition-all duration-300 hover:shadow-glow`;

function Byline({ article, author }: { article: Article; author?: UserProfile }) {
  return (
    <div className="flex items-center gap-[8px] text-[13px] text-muted-foreground">
      <Avatar
        src={author?.photo_url}
        name={author?.name || article.author}
        decorative
        className="h-[26px] w-[26px]"
      />
      <span className="font-semibold text-foreground">{author?.name || article.author || '—'}</span>
      <span>·</span>
      <span>{dateOf(article).toISOString().slice(0, 10)}</span>
    </div>
  );
}

/** All published stories: search, a featured story and a masonry grid. */
function AllArticlePage() {
  const { t } = useI18n();
  const [articles, setArticles] = useState<Article[]>();
  const [authors, setAuthors] = useState<Record<string, UserProfile>>({});
  const [keyword, setKeyword] = useState('');

  useEffect(() => onSnapshot(
    query(collection(db, 'articles'), where('status', '==', 'published')),
    (snap) => {
      const list = snap.docs.map((d) => d.data() as Article)
        .sort((a, b) => dateOf(b).getTime() - dateOf(a).getTime());
      setArticles(list);
    },
  ), []);

  // Load each author's profile once, for avatars and names.
  // Each author is requested once: signed-out visitors cannot read profiles,
  // and retrying the ones that came back empty would loop forever.
  const requestedAuthors = useRef(new Set<string>());
  useEffect(() => {
    const ids = [...new Set((articles ?? []).map((a) => a.article_creator_user_id))]
      .filter((id) => id && !requestedAuthors.current.has(id));
    if (ids.length === 0) return;
    ids.forEach((id) => requestedAuthors.current.add(id));
    loadDocs<UserProfile>('users', ids).then((profiles) => {
      if (profiles.length === 0) return;
      setAuthors((prev) => ({
        ...prev,
        ...Object.fromEntries(profiles.map((p) => [p.user_id, p])),
      }));
    });
  }, [articles]);

  const filtered = useMemo(() => {
    const k = keyword.trim().toLowerCase();
    if (!k) return articles ?? [];
    return (articles ?? []).filter((a) => (
      `${a.article_title} ${a.summary} ${a.author}`.toLowerCase().includes(k)
      || a.trip_days?.some((day) => day.places?.some(
        (p) => p.place_title?.toLowerCase().includes(k),
      ))
    ));
  }, [articles, keyword]);

  const [featured, ...rest] = filtered;

  return (
    <>
      <SiteHeader />
      <main className="min-h-[100vh] bg-holo-wash pt-[60px]">
        <section className="mx-auto w-[min(1180px,calc(100%-32px))] pt-[52px] text-center max-tablet:pt-[32px]">
          <p className="m-0 mx-auto w-fit text-[12px] font-semibold uppercase tracking-[0.22em] text-holo">
            {t('allArticles.eyebrow')}
          </p>
          <h1 className="m-0 mt-[10px] font-display text-[clamp(32px,4.4vw,52px)] font-bold tracking-[-0.02em] text-foreground">
            {t('allArticles.title')}
          </h1>
          <p className="m-0 mt-[10px] text-[16px] text-muted-foreground">{t('allArticles.subtitle')}</p>
          <div
            className={`mx-auto mt-[24px] flex h-[52px] w-[min(560px,100%)] items-center gap-[10px] rounded-full
              border border-solid border-border bg-card px-[20px] shadow-card focus-within:border-primary
              focus-within:shadow-glow`}
          >
            <Search className="size-[18px] text-muted-foreground" />
            <input
              value={keyword}
              aria-label={t('allArticles.search')}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={t('allArticles.search')}
              className="h-full min-w-0 flex-1 border-0 bg-transparent text-[16px] text-foreground outline-none"
            />
          </div>
        </section>

        <div className="mx-auto w-[min(1180px,calc(100%-32px))] pb-[20px] pt-[40px]">
          {featured && (
            <Link
              to={`/article?art_id=${featured.article_id}&sch_id=${featured.schedule_id}`}
              className={`${cardClass} mb-[28px] grid grid-cols-[1.3fr_1fr] rounded-[28px] max-tablet:grid-cols-1`}
            >
              <div className="relative min-h-[340px] overflow-hidden max-tablet:min-h-[240px]">
                <img
                  src={coverOf(featured)}
                  alt=""
                  className="absolute inset-[0] h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                />
              </div>
              <div className="flex flex-col justify-center gap-[14px] p-[32px] max-tablet:p-[22px]">
                <span className="w-fit rounded-full bg-holo px-[12px] py-[4px] text-[12px] font-bold text-white">
                  {t('allArticles.featured')}
                </span>
                <h2 className="m-0 font-display text-[30px] font-bold leading-[1.2] text-foreground max-tablet:text-[24px]">
                  {featured.article_title}
                </h2>
                <p className="m-0 line-clamp-4 text-[15px] leading-[1.8] text-muted-foreground">{featured.summary}</p>
                <Byline article={featured} author={authors[featured.article_creator_user_id]} />
              </div>
            </Link>
          )}

          <div className="columns-3 gap-[20px] max-laptop:columns-2 max-mobile-lg:columns-1">
            {rest.map((article, i) => (
              <Link
                key={article.article_id}
                to={`/article?art_id=${article.article_id}&sch_id=${article.schedule_id}`}
                className={`${cardClass} mb-[20px] break-inside-avoid rounded-[22px] hover:-translate-y-[3px]`}
              >
                {/* Alternate photo heights for a masonry rhythm. */}
                <div className={`${i % 3 === 0 ? 'aspect-[4/5]' : 'aspect-[4/3]'} overflow-hidden`}>
                  <img
                    src={coverOf(article)}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                  />
                </div>
                <div className="flex flex-col gap-[10px] p-[16px]">
                  <h3 className="m-0 text-[18px] font-bold leading-[1.35] text-foreground">{article.article_title}</h3>
                  {article.summary && (
                    <p className="m-0 line-clamp-3 text-[14px] leading-[1.7] text-muted-foreground">{article.summary}</p>
                  )}
                  <div className="flex gap-[6px] text-[12px] font-semibold">
                    <span className="inline-flex items-center gap-[4px] rounded-full bg-primary/12 px-[8px] py-[3px] text-brand">
                      <CalendarDays className="size-[12px]" />
                      {t('common.days', { count: article.trip_days?.length ?? 0 })}
                    </span>
                    <span className="inline-flex items-center gap-[4px] rounded-full bg-muted px-[8px] py-[3px] text-muted-foreground">
                      <MapPin className="size-[12px]" />
                      {t('schedules.places', { count: placeCount(article) })}
                    </span>
                  </div>
                  <Byline article={article} author={authors[article.article_creator_user_id]} />
                </div>
              </Link>
            ))}
          </div>

          {articles && filtered.length === 0 && (
            <p className="py-[60px] text-center text-[15px] text-muted-foreground">{t('allArticles.noResults')}</p>
          )}
        </div>
        <Footer />
      </main>
    </>
  );
}

export default AllArticlePage;
