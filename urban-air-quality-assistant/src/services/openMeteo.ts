import type {
  AirQualityData,
  HourlyAirPoint,
  LocationInfo,
  PollutantKey,
  WeatherData,
} from '../types';
import { calculateFallbackUsAqi } from '../utils/aqi';

const TIMEOUT_MS = 10000;

async function fetchJsonWithTimeout<T>(url: string, signal?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId);
      throw new DOMException('Aborted', 'AbortError');
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      if (res.status === 429) {
        throw new Error('Open-Meteo rate limit reached. Please wait a moment and retry.');
      }
      throw new Error(`Request failed with status ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

interface GeocodingApiResult {
  results?: Array<{
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    country_code?: string;
    admin1?: string;
    timezone?: string;
  }>;
}

export async function searchLocations(
  query: string,
  signal?: AbortSignal
): Promise<LocationInfo[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    trimmed
  )}&count=7&language=en&format=json`;

  const data = await fetchJsonWithTimeout<GeocodingApiResult>(url, signal);
  if (!Array.isArray(data.results)) return [];

  return data.results.map((item) => ({
    id: `${item.id}`,
    name: item.name,
    admin1: item.admin1,
    country: item.country,
    countryCode: item.country_code,
    latitude: item.latitude,
    longitude: item.longitude,
    timezone: item.timezone,
    source: 'search',
  }));
}

