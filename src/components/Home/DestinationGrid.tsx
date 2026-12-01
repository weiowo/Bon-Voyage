import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from '@/lib/router';
import { cn } from '@/lib/utils';
import { cityPageUrl } from '@/lib/geo/countries';
import { useI18n } from '@/lib/i18n';
import SectionHeading from './SectionHeading';

const DESTINATIONS = [
  {
    name: '京都', sub: 'Kyoto · Japan', image: '/images/kyoto.webp', lat: 35.011564, lng: 135.7681489, span: 'row-span-2',
  },
  {
    name: '台南', sub: 'Tainan · Taiwan', image: '/images/tainan.webp', lat: 22.9948212, lng: 120.1964522, span: 'col-span-2',
  },
  {
    name: '巴黎', sub: 'Paris · France', image: '/images/paris_2.webp', lat: 48.856614, lng: 2.3522219, span: 'row-span-2',
  },
  {
    name: '紐約', sub: 'New York · USA', image: '/images/newyork.webp', lat: 40.7127753, lng: -74.0059728, span: '',
  },
  {
    name: '阿姆斯特丹', sub: 'Amsterdam · Netherlands', image: '/images/amsterdam.webp', lat: 52.3675734, lng: 4.9041389, span: '',
  },
  {
    name: '巴塞隆納', sub: 'Barcelona · Spain', image: '/images/barcelona.webp', lat: 41.3873974, lng: 2.168568, span: 'col-span-2',
  },
  {
    name: '墨西哥城', sub: 'Mexico City · Mexico', image: '/images/mexico.webp', lat: 19.4326077, lng: -99.133208, span: '',
  },
  {
    name: '開羅', sub: 'Cairo · Egypt', image: '/images/egypt.webp', lat: 30.0444196, lng: 31.2357116, span: '',
  },
  {
    name: '劍橋', sub: 'Cambridge · UK', image: '/images/cambridge.webp', lat: 52.1950788, lng: 0.1312729, span: 'col-span-2',
  },
  {
    name: '普羅旺斯', sub: 'Provence · France', image: '/images/provence.png', lat: 43.529742, lng: 5.447427, span: 'col-span-2',
  },
];

/** Bento grid of featured cities, each linking to its city page. */
export default function DestinationGrid() {
  const { t, locale } = useI18n();
  return (
    <section className="mx-auto w-[min(1180px,calc(100%-32px))] pt-[100px] max-tablet:pt-[70px]">
      <SectionHeading
        eyebrow={t('destinations.eyebrow')}
        title={t('destinations.title')}
        description={t('destinations.description')}
      />
      <div className="grid grid-cols-4 auto-rows-[210px] gap-[14px] max-tablet:grid-cols-2 max-tablet:auto-rows-[170px]">
        {DESTINATIONS.map((city) => {
          const [enName, enCountry] = city.sub.split(' · ');
          const label = locale === 'zh-TW' ? city.name : enName;
          return (
            <Link
              key={city.name}
              to={cityPageUrl({ name: label, lat: city.lat, lng: city.lng })}
              className={cn(
                'group relative overflow-hidden rounded-[22px] [text-decoration:none] shadow-card outline outline-border',
                city.span,
              )}
            >
              <img
                src={city.image}
                alt={label}
                loading="lazy"
                className="absolute inset-[0] h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.08]"
              />
              <div className="absolute inset-[0] bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <div className="absolute inset-x-[0] bottom-[0] flex items-end justify-between gap-[8px] p-[18px] text-left">
                <div>
                  <p className="m-0 font-display text-[24px] font-bold text-white max-tablet:text-[19px]">{label}</p>
                  <p className="m-0 mt-[2px] text-[12px] font-medium tracking-[0.06em] text-white/75">
                    {locale === 'zh-TW' ? city.sub : enCountry}
                  </p>
                </div>
                <span className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-white/20 text-white opacity-0 backdrop-blur-md transition-all duration-300 group-hover:opacity-100">
                  <ArrowUpRight className="size-[17px]" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
