// Country lookups for the home-page world map.
// The map's TopoJSON (world-atlas) identifies countries by ISO 3166-1 numeric code.
import { countries, getEmojiFlag, type TCountryCode } from 'countries-list';

// ISO 3166-1 numeric -> alpha-2, generated once from the i18n-iso-countries package.
import numericToAlpha2 from './iso-numeric-to-alpha2.json';
import capitalNames from '../../data/capital-names.json';

const NUMERIC_TO_ALPHA2: Record<string, string> = numericToAlpha2;

export interface City {
  /** Traditional Chinese name. */
  name: string;
  /** English name, used for the other interface languages. */
  en?: string;
  lat: number;
  lng: number;
}

/** City name for the current interface language. */
export function cityLabel(city: City, locale: string) {
  return locale === 'zh-TW' ? city.name : city.en ?? city.name;
}

/** Popular destinations per country, shown as quick picks. */
export const HOT_CITIES: Partial<Record<string, City[]>> = {
  JP: [
    {
      name: '東京', en: 'Tokyo', lat: 35.6762, lng: 139.6503,
    }, {
      name: '京都', en: 'Kyoto', lat: 35.0116, lng: 135.7681,
    },
    {
      name: '大阪', en: 'Osaka', lat: 34.6937, lng: 135.5023,
    }, {
      name: '札幌', en: 'Sapporo', lat: 43.0618, lng: 141.3545,
    },
  ],
  TW: [
    {
      name: '台北', en: 'Taipei', lat: 25.033, lng: 121.5654,
    }, {
      name: '台南', en: 'Tainan', lat: 22.9997, lng: 120.227,
    },
    {
      name: '花蓮', en: 'Hualien', lat: 23.9872, lng: 121.6015,
    },
  ],
  KR: [{
    name: '首爾', en: 'Seoul', lat: 37.5665, lng: 126.978,
  }, {
    name: '釜山', en: 'Busan', lat: 35.1796, lng: 129.0756,
  }],
  TH: [{
    name: '曼谷', en: 'Bangkok', lat: 13.7563, lng: 100.5018,
  }, {
    name: '清邁', en: 'Chiang Mai', lat: 18.7883, lng: 98.9853,
  }],
  VN: [{
    name: '河內', en: 'Hanoi', lat: 21.0278, lng: 105.8342,
  }, {
    name: '胡志明市', en: 'Ho Chi Minh City', lat: 10.8231, lng: 106.6297,
  }],
  ID: [{
    name: '峇里島', en: 'Bali', lat: -8.4095, lng: 115.1889,
  }, {
    name: '雅加達', en: 'Jakarta', lat: -6.2088, lng: 106.8456,
  }],
  KH: [{
    name: '暹粒', en: 'Siem Reap', lat: 13.3671, lng: 103.8448,
  }],
  CN: [{
    name: '北京', en: 'Beijing', lat: 39.9042, lng: 116.4074,
  }, {
    name: '上海', en: 'Shanghai', lat: 31.2304, lng: 121.4737,
  }],
  IN: [{
    name: '新德里', en: 'New Delhi', lat: 28.6139, lng: 77.209,
  }],
  FR: [
    {
      name: '巴黎', en: 'Paris', lat: 48.8566, lng: 2.3522,
    }, {
      name: '尼斯', en: 'Nice', lat: 43.7102, lng: 7.262,
    },
    {
      name: '普羅旺斯', en: 'Provence', lat: 43.9493, lng: 4.8055,
    },
  ],
  IT: [
    {
      name: '羅馬', en: 'Rome', lat: 41.9028, lng: 12.4964,
    }, {
      name: '威尼斯', en: 'Venice', lat: 45.4408, lng: 12.3155,
    },
    {
      name: '佛羅倫斯', en: 'Florence', lat: 43.7696, lng: 11.2558,
    },
  ],
  ES: [{
    name: '巴塞隆納', en: 'Barcelona', lat: 41.3874, lng: 2.1686,
  }, {
    name: '馬德里', en: 'Madrid', lat: 40.4168, lng: -3.7038,
  }],
  PT: [{
    name: '里斯本', en: 'Lisbon', lat: 38.7223, lng: -9.1393,
  }],
  GB: [
    {
      name: '倫敦', en: 'London', lat: 51.5074, lng: -0.1278,
    }, {
      name: '愛丁堡', en: 'Edinburgh', lat: 55.9533, lng: -3.1883,
    },
    {
      name: '劍橋', en: 'Cambridge', lat: 52.2053, lng: 0.1218,
    },
  ],
  DE: [{
    name: '柏林', en: 'Berlin', lat: 52.52, lng: 13.405,
  }, {
    name: '慕尼黑', en: 'Munich', lat: 48.1351, lng: 11.582,
  }],
  NL: [{
    name: '阿姆斯特丹', en: 'Amsterdam', lat: 52.3676, lng: 4.9041,
  }],
  CH: [{
    name: '蘇黎世', en: 'Zurich', lat: 47.3769, lng: 8.5417,
  }],
  AT: [{
    name: '維也納', en: 'Vienna', lat: 48.2082, lng: 16.3738,
  }],
  CZ: [{
    name: '布拉格', en: 'Prague', lat: 50.0755, lng: 14.4378,
  }],
  GR: [{
    name: '雅典', en: 'Athens', lat: 37.9838, lng: 23.7275,
  }],
  TR: [{
    name: '伊斯坦堡', en: 'Istanbul', lat: 41.0082, lng: 28.9784,
  }],
  EG: [{
    name: '開羅', en: 'Cairo', lat: 30.0444, lng: 31.2357,
  }],
  US: [
    {
      name: '紐約', en: 'New York', lat: 40.7128, lng: -74.006,
    }, {
      name: '舊金山', en: 'San Francisco', lat: 37.7749, lng: -122.4194,
    },
    {
      name: '洛杉磯', en: 'Los Angeles', lat: 34.0522, lng: -118.2437,
    },
  ],
  CA: [{
    name: '溫哥華', en: 'Vancouver', lat: 49.2827, lng: -123.1207,
  }, {
    name: '多倫多', en: 'Toronto', lat: 43.6532, lng: -79.3832,
  }],
  MX: [{
    name: '墨西哥城', en: 'Mexico City', lat: 19.4326, lng: -99.1332,
  }],
  PE: [{
    name: '庫斯科', en: 'Cusco', lat: -13.532, lng: -71.9675,
  }],
  BR: [{
    name: '里約熱內盧', en: 'Rio de Janeiro', lat: -22.9068, lng: -43.1729,
  }],
  AU: [{
    name: '雪梨', en: 'Sydney', lat: -33.8688, lng: 151.2093,
  }, {
    name: '墨爾本', en: 'Melbourne', lat: -37.8136, lng: 144.9631,
  }],
  NZ: [{
    name: '皇后鎮', en: 'Queenstown', lat: -45.0312, lng: 168.6626,
  }],
};