export async function reverseGeocodeCoords(
  latitude: number,
  longitude: number
): Promise<LocationInfo> {
  const fallback: LocationInfo = {
    id: `geo-${latitude.toFixed(3)}-${longitude.toFixed(3)}`,
    name: `Current Location (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`,
    latitude,
    longitude,
    source: 'geolocation',
  };

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&zoom=10`;
    const data = await fetchJsonWithTimeout<{
      address?: {
        city?: string;
        town?: string;
        village?: string;
        county?: string;
        state?: string;
        country?: string;
        country_code?: string;
      };
    }>(url);

    const addr = data?.address;
    const cityName = addr?.city || addr?.town || addr?.village || addr?.county;
    if (cityName) {
      return {
        id: `geo-${latitude.toFixed(3)}-${longitude.toFixed(3)}`,
        name: cityName,
        admin1: addr?.state,
        country: addr?.country,
        countryCode: addr?.country_code?.toUpperCase(),
        latitude,
        longitude,
        source: 'geolocation',
      };
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function asNullableNumber(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

interface OpenMeteoAirResponse {
  timezone?: string;
  current?: {
    time?: string;
    us_aqi?: number | null;
    european_aqi?: number | null;
    pm2_5?: number | null;
    pm10?: number | null;
    ozone?: number | null;
    nitrogen_dioxide?: number | null;
    sulphur_dioxide?: number | null;
    carbon_monoxide?: number | null;
  };
  current_units?: Record<string, string>;
  hourly?: {
    time?: string[];
    us_aqi?: Array<number | null>;
    european_aqi?: Array<number | null>;
    pm2_5?: Array<number | null>;
    pm10?: Array<number | null>;
    ozone?: Array<number | null>;
    nitrogen_dioxide?: Array<number | null>;
    sulphur_dioxide?: Array<number | null>;
    carbon_monoxide?: Array<number | null>;
  };
}

export async function fetchAirQuality(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<AirQualityData> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current:
      'us_aqi,european_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide',
    hourly:
      'us_aqi,european_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide',
    timezone: 'auto',
    forecast_days: '3',
  });

  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?${params.toString()}`;
  const data = await fetchJsonWithTimeout<OpenMeteoAirResponse>(url, signal);

  if (!data || (!data.current && !data.hourly)) {
    throw new Error('Invalid air quality payload received from Open-Meteo.');
  }

  const current = data.current ?? {};
  const pollutants: Record<PollutantKey, number | null> = {
    pm2_5: asNullableNumber(current.pm2_5),
    pm10: asNullableNumber(current.pm10),
    ozone: asNullableNumber(current.ozone),
    nitrogen_dioxide: asNullableNumber(current.nitrogen_dioxide),
    sulphur_dioxide: asNullableNumber(current.sulphur_dioxide),
    carbon_monoxide: asNullableNumber(current.carbon_monoxide),
  };

  const unitsRaw = data.current_units ?? {};
  const units: Record<PollutantKey, string> = {
    pm2_5: unitsRaw.pm2_5 || 'µg/m³',
    pm10: unitsRaw.pm10 || 'µg/m³',
    ozone: unitsRaw.ozone || 'µg/m³',
    nitrogen_dioxide: unitsRaw.nitrogen_dioxide || 'µg/m³',
    sulphur_dioxide: unitsRaw.sulphur_dioxide || 'µg/m³',
    carbon_monoxide: unitsRaw.carbon_monoxide || 'µg/m³',
  };

  const apiUsAqi = asNullableNumber(current.us_aqi);
  const fallbackCalc = calculateFallbackUsAqi(pollutants);
  const usAqi = apiUsAqi !== null ? Math.round(apiUsAqi) : fallbackCalc.aqi;
  const usAqiCalculated = apiUsAqi === null && fallbackCalc.aqi !== null;

  // Build upcoming hourly points starting from current hour
  const times = data.hourly?.time ?? [];
  const currentTimeStr = current.time ?? '';
  let startIdx = 0;
  if (currentTimeStr) {
    const currentPrefix = currentTimeStr.slice(0, 13); // YYYY-MM-DDTHH
    const foundIdx = times.findIndex((t) => t.startsWith(currentPrefix));
    if (foundIdx >= 0) {
      startIdx = foundIdx;
    }
  }

  const hourly: HourlyAirPoint[] = [];
  for (let i = startIdx; i < times.length && hourly.length < 48; i++) {
    const ptPollutants: Record<PollutantKey, number | null> = {
      pm2_5: asNullableNumber(data.hourly?.pm2_5?.[i]),
      pm10: asNullableNumber(data.hourly?.pm10?.[i]),
      ozone: asNullableNumber(data.hourly?.ozone?.[i]),
      nitrogen_dioxide: asNullableNumber(data.hourly?.nitrogen_dioxide?.[i]),
      sulphur_dioxide: asNullableNumber(data.hourly?.sulphur_dioxide?.[i]),
      carbon_monoxide: asNullableNumber(data.hourly?.carbon_monoxide?.[i]),
    };
    const rawUs = asNullableNumber(data.hourly?.us_aqi?.[i]);
    const computedUs = rawUs !== null ? Math.round(rawUs) : calculateFallbackUsAqi(ptPollutants).aqi;
    hourly.push({
      time: times[i],
      usAqi: computedUs,
      euAqi: asNullableNumber(data.hourly?.european_aqi?.[i]),
      ...ptPollutants,
    });
  }

  return {
    fetchedAt: new Date().toISOString(),
    timezone: data.timezone || 'UTC',
    usAqi,
    usAqiCalculated,
    euAqi: asNullableNumber(current.european_aqi),
    dominantPollutant: fallbackCalc.dominant,
    pollutants,
    units,
    hourly,
    isDemo: false,
  };
}

interface OpenMeteoWeatherResponse {
  current?: {
    temperature_2m?: number | null;
    apparent_temperature?: number | null;
    relative_humidity_2m?: number | null;
    wind_speed_10m?: number | null;
    wind_direction_10m?: number | null;
    weather_code?: number | null;
    surface_pressure?: number | null;
  };
}

export async function fetchWeather(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<WeatherData> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure',
    timezone: 'auto',
  });

  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const data = await fetchJsonWithTimeout<OpenMeteoWeatherResponse>(url, signal);

  const cur = data?.current ?? {};
  return {
    fetchedAt: new Date().toISOString(),
    temperatureC: asNullableNumber(cur.temperature_2m),
    apparentTempC: asNullableNumber(cur.apparent_temperature),
    humidityPct: asNullableNumber(cur.relative_humidity_2m),
    windSpeedKmh: asNullableNumber(cur.wind_speed_10m),
    windDirectionDeg: asNullableNumber(cur.wind_direction_10m),
    weatherCode: asNullableNumber(cur.weather_code),
    surfacePressureHpa: asNullableNumber(cur.surface_pressure),
    isDemo: false,
  };
}

/**
 * Clearly labeled DEMO MODE sample dataset used ONLY when live APIs fail.
 */
