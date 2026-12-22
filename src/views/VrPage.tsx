import React, {
  useCallback, useContext, useEffect, useRef, useState,
} from 'react';
import {
  arrayRemove, arrayUnion, doc, getDoc, setDoc, updateDoc,
} from 'firebase/firestore';
import { Swiper, SwiperSlide } from 'swiper/react';
import { EffectCoverflow, Keyboard, Navigation } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/effect-coverflow';
import 'swiper/css/navigation';
import {
  ExternalLink, Heart, MapPin, Maximize2, Move3d, Plus,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { useSignIn } from '@/components/Auth/SignInProvider';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogTitle,
} from '@/components/ui/dialog';
import SiteHeader from '../components/Headers/SiteHeader';
import AddToScheduleDialog from '../components/Account/AddToScheduleDialog';
import UserContext from '../components/UserContextComponent';
import db from '../utils/firebase-init';
import vrPlaces from './vr-place-data';

type VrPlace = (typeof vrPlaces)[number];

/** Swipe through places in a coverflow; tap one to open its 360° view beside the story. */
function VR() {
  const { t } = useI18n();
  const user = useContext(UserContext);
  const { openSignIn } = useSignIn();
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [liked, setLiked] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const viewRef = useRef<HTMLDivElement>(null);
  const place: VrPlace = vrPlaces[index];

  const show = useCallback((i: number) => {
    setIndex(i);
    setLoaded(false);
    setOpen(true);
  }, []);

  useEffect(() => {
    if (!user.uid || !open) { setLiked(false); return; }
    getDoc(doc(db, 'users', user.uid)).then((snap) => {
      setLiked(Boolean(snap.data()?.loved_attraction_ids?.includes(place.place_id)));
    });
  }, [user.uid, place.place_id, open]);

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
      <main className="flex min-h-[100svh] flex-col overflow-hidden bg-holo-wash pt-[96px] pb-[48px] max-tablet:pt-[84px]">
        <div className="mx-auto w-[min(1320px,calc(100%-32px))] text-center">
          <p className="m-0 mx-auto w-fit text-[12px] font-semibold uppercase tracking-[0.22em] text-holo">{t('vr.eyebrow')}</p>
          <h1 className="m-0 mt-[8px] font-display text-[34px] font-bold tracking-[-0.02em] text-foreground max-tablet:text-[26px]">
            {t('vr.title')}
          </h1>
          <p className="m-0 mt-[6px] text-[15px] text-muted-foreground">{t('vr.pick')}</p>
        </div>

        <Swiper
          modules={[EffectCoverflow, Navigation, Keyboard]}
          effect="coverflow"
          centeredSlides
          slidesPerView="auto"
          loop
          navigation
          keyboard={{ enabled: true }}
          coverflowEffect={{
            rotate: 40, stretch: 0, depth: 120, modifier: 1, slideShadows: false,
          }}
          className="vr-swiper mt-[36px] w-full !py-[16px] max-tablet:mt-[24px]"
        >
          {vrPlaces.map((item, i) => (
            <SwiperSlide key={item.place_id} className="!h-[440px] !w-[320px] max-tablet:!h-[min(60svh,440px)] max-tablet:!w-[74vw]">
              <button
                type="button"
                onClick={() => show(i)}
                className="group relative block h-full w-full overflow-hidden rounded-[24px] border-0 p-0 text-left shadow-card cursor-pointer"
              >
                <img src={item.cover_photo} alt="" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]" />
                <span className="absolute inset-[0] bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                <span className="absolute right-[14px] top-[14px] inline-flex items-center gap-[6px] rounded-full bg-black/40 px-[10px] py-[5px] text-[12px] font-semibold text-white backdrop-blur-md">
                  <Move3d className="size-[14px]" />
                  360°
                </span>
                <span className="absolute inset-x-[18px] bottom-[18px] text-white">
                  <span className="block text-[12px] font-semibold uppercase tracking-[0.16em] text-white/75">
                    {`${item.place_english_title} · ${item.place_country_title}`}
                  </span>
                  <span className="mt-[4px] block font-display text-[28px] font-bold leading-[1.15]">{item.place_title}</span>
                  <span className="mt-[4px] block text-[14px] text-white/85">{item.place_subtitle}</span>
                </span>
              </button>
            </SwiperSlide>
          ))}
        </Swiper>
      </main>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex [&>button:last-child]:z-[3] [&>button:last-child]:bg-black/50 [&>button:last-child]:text-white [&>button:last-child]:backdrop-blur-md [&>button:last-child]:hover:bg-black/70 [&>button:last-child]:hover:text-white h-[min(86vh,760px)] w-[min(1240px,calc(100vw-48px))] max-w-none max-h-none overflow-hidden p-0 max-laptop:h-[calc(100svh-32px)] max-laptop:w-[calc(100vw-24px)] max-laptop:flex-col-reverse max-laptop:overflow-y-auto">
          {/* Story */}
          <div className="flex w-[38%] shrink-0 flex-col overflow-y-auto p-[32px] max-laptop:w-full max-laptop:overflow-visible max-laptop:p-[20px]">
            <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.18em] text-holo w-fit">
              {`${place.place_english_title} · ${place.place_country_title}`}
            </p>
            <DialogTitle className="mt-[8px] text-[30px] leading-[1.15] max-tablet:text-[24px]">{place.place_title}</DialogTitle>
            <DialogDescription className="mt-[6px] text-[16px] font-medium text-foreground/80">{place.place_subtitle}</DialogDescription>
            <p className="m-0 mt-[16px] text-[15px] leading-[1.9] text-muted-foreground">{place.place_description}</p>
            <p className="m-0 mt-[16px] flex items-start gap-[6px] text-[13px] text-muted-foreground">
              <MapPin className="mt-[3px] size-[14px] shrink-0" />
              {place.place_address}
            </p>
            <div className="mt-auto flex flex-wrap gap-[8px] pt-[24px]">
              <Button variant="holo" onClick={() => { if (requireLogin()) setAddOpen(true); }}>
                <Plus />
                {t('vr.addToTrip')}
              </Button>
              <Button variant="outline" onClick={() => toggleFavorite()} aria-pressed={liked}>
                <Heart className={cn(liked && 'fill-[var(--holo-c)] text-[var(--holo-c)]')} />
                {liked ? t('vr.saved') : t('vr.save')}
              </Button>
              <Button variant="outline" asChild>
                <a href={place.vr_link} target="_blank" rel="noopener noreferrer" className="[text-decoration:none]">
                  <ExternalLink />
                  {t('vr.openMaps')}
                </a>
              </Button>
            </div>
          </div>

          {/* 360° view */}
          <div ref={viewRef} className="relative min-w-0 flex-1 bg-[#0b0d12] max-laptop:min-h-[52svh] max-laptop:flex-none">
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
              referrerPolicy="no-referrer-when-downgrade"
              className={cn(
                'absolute inset-[0] h-full w-full border-0 transition-opacity duration-700',
                loaded ? 'opacity-100' : 'opacity-0',
              )}
            />
            <div className="pointer-events-none absolute bottom-[16px] left-[16px] flex flex-col items-start gap-[8px]">
              <span className="inline-flex items-center gap-[6px] rounded-full bg-black/45 px-[12px] py-[6px] text-[12px] font-semibold text-white backdrop-blur-md">
                <Move3d className="size-[15px]" />
                {t('vr.hint')}
              </span>
              <button
                type="button"
                onClick={() => viewRef.current?.requestFullscreen?.()}
                className="pointer-events-auto inline-flex h-[36px] items-center gap-[6px] rounded-full border border-solid border-white/30 bg-black/45 px-[14px] text-[13px] font-semibold text-white backdrop-blur-md cursor-pointer hover:bg-black/65 [&_svg]:size-[15px]"
              >
                <Maximize2 />
                {t('vr.fullscreen')}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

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
