import
{
  doc, getDoc, updateDoc, arrayRemove, arrayUnion,
} from 'firebase/firestore';
import { useLocation, useNavigate } from '@/lib/router';
import React, { useEffect, useState, useContext } from 'react';
import {
  CalendarDays, Heart, MapPin, UserRound,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useImmer } from 'use-immer';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import HeaderComponent from '../components/Headers/Header';
import db from '../utils/firebase-init';
import UserContext from '../components/UserContextComponent';
import type { Article, UserProfile } from '../types';

const defaultCover = '/images/schedule_cover_rec3.webp';

/** Scrolls an article section into view below the fixed header. */
function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function ShowArticle() {
  const [shownArticle, updateShownArticle] = useImmer<Article | undefined>(undefined);
  const [liked, setLiked] = useState(false);
  const { t } = useI18n();
  const user = useContext(UserContext);
  const navigate = useNavigate();
  const { search } = useLocation();
  const currentArticleId = new URLSearchParams(search).get('art_id');

  useEffect(() => {
    if (!currentArticleId) return;
    const articleId = currentArticleId;
    async function getCertainArticle() {
      const docRef = doc(db, 'articles', articleId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        updateShownArticle(docSnap.data() as Article);
      }
    }
    getCertainArticle();
  }, [currentArticleId, updateShownArticle]);

  useEffect(() => {
    if (!user.uid || !currentArticleId) { return; }
    const userId = user.uid;
    const articleId = currentArticleId;
    async function checkLikeOrNot() {
      const userArticlesArray = doc(db, 'users', userId);
      const docSnap = await getDoc(userArticlesArray);
      const profile = docSnap.data() as UserProfile | undefined;
      if (profile?.loved_article_ids?.includes(articleId)) {
        setLiked(true);
      }
    }
    checkLikeOrNot();
  }, [currentArticleId, user.uid]);

  async function handleFavorite() {
    if (!user.uid) {
      Swal.fire({
        title: '請先登入唷！',
        text: '您即將被導引至登入頁面~',
        icon: 'warning',
      });
      navigate({ pathname: '/profile' });
    } else {
      const userArticlesArray = doc(db, 'users', user.uid);
      if (liked) {
        setLiked(false);
        await updateDoc(userArticlesArray, {
          loved_article_ids: arrayRemove(currentArticleId),
        });
      } else if (!liked) {
        setLiked(true);
        await updateDoc(userArticlesArray, {
          loved_article_ids: arrayUnion(currentArticleId),
        });
      }
    }
  }

  const published = shownArticle?.time
    ? shownArticle.time.toDate().toISOString().split('T')[0]
    : '';

  return (
    <>
      <HeaderComponent />
      <article className="min-h-[100vh] bg-background pb-[80px]">
        {/* Cover with the title over it */}
        <header
          className="relative flex h-[min(62vh,560px)] min-h-[360px] items-end bg-holo-wash bg-cover bg-center"
          style={{ backgroundImage: `url(${shownArticle?.cover_img || defaultCover})` }}
        >
          <div className="absolute inset-[0] bg-gradient-to-t from-[var(--background)] via-black/30 to-black/40" />
          <div className="relative mx-auto w-[min(1100px,calc(100%-32px))] pb-[36px] text-left">
            <h1 className="m-0 max-w-[820px] font-display text-[clamp(30px,4.6vw,52px)] font-bold leading-[1.15] tracking-[-0.02em] text-foreground [text-shadow:0_2px_24px_var(--background)]">
              {shownArticle?.article_title}
            </h1>
            <div className="mt-[14px] flex flex-wrap items-center gap-[10px] text-[14px] font-medium text-foreground">
              {shownArticle?.author && (
                <span className="inline-flex items-center gap-[6px] rounded-full bg-glass px-[12px] py-[5px] backdrop-blur-md">
                  <UserRound className="size-[15px] text-brand" />
                  {shownArticle.author}
                </span>
              )}
              {published && (
                <span className="inline-flex items-center gap-[6px] rounded-full bg-glass px-[12px] py-[5px] backdrop-blur-md">
                  <CalendarDays className="size-[15px] text-brand" />
                  {published}
                </span>
              )}
              <button
                type="button"
                onClick={() => handleFavorite()}
                aria-pressed={liked}
                className={cn(
                  'inline-flex items-center gap-[6px] rounded-full border-0 px-[14px] py-[6px] text-[14px] font-semibold cursor-pointer transition-all',
                  liked ? 'bg-holo text-white shadow-glow' : 'bg-glass text-foreground backdrop-blur-md hover:shadow-glow',
                )}
              >
                <Heart className={cn('size-[15px]', liked && 'fill-current')} />
                {liked ? t('article.saved') : t('article.save')}
              </button>
            </div>
          </div>
        </header>

        <div className="mx-auto mt-[28px] grid w-[min(1100px,calc(100%-32px))] grid-cols-[minmax(0,1fr)_260px] gap-[48px] max-laptop:grid-cols-1">
          <div className="min-w-0 text-left">
            {shownArticle?.summary && (
              <p className="m-0 mb-[32px] border-l-[3px] border-solid border-y-0 border-r-0 border-primary pl-[18px] text-[18px] leading-[1.8] text-foreground">
                {shownArticle.summary}
              </p>
            )}
            {shownArticle?.trip_days?.map((dayItem, dayIndex) => (
              <section
                key={`day-${dayIndex + 1}`}
                id={`day-${dayIndex + 1}`}
                className="mb-[40px] scroll-mt-[90px]"
              >
                <h2 className="m-0 mb-[18px] inline-flex items-center gap-[10px] font-display text-[24px] font-bold text-foreground">
                  <span className="inline-flex h-[34px] min-w-[52px] items-center justify-center rounded-full bg-holo px-[12px] text-[14px] text-white">
                    {`Day ${dayIndex + 1}`}
                  </span>
                </h2>
                <div className="flex flex-col gap-[28px]">
                  {dayItem?.places?.map((placeItem, placeIndex) => (
                    <div
                      key={`place-${dayIndex + 1}-${placeIndex + 1}`}
                      id={`place-${dayIndex + 1}-${placeIndex + 1}`}
                      className="scroll-mt-[90px]"
                    >
                      <h3 className="m-0 flex items-center gap-[8px] text-[20px] font-bold text-foreground">
                        <MapPin className="size-[18px] shrink-0 text-accent" />
                        {placeItem?.place_title}
                      </h3>
                      {placeItem?.place_imgs?.length > 0 && (
                        <div
                          className={cn(
                            'mt-[14px] grid gap-[10px]',
                            placeItem.place_imgs.length === 1 ? 'grid-cols-1' : 'grid-cols-2',
                          )}
                        >
                          {placeItem.place_imgs.map((img) => (
                            <img
                              key={img}
                              src={img}
                              alt={placeItem.place_title}
                              loading="lazy"
                              className="aspect-[4/3] w-full rounded-[18px] object-cover shadow-card"
                            />
                          ))}
                        </div>
                      )}
                      {placeItem?.place_description && (
                        <p className="m-0 mt-[12px] whitespace-pre-line text-[16px] leading-[1.85] text-foreground">
                          {placeItem.place_description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>

          {/* Itinerary table of contents; stays in view while the page scrolls. */}
          <nav className="sticky top-[84px] h-fit max-h-[calc(100vh-110px)] overflow-y-auto rounded-[20px] bg-card p-[18px] text-left shadow-card outline outline-border max-laptop:hidden">
            <p className="m-0 mb-[12px] text-[12px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Itinerary
            </p>
            {shownArticle?.trip_days?.map((dayItem, dayIndex) => (
              <div key={`toc-${dayIndex + 1}`} className="mb-[14px]">
                <button
                  type="button"
                  onClick={() => scrollToSection(`day-${dayIndex + 1}`)}
                  className="border-0 bg-transparent p-0 text-[14px] font-bold text-brand cursor-pointer"
                >
                  {`Day ${dayIndex + 1}`}
                </button>
                <ol className="m-0 mt-[6px] list-none border-l-[2px] border-solid border-y-0 border-r-0 border-border p-0 pl-[12px]">
                  {dayItem?.places?.map((placeItem, placeIndex) => (
                    <li key={`toc-${dayIndex + 1}-${placeIndex + 1}`}>
                      <button
                        type="button"
                        onClick={() => scrollToSection(`place-${dayIndex + 1}-${placeIndex + 1}`)}
                        className="w-full truncate border-0 bg-transparent py-[4px] text-left text-[14px] text-muted-foreground cursor-pointer hover:text-foreground"
                      >
                        {placeItem.place_title || '—'}
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </nav>
        </div>
      </article>
    </>
  );
}

export default ShowArticle;
