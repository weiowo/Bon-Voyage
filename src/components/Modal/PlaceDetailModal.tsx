import React, { useEffect, useState } from 'react';
import {
  BookOpen, Clock, ExternalLink, Globe as GlobeIcon, Heart, Loader2, MapPin, Phone, Plus, Star,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import type { PlaceDetails } from '@/lib/place-details';
import PLACE_PHOTO from '../../constants/place.photo';

interface PlaceDetailModalProps {
  active: boolean;
  /** Shows a spinner while undefined. */
  place: PlaceDetails | undefined;
  liked: boolean;
  onAddToSchedule: () => void;
  onToggleFavorite: (placeId: string | undefined) => void;
  onClose: () => void;
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <Star
          key={i}
          className={cn('size-[14px]', rating >= i + 0.75 ? 'fill-[#f5a524] text-[#f5a524]' : 'text-muted-foreground/50')}
        />
      ))}
    </span>
  );
}

/** Rich place card: photos, rating, hours, contact, Wikipedia intro and reviews. */
function PlaceDetailModal({
  active, place, liked, onAddToSchedule, onToggleFavorite, onClose,
}: PlaceDetailModalProps) {
  const { t } = useI18n();
  const [photoIndex, setPhotoIndex] = useState(0);
  const [showHours, setShowHours] = useState(false);
  useEffect(() => { setPhotoIndex(0); setShowHours(false); }, [place?.place_id]);

  const photos = place?.photo_urls?.length ? place.photo_urls : PLACE_PHOTO.slice(0, 1);
  const todayHours = place?.weekday_text?.[(new Date().getDay() + 6) % 7];

  return (
    <Dialog open={active} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="w-[680px] p-0">
        {!place ? (
          <div className="flex h-[320px] items-center justify-center">
            <DialogTitle className="sr-only">{t('common.loading')}</DialogTitle>
            <Loader2 className="size-[28px] animate-spin text-brand" />
          </div>
        ) : (
          <>
            {/* Photos */}
            <div className="relative h-[260px] overflow-hidden rounded-t-[22px] bg-muted max-tablet:h-[200px]">
              <img src={photos[photoIndex]} alt={place.name} className="h-full w-full object-cover" />
              {photos.length > 1 && (
                <div className="absolute bottom-[12px] left-[12px] flex gap-[6px]">
                  {photos.map((src, i) => (
                    <button
                      key={src}
                      type="button"
                      aria-label={`${i + 1}`}
                      onClick={() => setPhotoIndex(i)}
                      className={cn(
                        'h-[44px] w-[44px] overflow-hidden rounded-[10px] border-2 border-solid p-0 cursor-pointer',
                        i === photoIndex ? 'border-white' : 'border-transparent opacity-75',
                      )}
                    >
                      <img src={src} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-[16px] p-[24px] max-tablet:p-[18px]">
              <div>
                <DialogTitle className="text-[24px]">{place.name}</DialogTitle>
                {place.rating !== undefined && (
                  <p className="m-0 mt-[6px] flex items-center gap-[6px] text-[14px] text-muted-foreground">
                    <span className="font-bold text-foreground">{place.rating.toFixed(1)}</span>
                    <Stars rating={place.rating} />
                    {place.user_ratings_total !== undefined && `(${place.user_ratings_total.toLocaleString()})`}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-[8px] text-[14px] text-foreground">
                {place.formatted_address && (
                  <p className="m-0 flex gap-[8px]">
                    <MapPin className="mt-[2px] size-[16px] shrink-0 text-brand" />
                    {place.formatted_address}
                  </p>
                )}
                {todayHours && (
                  <div className="flex gap-[8px]">
                    <Clock className="mt-[2px] size-[16px] shrink-0 text-brand" />
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowHours((v) => !v)}
                        className="border-0 bg-transparent p-0 text-left text-[14px] text-foreground cursor-pointer hover:text-brand"
                      >
                        {todayHours}
                      </button>
                      {showHours && (
                        <ul className="m-0 mt-[4px] list-none p-0 text-[13px] leading-[1.7] text-muted-foreground">
                          {place.weekday_text?.map((line) => <li key={line}>{line}</li>)}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
                {place.formatted_phone_number && (
                  <p className="m-0 flex gap-[8px]">
                    <Phone className="mt-[2px] size-[16px] shrink-0 text-brand" />
                    <a href={`tel:${place.formatted_phone_number}`} className="text-foreground [text-decoration:none] hover:text-brand">
                      {place.formatted_phone_number}
                    </a>
                  </p>
                )}
                {place.website && (
                  <p className="m-0 flex min-w-0 gap-[8px]">
                    <GlobeIcon className="mt-[2px] size-[16px] shrink-0 text-brand" />
                    <a href={place.website} target="_blank" rel="noopener noreferrer" className="truncate text-foreground [text-decoration:none] hover:text-brand">
                      {place.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
                    </a>
                  </p>
                )}
              </div>

              {place.wiki && (
                <section className="rounded-[18px] bg-muted p-[16px]">
                  <p className="m-0 mb-[6px] flex items-center gap-[6px] text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    <BookOpen className="size-[14px]" />
                    {t('place.about')}
                  </p>
                  <p className="m-0 line-clamp-6 text-[14px] leading-[1.8] text-foreground">{place.wiki.extract}</p>
                  <a
                    href={place.wiki.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-[6px] inline-flex items-center gap-[4px] text-[12px] font-semibold text-brand [text-decoration:none]"
                  >
                    {t('place.wikiSource', { title: place.wiki.title })}
                    <ExternalLink className="size-[12px]" />
                  </a>
                </section>
              )}

              {Boolean(place.top_reviews?.length) && (
                <section>
                  <p className="m-0 mb-[8px] text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    {t('place.reviews')}
                  </p>
                  <div className="flex flex-col gap-[8px]">
                    {place.top_reviews?.map((review) => (
                      <blockquote key={`${review.author}-${review.when}`} className="m-0 rounded-[14px] border border-solid border-border p-[12px]">
                        <p className="m-0 line-clamp-3 text-[14px] leading-[1.7] text-foreground">{review.text}</p>
                        <footer className="mt-[6px] flex items-center gap-[6px] text-[12px] text-muted-foreground">
                          <Stars rating={review.rating} />
                          {`${review.author} · ${review.when}`}
                        </footer>
                      </blockquote>
                    ))}
                  </div>
                </section>
              )}

              <div className="flex flex-wrap gap-[10px] pt-[4px]">
                <Button variant="holo" className="flex-1" onClick={onAddToSchedule}>
                  <Plus />
                  {t('vr.addToTrip')}
                </Button>
                <Button variant="outline" aria-pressed={liked} onClick={() => onToggleFavorite(place.place_id)}>
                  <Heart className={cn(liked && 'fill-[var(--holo-c)] text-[var(--holo-c)]')} />
                  {liked ? t('vr.saved') : t('vr.save')}
                </Button>
                {place.url && (
                  <a
                    href={place.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-[40px] items-center gap-[8px] rounded-[12px] border border-solid border-border px-[14px] text-[14px] font-semibold text-foreground [text-decoration:none] hover:bg-muted"
                  >
                    <ExternalLink className="size-[16px]" />
                    Google Maps
                  </a>
                )}
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default PlaceDetailModal;
