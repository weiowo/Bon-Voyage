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
import Swal from 'sweetalert2';
import { useNavigate } from '@/lib/router';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import SiteHeader from '../components/Headers/SiteHeader';
import AddToScheduleDialog from '../components/Account/AddToScheduleDialog';
import UserContext from '../components/UserContextComponent';
import db from '../utils/firebase-init';
import vrPlaces from './vr-place-data';

type VrPlace = (typeof vrPlaces)[number];

const glassButton = `inline-flex h-[40px] items-center gap-[8px] rounded-full border border-solid
  border-white/30 bg-black/35 px-[16px] text-[14px] font-semibold text-white backdrop-blur-md
  cursor-pointer transition-colors hover:bg-black/55 [text-decoration:none] [&_svg]:size-[16px]`;

/** Immersive 360° viewer: the Street View panorama fills the stage, places below. */
function VR() {
  const { t } = useI18n();
  const user = useContext(UserContext);
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [liked, setLiked] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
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

  // Keep the active thumbnail in view.
  useEffect(() => {
    // Scroll only the strip; scrollIntoView would also scroll the page.
    const strip = stripRef.current;
    const thumb = strip?.querySelector<HTMLElement>(`[data-index="${index}"]`);
    if (strip && thumb) {
      const left = thumb.offsetLeft - strip.clientWidth / 2 + thumb.clientWidth / 2;
      strip.scrollTo({ left, behavior: 'smooth' });
    }
  }, [index]);

  useEffect(() => {
    if (!user.uid) { setLiked(false); return; }
    getDoc(doc(db, 'users', user.uid)).then((snap) => {
      setLiked(Boolean(snap.data()?.loved_attraction_ids?.includes(place.place_id)));
    });
  }, [user.uid, place.place_id]);

  function requireLogin() {
    if (user.uid) return true;
    Swal.fire({ title: t('common.loginFirst'), text: t('common.loginRedirect'), icon: 'warning' });
    navigate({ pathname: '/profile' });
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
        <div className="mx-auto w-[min(1320px,calc(100%-32px))]">
          <div className="mb-[16px] flex flex-wrap items-end justify-between gap-[12px] text-left">
            <div>
              <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.22em] text-holo w-fit">{t('vr.eyebrow')}</p>
              <h1 className="m-0 mt-[6px] font-display text-[32px] font-bold tracking-[-0.02em] text-foreground max-tablet:text-[24px]">
                {t('vr.title')}
              </h1>
              <p className="m-0 mt-[4px] text-[15px] text-muted-foreground">{t('vr.subtitle')}</p>
            </div>
            <div className="flex gap-[8px]">
              <Button variant="outline" size="icon" aria-label={t('vr.prev')} onClick={() => go(index - 1)}>
                <ChevronLeft />
              </Button>
              <Button variant="outline" size="icon" aria-label={t('vr.next')} onClick={() => go(index + 1)}>
                <ChevronRight />
              </Button>
            </div>
          </div>

          {/* Stage: the live panorama */}
          <div
            ref={stageRef}
            className="relative h-[min(68vh,720px)] min-h-[380px] overflow-hidden rounded-[28px] bg-[#0b0d12] shadow-card max-tablet:h-[58vh]"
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
            <div className="pointer-events-none absolute inset-x-[0] bottom-[0] bg-gradient-to-t from-black/75 via-black/30 to-transparent p-[24px] pt-[80px] text-left text-white max-tablet:p-[16px] max-tablet:pt-[60px]">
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
                  <h2 className="m-0 mt-[4px] font-display text-[40px] font-bold leading-[1.1] max-tablet:text-[28px]">{place.place_title}</h2>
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

            <div className="pointer-events-none absolute right-[16px] top-[16px] inline-flex items-center gap-[6px] rounded-full bg-black/40 px-[12px] py-[6px] text-[12px] font-semibold text-white backdrop-blur-md">
              <Move3d className="size-[15px]" />
              {t('vr.hint')}
            </div>
          </div>

          {/* Destination strip */}
          <div ref={stripRef} className="relative mt-[16px] flex gap-[12px] overflow-x-auto pb-[6px] [scrollbar-width:thin]">
            {vrPlaces.map((item, i) => (
              <button
                key={item.place_id}
                type="button"
                data-index={i}
                onClick={() => go(i)}
                aria-current={i === index}
                className={cn(
                  'group relative h-[104px] w-[168px] shrink-0 overflow-hidden rounded-[18px] border-0 p-0 cursor-pointer transition-all',
                  i === index ? 'ring-[3px] ring-primary shadow-glow' : 'opacity-75 hover:opacity-100',
                )}
              >
                <img src={item.cover_photo} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.08]" />
                <span className="absolute inset-[0] bg-gradient-to-t from-black/70 to-transparent" />
                <span className="absolute bottom-[8px] left-[10px] right-[10px] text-left text-white">
                  <span className="block truncate text-[14px] font-bold">{item.place_title}</span>
                  <span className="block truncate text-[11px] text-white/75">{item.place_country_title}</span>
                </span>
              </button>
            ))}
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