export function buildDemoAirQuality(): AirQualityData {
  const now = new Date();
  now.setMinutes(0, 0, 0);
  const hourly: HourlyAirPoint[] = Array.from({ length: 48 }, (_, idx) => {
    const dt = new Date(now.getTime() + idx * 3600 * 1000);
    const hour = dt.getHours();
    // Realistic winter diurnal smog curve (worse morning/late evening, cleaner mid-afternoon)
    const diurnal = hour >= 13 && hour <= 17 ? -35 : hour <= 8 || hour >= 21 ? 28 : 0;
    const wave = Math.round(Math.sin(idx * 0.45) * 12);
    const usAqi = Math.max(68, Math.min(245, 168 + diurnal + wave));
    const pm25 = Number((usAqi * 0.48).toFixed(1));
    return {
      time: dt.toISOString(),
      usAqi,
      euAqi: Math.round(usAqi * 0.52),
      pm2_5: pm25,
      pm10: Number((pm25 * 1.55).toFixed(1)),
      ozone: Number((34 + Math.max(0, 18 - Math.abs(hour - 15) * 3)).toFixed(1)),
      nitrogen_dioxide: Number((46 + (hour <= 9 || hour >= 18 ? 18 : 0)).toFixed(1)),
      sulphur_dioxide: 14.2,
      carbon_monoxide: 920,
    };
  });

  return {
    fetchedAt: new Date().toISOString(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    usAqi: 174,
    usAqiCalculated: false,
    euAqi: 88,
    dominantPollutant: 'pm2_5',
    pollutants: {
      pm2_5: 86.4,
      pm10: 138.2,
      ozone: 41.5,
      nitrogen_dioxide: 58.3,
      sulphur_dioxide: 14.8,
      carbon_monoxide: 940,
    },
    units: {
      pm2_5: 'µg/m³',
      pm10: 'µg/m³',
      ozone: 'µg/m³',
      nitrogen_dioxide: 'µg/m³',
      sulphur_dioxide: 'µg/m³',
      carbon_monoxide: 'µg/m³',
    },
    hourly,
    isDemo: true,
  };
}

export function buildDemoWeather(): WeatherData {
  return {
    fetchedAt: new Date().toISOString(),
    temperatureC: 11.4,
    apparentTempC: 10.2,
    humidityPct: 78,
    windSpeedKmh: 5.4,
    windDirectionDeg: 310,
    weatherCode: 45,
    surfacePressureHpa: 1018,
    isDemo: true,
  };
}

export const QUICK_SELECT_CITIES: LocationInfo[] = [
  {
    id: 'preset-delhi',
    name: 'New Delhi',
    admin1: 'Delhi',
    country: 'India',
    countryCode: 'IN',
    latitude: 28.6139,
    longitude: 77.209,
    timezone: 'Asia/Kolkata',
    source: 'preset',
  },
  {
    id: 'preset-lahore',
    name: 'Lahore',
    admin1: 'Punjab',
    country: 'Pakistan',
    countryCode: 'PK',
    latitude: 31.5204,
    longitude: 74.3587,
    timezone: 'Asia/Karachi',
    source: 'preset',
  },
  {
    id: 'preset-beijing',
    name: 'Beijing',
    admin1: 'Beijing',
    country: 'China',
    countryCode: 'CN',
    latitude: 39.9042,
    longitude: 116.4074,
    timezone: 'Asia/Shanghai',
    source: 'preset',
  },
  {
    id: 'preset-london',
    name: 'London',
    admin1: 'England',
    country: 'United Kingdom',
    countryCode: 'GB',
    latitude: 51.5074,
    longitude: -0.1278,
    timezone: 'Europe/London',
    source: 'preset',
  },
  {
    id: 'preset-la',
    name: 'Los Angeles',
    admin1: 'California',
    country: 'United States',
    countryCode: 'US',
    latitude: 34.0522,
    longitude: -118.2437,
    timezone: 'America/Los_Angeles',
    source: 'preset',
  },
  {
    id: 'preset-tokyo',
    name: 'Tokyo',
    admin1: 'Tokyo',
    country: 'Japan',
    countryCode: 'JP',
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: 'Asia/Tokyo',
    source: 'preset',
  },
];
