'use client';

import React, {
  useEffect, useMemo, useRef, useState,
} from 'react';
import { feature } from 'topojson-client';
import type { FeatureCollection, Geometry } from 'geojson';
import type { Topology } from 'topojson-specification';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { useNavigate } from '@/lib/router';
import { useI18n } from '@/lib/i18n';
import {
  FEATURED_PINS, cityLabel, cityPageUrl, countryFromNumericId, type CountryInfo,
} from '@/lib/geo/countries';
import Globe, { type CountryFeature, type GlobeCountry, type GlobeHandle } from './Globe';
import Airliner from './Airliner';
import PlaneCursor from './PlaneCursor';
import CountryPanel from './CountryPanel';

const FLIGHT_SECONDS = 2.6;

/** Loads country shapes lazily so the ~100 KB TopoJSON stays out of the main bundle. */
function useCountries() {
  const [features, setFeatures] = useState<CountryFeature[]>([]);
  useEffect(() => {
    let cancelled = false;
    import('world-atlas/countries-110m.json').then((mod) => {
      if (cancelled) return;
      const topology = (mod.default ?? mod) as unknown as Topology;
      const collection = feature(
        topology,
        topology.objects.countries,
      ) as unknown as FeatureCollection<Geometry, { name: string }>;
      setFeatures(collection.features);
    });
    return () => { cancelled = true; };
  }, []);
  return features;
}

/** Airliner that crosses the hero, leaving contrails, before the globe spins in. */
function IntroFlight() {
  return (
    <motion.div
      className="pointer-events-none absolute left-[0] top-[0] z-[30] w-[280px] max-tablet:w-[180px]"
      initial={{
        x: '-30vw', y: '62vh', rotate: -14, opacity: 0,
      }}
      animate={{
        x: ['-30vw', '35vw', '110vw'],
        y: ['62vh', '30vh', '6vh'],
        rotate: [-14, -18, -22],
        opacity: [0, 1, 1, 0],
        scale: [0.8, 1, 0.7],
      }}
      transition={{ duration: FLIGHT_SECONDS, ease: 'easeInOut', times: [0, 0.5, 1] }}
    >
      <Airliner className="w-full drop-shadow-[0_0_18px_rgb(255_255_255/0.35)]" />
    </motion.div>
  );
}

const chipClass = `inline-flex h-[34px] items-center gap-[6px] rounded-full border border-solid
  border-border bg-glass px-[14px] text-[13px] font-semibold text-foreground backdrop-blur-md
  cursor-pointer transition-all hover:border-primary hover:shadow-glow`;

const controlClass = `inline-flex h-[38px] w-[38px] items-center justify-center border-0
  bg-transparent text-foreground cursor-pointer hover:bg-muted [&+&]:border-t
  [&+&]:border-solid [&+&]:border-border`;

