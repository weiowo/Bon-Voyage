'use client';

import React, { useState } from 'react';
import usePlacesAutocomplete, { getGeocode, getLatLng } from 'use-places-autocomplete';
import {
  Landmark, Loader2, MapPin, Search, Sparkles, X,
} from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { useNavigate } from '@/lib/router';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { useAiAccess } from '@/lib/ai-client';
import {
  HOT_CITIES, cityLabel, cityPageUrl, type CountryInfo,
} from '@/lib/geo/countries';

interface CountryPanelProps {
  country: CountryInfo;
  onClose: () => void;
}

/** City search limited to one country (Google Places autocomplete). */
function CitySearch({ country }: { country: CountryInfo }) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const {
    ready, value, setValue, suggestions: { status, data }, clearSuggestions,
  } = usePlacesAutocomplete({
    requestOptions: {
      types: ['(cities)'],
      componentRestrictions: { country: country.code.toLowerCase() },
    },
    debounce: 300,
  });

  async function select(prediction: google.maps.places.AutocompletePrediction) {
    setValue(prediction.description, false);
    clearSuggestions();
    try {
      const { lat, lng } = getLatLng((await getGeocode({ address: prediction.description }))[0]);
      navigate(cityPageUrl({ name: prediction.structured_formatting.main_text, lat, lng }));
    } catch {
      toast.warning(t('country.cityNotFound'));
    }
  }

  return (
    <div className="relative">
      <div className="flex h-[44px] items-center gap-[8px] rounded-[12px] border border-solid border-input bg-background px-[12px] focus-within:border-primary focus-within:shadow-glow">
        <Search className="size-[16px] shrink-0 text-muted-foreground" />
        <input
          className="h-full min-w-0 flex-1 border-0 bg-transparent text-[15px] text-foreground outline-none"
          placeholder={t('country.searchCities', { country: country.name })}
          value={value}
          disabled={!ready}
          onChange={(e) => setValue(e.target.value)}
        />
      </div>
      {status === 'OK' && (
        <ul className="absolute inset-x-[0] top-[calc(100%+6px)] z-[10] m-0 list-none rounded-[12px] border border-solid border-border bg-card p-[4px] shadow-card">
          {data.slice(0, 5).map((prediction) => (
            <li key={prediction.place_id}>
              <button
                type="button"
                onClick={() => select(prediction)}
                className="flex w-full items-baseline gap-[8px] rounded-[8px] border-0 bg-transparent px-[10px] py-[8px] text-left cursor-pointer hover:bg-muted"
              >
                <span className="font-semibold">{prediction.structured_formatting.main_text}</span>
                <span className="truncate text-[12px] text-muted-foreground">
                  {prediction.structured_formatting.secondary_text}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CountryPanel({ country, onClose }: CountryPanelProps) {
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const aiAllowed = useAiAccess();
  const [locatingCapital, setLocatingCapital] = useState(false);
  const hotCities = HOT_CITIES[country.code] ?? [];

  async function exploreCapital() {
    if (!country.capital || typeof google === 'undefined') return;
    setLocatingCapital(true);
    try {
      const { results } = await new google.maps.Geocoder().geocode({
        address: country.capital,
        componentRestrictions: { country: country.code },
      });
      const location = results[0]?.geometry.location;
      if (!location) throw new Error('not found');
      navigate(cityPageUrl({
        name: country.capitalLocal, lat: location.lat(), lng: location.lng(),
      }));
    } catch {
      toast.warning(t('country.capitalNotFound'));
    } finally {
      setLocatingCapital(false);
    }
  }

  return (
    <aside
      className="relative w-full max-w-[420px] rounded-[24px] border-holo bg-card p-[22px] text-left shadow-card max-laptop:mx-auto"
    >
      <button
        type="button"
        aria-label={t('common.close')}
        onClick={onClose}
        className="absolute right-[14px] top-[14px] inline-flex h-[32px] w-[32px] items-center justify-center rounded-full border-0 bg-transparent text-muted-foreground cursor-pointer hover:bg-muted hover:text-foreground"
      >
        <X className="size-[16px]" />
      </button>

      <div className="flex items-center gap-[14px]">
        <span className="text-[44px] leading-none">{country.flag}</span>
        <div className="min-w-0">
          <h2 className="m-0 font-display text-[24px] font-bold text-foreground">{country.name}</h2>
          <p className="m-0 mt-[2px] truncate text-[13px] text-muted-foreground">
            {[locale === 'en' ? country.nativeName : country.nameEn, country.continent]
              .filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>

      {country.capital && (
        <div className="mt-[16px] flex items-center justify-between gap-[10px] rounded-[14px] bg-muted px-[14px] py-[10px]">
          <div className="flex min-w-0 items-center gap-[8px] text-[14px]">
            <Landmark className="size-[16px] shrink-0 text-brand" />
            <span className="shrink-0 whitespace-nowrap text-muted-foreground">{t('country.capital')}</span>
            <div className="min-w-0">
              <p className="m-0 break-words font-semibold leading-[1.3]">{country.capitalLocal}</p>
              {country.capitalLocal !== country.capital && (
                <p className="m-0 break-words text-[12px] leading-[1.3] text-muted-foreground">{country.capital}</p>
              )}
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="shrink-0 whitespace-nowrap"
            disabled={locatingCapital}
            onClick={() => exploreCapital()}
          >
            {locatingCapital ? <Loader2 className="animate-spin" /> : <MapPin />}
            {t('country.explore')}
          </Button>
        </div>
      )}

      {hotCities.length > 0 && (
        <div className="mt-[16px]">
          <p className="m-0 mb-[8px] text-[12px] font-semibold tracking-[0.12em] text-muted-foreground">
            {t('country.hotCities')}
          </p>
          <div className="flex flex-wrap gap-[8px]">
            {hotCities.map((city) => (
              <button
                key={city.name}
                type="button"
                onClick={() => navigate(cityPageUrl({ ...city, name: cityLabel(city, locale) }))}
                className="h-[32px] rounded-full border border-solid border-border bg-background px-[14px] text-[13px] font-medium cursor-pointer transition-all hover:border-primary hover:text-brand"
              >
                {cityLabel(city, locale)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-[16px]">
        <CitySearch country={country} />
      </div>

      <Button
        variant="holo"
        size="lg"
        className="mt-[16px] w-full"
        onClick={() => navigate(`/choose-date?${new URLSearchParams({ destination: country.name })}`)}
      >
        <Sparkles />
        {aiAllowed
          ? t('country.aiPlan', { country: country.name })
          : t('country.plan', { country: country.name })}
      </Button>
    </aside>
  );
}

export default CountryPanel;
