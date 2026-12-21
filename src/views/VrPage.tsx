import React, {
  useCallback, useContext, useEffect, useRef, useState,
} from 'react';
import {
  arrayRemove, arrayUnion, doc, getDoc, setDoc, updateDoc,
} from 'firebase/firestore';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft, ChevronRight, ExternalLink, Heart, Maximize2, Move3d, Plus,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { useSignIn } from '@/components/Auth/SignInProvider';
import SiteHeader from '../components/Headers/SiteHeader';
import AddToScheduleDialog from '../components/Account/AddToScheduleDialog';
import UserContext from '../components/UserContextComponent';
import db from '../utils/firebase-init';
import vrPlaces from './vr-place-data';

type VrPlace = (typeof vrPlaces)[number];

const glassButton = `inline-flex h-[40px] items-center gap-[8px] rounded-full border border-solid
  border-white/30 bg-black/35 px-[16px] text-[14px] font-semibold text-white backdrop-blur-md
  cursor-pointer transition-colors hover:bg-black/55 [text-decoration:none] [&_svg]:size-[16px]`;

const sideArrow = `pointer-events-auto absolute top-1/2 z-[2] inline-flex size-[52px] -translate-y-1/2
  items-center justify-center rounded-full border border-solid border-white/30 bg-black/35 text-white
  backdrop-blur-md cursor-pointer transition-colors hover:bg-black/60 max-tablet:size-[42px]
  [&_svg]:size-[26px] max-tablet:[&_svg]:size-[22px]`;

