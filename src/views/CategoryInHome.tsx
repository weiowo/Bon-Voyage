import React from 'react';
import { useNavigate } from '@/lib/router';
import { useI18n } from '@/lib/i18n';
import SectionHeading from '../components/Home/SectionHeading';
import type { LatLng } from '../types';

const DEFAULT_LAT_LNG: LatLng = { lat: 25.03746, lng: 121.564558 };

type CategoryId = 'camping' | 'arts' | 'family' | 'couple' | 'food' | 'shopping' | 'nightlife' | 'religion';

const CATEGORIES: { id: CategoryId; icon: string }[] = [
  { id: 'camping', icon: '/images/camp.webp' },
  { id: 'arts', icon: '/images/art-museum.webp' },
  { id: 'family', icon: '/images/family.webp' },
  { id: 'couple', icon: '/images/heart_pink.webp' },
  { id: 'food', icon: '/images/food.webp' },
  { id: 'shopping', icon: '/images/shopping.webp' },
  { id: 'nightlife', icon: '/images/nightlife.webp' },
  { id: 'religion', icon: '/images/religion.webp' },
];

interface CategoryAreaInHomeProps {
  currentLatLng?: LatLng;
}

/** Theme shortcuts; each searches around the visitor's current location. */
function CategoryAreaInHome({ currentLatLng = DEFAULT_LAT_LNG }: CategoryAreaInHomeProps) {
  const navigate = useNavigate();
  const { t } = useI18n();

  return (
    <section className="mx-auto w-[min(1180px,calc(100%-32px))] pt-[100px] max-tablet:pt-[70px]">
      <SectionHeading
        eyebrow={t('categories.eyebrow')}
        title={t('categories.title')}
        description={t('categories.description')}
      />
      <div className="grid grid-cols-4 gap-[14px] max-laptop:grid-cols-2">
        {CATEGORIES.map(({ id, icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => navigate({ pathname: '/category', search: `?lat=${currentLatLng.lat}&lng=${currentLatLng.lng}&category=${id}` })}
            className={`group flex items-center gap-[16px] rounded-[20px] border-0 bg-card p-[16px] text-left
              cursor-pointer shadow-card outline outline-border transition-all duration-200
              hover:-translate-y-[2px] hover:shadow-glow max-mobile:gap-[10px] max-mobile:p-[12px]`}
          >
            <img
              src={icon}
              alt=""
              className="h-[60px] w-[60px] shrink-0 transition-transform duration-300 group-hover:scale-[1.1] group-hover:-rotate-6 max-mobile:h-[44px] max-mobile:w-[44px]"
            />
            <span>
              <span className="block text-[16px] font-bold text-foreground max-mobile:text-[14px]">{t(`categories.${id}`)}</span>
              <span className="block text-[13px] text-muted-foreground">{t(`categories.${id}.sub`)}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

export default CategoryAreaInHome;