/** Glowing pins on the map: the cities featured elsewhere on the home page. */
export const FEATURED_PINS: City[] = [
  {
    name: '台南', en: 'Tainan', lat: 22.9997, lng: 120.227,
  },
  {
    name: '京都', en: 'Kyoto', lat: 35.0116, lng: 135.7681,
  },
  {
    name: '巴黎', en: 'Paris', lat: 48.8566, lng: 2.3522,
  },
  {
    name: '阿姆斯特丹', en: 'Amsterdam', lat: 52.3676, lng: 4.9041,
  },
  {
    name: '巴塞隆納', en: 'Barcelona', lat: 41.3874, lng: 2.1686,
  },
  {
    name: '紐約', en: 'New York', lat: 40.7128, lng: -74.006,
  },
  {
    name: '墨西哥城', en: 'Mexico City', lat: 19.4326, lng: -99.1332,
  },
  {
    name: '開羅', en: 'Cairo', lat: 30.0444, lng: 31.2357,
  },
  {
    name: '庫斯科', en: 'Cusco', lat: -13.532, lng: -71.9675,
  },
  {
    name: '雪梨', en: 'Sydney', lat: -33.8688, lng: 151.2093,
  },
];

const CONTINENTS: Record<string, Record<string, string>> = {
  'zh-TW': {
    AF: '非洲', AN: '南極洲', AS: '亞洲', EU: '歐洲', NA: '北美洲', OC: '大洋洲', SA: '南美洲',
  },
  en: {
    AF: 'Africa', AN: 'Antarctica', AS: 'Asia', EU: 'Europe', NA: 'North America', OC: 'Oceania', SA: 'South America',
  },
  ja: {
    AF: 'アフリカ', AN: '南極', AS: 'アジア', EU: 'ヨーロッパ', NA: '北アメリカ', OC: 'オセアニア', SA: '南アメリカ',
  },
};