function WorldHero() {
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const reduceMotion = useReducedMotion() ?? false;
  const features = useCountries();
  const globeRef = useRef<GlobeHandle>(null);
  const globeAreaRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<CountryInfo | undefined>();
  const [selected, setSelected] = useState<GlobeCountry>();
  const [introDone, setIntroDone] = useState(reduceMotion);

  useEffect(() => {
    if (reduceMotion) return undefined;
    const timer = setTimeout(() => setIntroDone(true), FLIGHT_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [reduceMotion]);

  const countries = useMemo<GlobeCountry[]>(
    () => features.map((f) => ({ feature: f, info: countryFromNumericId(f.id, locale) })),
    [features, locale],
  );

  const selectCountry = (country: GlobeCountry) => {
    setSelected(country);
    globeRef.current?.focus(country.feature);
  };

  const closePanel = () => {
    setSelected(undefined);
    globeRef.current?.reset();
  };

  // Re-read the info so the card follows language changes.
  const selectedInfo = selected
    ? countries.find((c) => c.feature === selected.feature)?.info ?? selected.info
    : undefined;

  const openPin = (pin: (typeof FEATURED_PINS)[number]) => {
    navigate(cityPageUrl({ ...pin, name: cityLabel(pin, locale) }));
  };

  return (
    <section className="relative min-h-[100vh] w-full overflow-clip bg-holo-wash pt-[60px]">
      {/* Chart dots in light mode, stars in dark mode */}
      <div
        className={`pointer-events-none absolute inset-[0] opacity-40
          [background-image:radial-gradient(var(--border)_1px,transparent_1px)] [background-size:24px_24px]
          dark:opacity-60 dark:[background-image:radial-gradient(rgb(255_255_255/0.35)_1px,transparent_1px)]
          dark:[background-size:46px_46px]`}
      />

      {/* Fade the hero into the page so there is no hard edge below it. */}
      <div className="pointer-events-none absolute inset-x-[0] bottom-[0] z-[1] h-[180px] bg-gradient-to-b from-transparent to-[var(--background)]" />

      {!reduceMotion && <IntroFlight />}

      <div
        className={`relative mx-auto grid min-h-[calc(100vh-60px)] w-[min(1280px,calc(100%-32px))]
          grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] items-center gap-[24px]
          max-laptop:grid-cols-1 max-laptop:pt-[28px] max-laptop:pb-[40px]`}
      >
        {/* Left: headline, or the selected country's card */}
        <div className="relative z-[5] min-h-[360px] text-left max-laptop:min-h-0 max-laptop:text-center">
          <AnimatePresence mode="wait">
            {selected && selectedInfo ? (
              <motion.div
                key={selectedInfo.code}
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                className="max-laptop:fixed max-laptop:inset-x-[12px] max-laptop:bottom-[12px] max-laptop:z-[40]"
              >
                <CountryPanel country={selectedInfo} onClose={closePanel} />
              </motion.div>
            ) : (
              <motion.div
                key="headline"
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ delay: introDone ? 0 : FLIGHT_SECONDS * 0.55, duration: 0.6 }}
              >
                <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">
                  {t('hero.eyebrow')}
                </p>
                <h1
                  className={`m-0 mt-[14px] font-display text-[clamp(38px,5.4vw,72px)] font-bold
                    leading-[1.05] tracking-[-0.03em] text-foreground`}
                >
                  {t('hero.title1')}
                  <br />
                  <span className="text-holo">{t('hero.title2')}</span>
                </h1>
                <p
                  className={`m-0 mt-[18px] max-w-[440px] text-[17px] leading-[1.7] text-muted-foreground
                    max-laptop:mx-auto max-tablet:text-[15px]`}
                >
                  {t('hero.subtitle')}
                </p>
                <div className="mt-[22px] flex flex-wrap gap-[8px] max-laptop:justify-center">
                  {FEATURED_PINS.slice(0, 5).map((pin) => (
                    <button key={pin.name} type="button" onClick={() => openPin(pin)} className={chipClass}>
                      <span className="h-[7px] w-[7px] rounded-full bg-[var(--holo-c)]" />
                      {cityLabel(pin, locale)}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right: the globe */}
        <motion.div
          ref={globeAreaRef}
          data-plane-cursor=""
          className="relative mx-auto aspect-square w-[min(680px,100%,calc(100vh-110px))] max-laptop:w-[min(560px,92vw)]"
          initial={reduceMotion ? false : { opacity: 0, scale: 0.7, rotate: -20 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{
            delay: reduceMotion ? 0 : FLIGHT_SECONDS * 0.35,
            duration: 1.4,
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          {countries.length > 0 ? (
            <Globe
              ref={globeRef}
              countries={countries}
              pins={FEATURED_PINS}
              selectedId={selected?.feature.id}
              hoveredCode={hovered?.code}
              onHover={setHovered}
              onSelect={selectCountry}
              onPin={openPin}
              introSpin={!reduceMotion}
              className="h-full w-full"
              ariaLabel={t('hero.mapLabel')}
              pinTitle={(pin) => t('hero.explorePin', { city: cityLabel(pin, locale) })}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[14px] text-muted-foreground">
              {t('hero.loadingMap')}
            </div>
          )}

          {/* Hovered country name */}
          <AnimatePresence>
            {hovered && (
              <motion.div
                key={hovered.code}
                className={`pointer-events-none absolute left-1/2 top-[4%] -translate-x-1/2 whitespace-nowrap
                  rounded-full border border-solid border-border bg-glass px-[16px] py-[7px] text-[15px]
                  font-semibold text-foreground shadow-card backdrop-blur-md`}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                {`${hovered.flag} ${hovered.name}`}
              </motion.div>
            )}
          </AnimatePresence>

          <div
            className={`absolute bottom-[6%] right-[2%] flex flex-col overflow-hidden rounded-[14px] border
              border-solid border-border bg-glass shadow-card backdrop-blur-md`}
          >
            {[
              { label: t('hero.zoomIn'), icon: Plus, onClick: () => globeRef.current?.zoomBy(1.6) },
              { label: t('hero.zoomOut'), icon: Minus, onClick: () => globeRef.current?.zoomBy(1 / 1.6) },
              { label: t('hero.reset'), icon: RotateCcw, onClick: closePanel },
            ].map(({ label, icon: Icon, onClick }) => (
              <button key={label} type="button" aria-label={label} title={label} onClick={onClick} className={controlClass}>
                <Icon className="size-[16px]" />
              </button>
            ))}
          </div>
          <p className="pointer-events-none absolute inset-x-[0] -bottom-[6px] m-0 text-center text-[12px] text-muted-foreground max-tablet:hidden">
            {t('hero.hint')}
          </p>
        </motion.div>
      </div>

      <PlaneCursor areaRef={globeAreaRef} />
    </section>
  );
}

export default WorldHero;