/** Immersive 360° viewer: the Street View panorama fills the screen, arrows switch places. */
function VR() {
  const { t } = useI18n();
  const user = useContext(UserContext);
  const { openSignIn } = useSignIn();
  const [index, setIndex] = useState(0);
  const [liked, setLiked] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const place: VrPlace = vrPlaces[index];

  const go = useCallback((next: number) => {
    setIndex((next + vrPlaces.length) % vrPlaces.length);
    setLoaded(false);
  }, []);

  // Arrow keys switch places (unless typing somewhere).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea')) return;
      if (e.key === 'ArrowRight') go(index + 1);
      if (e.key === 'ArrowLeft') go(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index]);

  useEffect(() => {
    if (!user.uid) { setLiked(false); return; }
    getDoc(doc(db, 'users', user.uid)).then((snap) => {
      setLiked(Boolean(snap.data()?.loved_attraction_ids?.includes(place.place_id)));
    });
  }, [user.uid, place.place_id]);

  function requireLogin() {
    if (user.uid) return true;
    openSignIn();
    return false;
  }

  async function toggleFavorite() {
    if (!requireLogin() || !user.uid) return;
    const userRef = doc(db, 'users', user.uid);
    if (liked) {
      setLiked(false);
      await updateDoc(userRef, { loved_attraction_ids: arrayRemove(place.place_id) });
    } else {
      setLiked(true);
      await updateDoc(userRef, { loved_attraction_ids: arrayUnion(place.place_id) });
      await setDoc(doc(db, 'attractions', place.place_id), {
        place_id: place.place_id,
        place_title: place.place_title,
        place_address: place.place_address,
        place_url: place.cover_photo,
      });
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="min-h-[100vh] bg-holo-wash pt-[76px] pb-[40px]">
        {/* A 3:2 stage: as tall as the screen allows, at most 1.5x as wide. */}
        <div className="mx-auto w-[min(calc(100%-24px),calc(max(520px,100svh-150px)*1.5))] max-tablet:w-[calc(100%-24px)]">
          <div className="mb-[10px] flex items-baseline justify-between gap-[12px] text-left">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-[12px]">
              <h1 className="m-0 font-display text-[24px] font-bold tracking-[-0.02em] text-foreground max-tablet:text-[20px]">
                {t('vr.title')}
              </h1>
              <p className="m-0 text-[14px] text-muted-foreground max-tablet:hidden">{t('vr.subtitle')}</p>
            </div>
            <span className="font-display text-[15px] font-semibold tabular-nums text-muted-foreground">
              {`${index + 1} / ${vrPlaces.length}`}
            </span>
          </div>

          {/* Stage: the live panorama */}
          <div
            ref={stageRef}
            className="relative h-[max(520px,calc(100svh-150px))] overflow-hidden rounded-[28px] bg-[#0b0d12] shadow-card max-tablet:h-[calc(100svh-170px)] max-tablet:min-h-[420px] max-tablet:rounded-[20px]"
          >
            <img
              src={place.cover_photo}
              alt=""
              className={cn(
                'absolute inset-[0] h-full w-full object-cover blur-[2px] transition-opacity duration-700',
                loaded ? 'opacity-0' : 'opacity-60',
              )}
            />
            <iframe
              key={place.place_id}
              title={place.place_title}
              src={place.vr_embed_link}
              onLoad={() => setLoaded(true)}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className={cn(
                'absolute inset-[0] h-full w-full border-0 transition-opacity duration-700',
                loaded ? 'opacity-100' : 'opacity-0',
              )}
            />

            {/* Info overlay: only its buttons take clicks, so the panorama stays draggable. */}
            <div className="pointer-events-none absolute inset-x-[0] bottom-[0] bg-gradient-to-t from-black/75 via-black/30 to-transparent p-[24px] pt-[64px] text-left text-white max-tablet:p-[16px] max-tablet:pt-[48px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={place.place_id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35 }}
                >
                  <p className="m-0 text-[13px] font-semibold uppercase tracking-[0.18em] text-white/75">
                    {`${place.place_english_title} · ${place.place_country_title}`}
                  </p>
                  <h2 className="m-0 mt-[4px] font-display text-[36px] font-bold leading-[1.1] max-tablet:text-[26px]">{place.place_title}</h2>
                  <p className="m-0 mt-[6px] max-w-[640px] text-[16px] text-white/90 max-tablet:text-[14px]">{place.place_subtitle}</p>
                </motion.div>
              </AnimatePresence>
              <div className="pointer-events-auto mt-[16px] flex flex-wrap gap-[8px]">
                <button type="button" onClick={() => { if (requireLogin()) setAddOpen(true); }} className={cn(glassButton, 'border-transparent bg-holo hover:bg-holo hover:shadow-glow')}>
                  <Plus />
                  {t('vr.addToTrip')}
                </button>
                <button type="button" onClick={() => toggleFavorite()} aria-pressed={liked} className={glassButton}>
                  <Heart className={cn(liked && 'fill-[var(--holo-c)] text-[var(--holo-c)]')} />
                  {liked ? t('vr.saved') : t('vr.save')}
                </button>
                <button type="button" onClick={() => stageRef.current?.requestFullscreen?.()} className={glassButton}>
                  <Maximize2 />
                  {t('vr.fullscreen')}
                </button>
                <a href={place.vr_link} target="_blank" rel="noopener noreferrer" className={glassButton}>
                  <ExternalLink />
                  {t('vr.openMaps')}
                </a>
              </div>
            </div>

            <button type="button" aria-label={t('vr.prev')} onClick={() => go(index - 1)} className={cn(sideArrow, 'left-[16px] max-tablet:left-[10px]')}>
              <ChevronLeft />
            </button>
            <button type="button" aria-label={t('vr.next')} onClick={() => go(index + 1)} className={cn(sideArrow, 'right-[16px] max-tablet:right-[10px]')}>
              <ChevronRight />
            </button>

            <div className="pointer-events-none absolute right-[16px] top-[16px] inline-flex items-center gap-[6px] rounded-full bg-black/40 px-[12px] py-[6px] text-[12px] font-semibold text-white backdrop-blur-md">
              <Move3d className="size-[15px]" />
              {t('vr.hint')}
            </div>
          </div>

          <p className="m-0 mt-[20px] max-w-[860px] text-left text-[15px] leading-[1.9] text-muted-foreground">
            {place.place_description}
          </p>
        </div>
      </main>

      <AddToScheduleDialog
        place={{
          name: place.place_title,
          formatted_address: place.place_address,
          place_id: place.place_id,
        }}
        open={addOpen}
        onOpenChange={setAddOpen}
      />
    </>
  );
}

export default VR;