export interface CountryInfo {
  code: string;
  /** Name in the current interface language. */
  name: string;
  /** Traditional Chinese name, used for AI prompts and trip titles. */
  nameZh: string;
  nameEn: string;
  nativeName: string;
  /** Capital in English (used for geocoding). */
  capital: string;
  /** Capital in the interface language; same as `capital` in English or when unknown. */
  capitalLocal: string;
  continent: string;
  flag: string;
}

const CAPITAL_NAMES = capitalNames as Record<string, { zh?: string; ja?: string }>;
function localCapital(code: string, locale: string, fallback: string) {
  const names = CAPITAL_NAMES[code];
  if (locale === 'zh-TW') return names?.zh ?? fallback;
  if (locale === 'ja') return names?.ja ?? fallback;
  return fallback;
}

const regionNames = new Map<string, Intl.DisplayNames>();
function localName(code: string, locale: string, fallback: string) {
  try {
    if (!regionNames.has(locale)) {
      regionNames.set(locale, new Intl.DisplayNames([locale], { type: 'region' }));
    }
    return regionNames.get(locale)?.of(code) ?? fallback;
  } catch {
    return fallback;
  }
}

/** Looks up a country from the map's numeric ID; undefined for disputed areas without one. */
export function countryFromNumericId(
  id: string | number | undefined,
  locale = 'zh-TW',
): CountryInfo | undefined {
  if (id === undefined) return undefined;
  const code = NUMERIC_TO_ALPHA2[String(id).padStart(3, '0')] ?? NUMERIC_TO_ALPHA2[String(Number(id))];
  const data = code ? countries[code as TCountryCode] : undefined;
  if (!code || !data) return undefined;
  return {
    code,
    name: localName(code, locale, data.name),
    nameZh: localName(code, 'zh-TW', data.name),
    nameEn: data.name,
    nativeName: data.native,
    capital: data.capital,
    capitalLocal: localCapital(code, locale, data.capital),
    continent: (CONTINENTS[locale] ?? CONTINENTS['zh-TW'])[data.continent] ?? '',
    flag: getEmojiFlag(code as TCountryCode),
  };
}

/** Link to the city page for a place. */
export function cityPageUrl(city: City) {
  const params = new URLSearchParams({
    lat: String(city.lat), lng: String(city.lng), city: city.name, option: 'all',
  });
  return `/city?${params}`;
}

/** Country details from an ISO alpha-2 code. */
export function countryByCode(code: string, locale = 'zh-TW'): CountryInfo | undefined {
  const data = countries[code as TCountryCode];
  if (!data) return undefined;
  return {
    code,
    name: localName(code, locale, data.name),
    nameZh: localName(code, 'zh-TW', data.name),
    nameEn: data.name,
    nativeName: data.native,
    capital: data.capital,
    capitalLocal: localCapital(code, locale, data.capital),
    continent: (CONTINENTS[locale] ?? CONTINENTS['zh-TW'])[data.continent] ?? '',
    flag: getEmojiFlag(code as TCountryCode),
  };
}

/** Continent code (AS, EU, …) of a country. */
export function continentOf(code: string): string | undefined {
  return countries[code as TCountryCode]?.continent;
}

/** Every country code, for pickers. */
export const ALL_COUNTRY_CODES = Object.keys(countries);
