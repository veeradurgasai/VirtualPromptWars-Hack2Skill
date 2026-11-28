import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  CloudSun,
  Compass,
  Droplets,
  MapPin,
  MessageSquare,
  Navigation,
  RefreshCw,
  ShieldAlert,
  Thermometer,
  Wind,
} from 'lucide-react';
import type {
  AirQualityData,
  LocationInfo,
  NavSection,
  UserPreferences,
  WeatherData,
} from '../types';
import {
  buildPollutantReadings,
  describeWmoWeatherCode,
  explainWeatherPollutionImpact,
  formatTemp,
  formatWind,
  getAqiCategory,
  getUsAqiCategory,
  POLLUTANT_METADATA,
  windDirectionLabel,
} from '../utils/aqi';
import { QUICK_SELECT_CITIES } from '../services/openMeteo';
import { AqiGauge } from './AqiGauge';
import { LocationSearch } from './LocationSearch';

interface DashboardViewProps {
  location: LocationInfo | null;
  air: AirQualityData | null;
  weather: WeatherData | null;
  loading: boolean;
  error: string | null;
  geoError: string | null;
  geoLoading: boolean;
  preferences: UserPreferences;
  onSelectLocation: (loc: LocationInfo) => void;
  onRequestGeolocation: () => void;
  onRefresh: () => void;
  onNavigate: (section: NavSection) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  location,
  air,
  weather,
  loading,
  error,
  geoError,
  geoLoading,
  preferences,
  onSelectLocation,
  onRequestGeolocation,
  onRefresh,
  onNavigate,
}) => {
  const [forecastRange, setForecastRange] = useState<'24h' | '48h'>('24h');
  const [expandedPollutant, setExpandedPollutant] = useState<string | null>('pm2_5');

  const standard = preferences.aqiStandard;
  const activeAqi = air ? (standard === 'eu' ? air.euAqi : air.usAqi) : null;
  const category = getAqiCategory(activeAqi, standard);

  const pollutants = useMemo(() => {
    if (!air) return [];
    return buildPollutantReadings(air.pollutants, air.units);
  }, [air]);

  const has48h = (air?.hourly?.length ?? 0) >= 36;
  const effectiveRange = forecastRange === '48h' && has48h ? '48h' : '24h';

  const chartData = useMemo(() => {
    if (!air || air.hourly.length === 0) return [];
    const sliceCount = effectiveRange === '48h' ? 48 : 24;
    return air.hourly.slice(0, sliceCount).map((pt) => {
      const dt = new Date(pt.time);
      const validDate = !Number.isNaN(dt.getTime());
      const shortLabel = validDate
        ? effectiveRange === '48h'
          ? dt.toLocaleString([], { weekday: 'short', hour: 'numeric' })
          : dt.toLocaleTimeString([], { hour: 'numeric' })
        : pt.time.slice(11, 16);
      const fullLabel = validDate
        ? dt.toLocaleString([], {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
          })
        : pt.time;
      const val = standard === 'eu' ? pt.euAqi : pt.usAqi;
      return {
        time: pt.time,
        shortLabel,
        fullLabel,
        aqi: val,
        pm2_5: pt.pm2_5,
        categoryLabel: getAqiCategory(val, standard).label,
        categoryColor: getAqiCategory(val, standard).color,
      };
    });
  }, [air, effectiveRange, standard]);

  const chartMaxY = useMemo(() => {
    const vals = chartData.map((d) => d.aqi ?? 0);
    const peak = Math.max(standard === 'eu' ? 80 : 120, ...vals);
    return Math.ceil((peak + 20) / 50) * 50;
  }, [chartData, standard]);

  // Empty/First-Visit State (never claims to know user's location without permission or selection)
  if (!location && !loading) {
    return (
      <div className="space-y-6">
        <section className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6 sm:p-10">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#3478F6]">
              Live Air Quality &amp; Winter Smog Guidance
            </p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#142B3D] dark:text-[#EDF4FA] [text-wrap:balance]">
              Select a location to check real-time urban air quality
            </h1>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#142B3D]/70 dark:text-[#EDF4FA]/75">
              Search any city or grant browser location permission to load real-time pollutant
              measurements, hourly forecasts, weather dispersion analysis, and personalized health
              recommendations. Your location is never assumed without your choice.
            </p>

            <div className="mt-6">
              <LocationSearch
                currentLocation={null}
                onSelectLocation={onSelectLocation}
                onRequestGeolocation={onRequestGeolocation}
                geoLoading={geoLoading}
                placeholder="Type a city, town, or region (e.g., New Delhi, London, Seattle)..."
              />
            </div>

            {geoError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-900 dark:text-amber-200"
              >
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>{geoError}</span>
              </div>
            )}

            <div className="mt-7 pt-6 border-t border-[#142B3D]/8 dark:border-white/10">
              <p className="text-xs font-medium text-[#142B3D]/60 dark:text-[#EDF4FA]/60 mb-3">
                Or explore live Open-Meteo readings for a city right now:
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_SELECT_CITIES.map((city) => (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => onSelectLocation(city)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#16283B] px-3 py-2 text-xs font-medium text-[#142B3D] dark:text-[#EDF4FA] hover:border-[#3478F6] hover:bg-[#DDF3FF]/60 dark:hover:bg-[#1D354D] transition-colors cursor-pointer"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#3478F6]" aria-hidden="true" />
                    <span>{city.name}</span>
                    <span className="text-[#142B3D]/45 dark:text-[#EDF4FA]/45">
                      {city.countryCode}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Preview of key tools available immediately */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('assistant')}
            className="text-left rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-5 hover:border-[#3478F6]/50 transition-colors cursor-pointer"
          >
            <MessageSquare className="h-5 w-5 text-[#3478F6]" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
              AI Air Quality Assistant
            </h2>
            <p className="mt-1 text-sm text-[#142B3D]/65 dark:text-[#EDF4FA]/65">
              Ask practical questions about outdoor exercise, winter smog, and family precautions.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('indoor')}
            className="text-left rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-5 hover:border-[#3478F6]/50 transition-colors cursor-pointer"
          >
            <ShieldAlert className="h-5 w-5 text-[#3478F6]" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
              Indoor Air Quality Guide
            </h2>
            <p className="mt-1 text-sm text-[#142B3D]/65 dark:text-[#EDF4FA]/65">
              Evidence-based HEPA filtration, cooking exhaust, and ventilation timing guidance.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('education')}
            className="text-left rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-5 hover:border-[#3478F6]/50 transition-colors cursor-pointer"
          >
            <CloudSun className="h-5 w-5 text-[#3478F6]" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
              Smog Science &amp; Quiz
            </h2>
            <p className="mt-1 text-sm text-[#142B3D]/65 dark:text-[#EDF4FA]/65">
              Understand temperature inversions, PM2.5 health risks, and test your knowledge.
            </p>
          </button>
        </div>
      </div>
    );
  }

  // Loading Skeleton
  if (loading && !air) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading air quality data">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-72 rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6 animate-pulse">
            <div className="h-4 w-40 rounded bg-[#142B3D]/10 dark:bg-white/10" />
            <div className="mt-6 h-36 w-56 mx-auto rounded-full bg-[#142B3D]/8 dark:bg-white/8" />
            <div className="mt-6 h-4 w-3/4 rounded bg-[#142B3D]/10 dark:bg-white/10" />
          </div>
          <div className="lg:col-span-5 h-72 rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6 animate-pulse">
            <div className="h-4 w-32 rounded bg-[#142B3D]/10 dark:bg-white/10" />
            <div className="mt-6 grid grid-cols-2 gap-4">
              <div className="h-16 rounded-xl bg-[#142B3D]/8 dark:bg-white/8" />
              <div className="h-16 rounded-xl bg-[#142B3D]/8 dark:bg-white/8" />
              <div className="h-16 rounded-xl bg-[#142B3D]/8 dark:bg-white/8" />
              <div className="h-16 rounded-xl bg-[#142B3D]/8 dark:bg-white/8" />
            </div>
          </div>
        </div>
        <div className="h-80 rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6 animate-pulse" />
      </div>
    );
  }

  const locationSubtitle = location
    ? [location.admin1, location.country].filter(Boolean).join(', ')
    : '';
  const updatedTime = air
    ? new Date(air.fetchedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : '—';

  const weatherImpactText = weather
    ? explainWeatherPollutionImpact(
        weather.temperatureC,
        weather.humidityPct,
        weather.windSpeedKmh,
        weather.weatherCode
      )
    : 'Weather data is currently unavailable for dispersion analysis.';

  return (
    <div className="space-y-6">
      {geoError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-900 dark:text-amber-200"
        >
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{geoError}</span>
        </div>
      )}

      {error && !air && (
        <div
          role="alert"
          className="rounded-2xl border border-red-500/30 bg-red-50 dark:bg-red-950/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <h2 className="text-base font-semibold text-red-900 dark:text-red-200">
              Unable to load live air quality data
            </h2>
            <p className="mt-1 text-sm text-red-800/80 dark:text-red-300/80">{error}</p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </div>
      )}

      {/* Primary Hero Row: Main AQI Card + Weather Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Main AQI Card (Focal Anchor) */}
        <section
          aria-label="Current Air Quality Index"
          className="lg:col-span-7 rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6 flex flex-col justify-between"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
                <span>{standard === 'eu' ? 'European AQI Scale' : 'US EPA AQI Scale'}</span>
                <span aria-hidden="true">&middot;</span>
                <span className="tabular-nums">Updated {updatedTime}</span>
                {air?.usAqiCalculated && standard === 'us' && (
                  <>
                    <span aria-hidden="true">&middot;</span>
                    <span>EPA Breakpoint Computed</span>
                  </>
                )}
              </div>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#142B3D] dark:text-[#EDF4FA]">
                {location?.name}
                {locationSubtitle ? (
                  <span className="font-normal text-[#142B3D]/60 dark:text-[#EDF4FA]/60 text-lg">
                    {' '}
                    — {locationSubtitle}
                  </span>
                ) : null}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <span
                className="inline-block h-3 w-3 rounded-full shrink-0"
                style={{ backgroundColor: category.color }}
                aria-hidden="true"
              />
              <span className="text-sm font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
                {category.label}
              </span>
              <span className="text-xs font-mono tabular-nums text-[#142B3D]/55 dark:text-[#EDF4FA]/55">
                ({category.rangeText})
              </span>
            </div>
          </div>

          <div className="my-5 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
            <div className="sm:col-span-5">
              <AqiGauge value={activeAqi} category={category} standard={standard} />
            </div>
            <div className="sm:col-span-7 space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#142B3D]/55 dark:text-[#EDF4FA]/55">
                  What this level means
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#142B3D] dark:text-[#EDF4FA]/90">
                  {category.meaning}
                </p>
              </div>
              <div className="pt-3 border-t border-[#142B3D]/8 dark:border-white/10">
                <p className="text-xs font-semibold text-[#142B3D]/55 dark:text-[#EDF4FA]/55">
                  Main health precaution
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#142B3D] dark:text-[#EDF4FA]/90">
                  {category.precaution}
                </p>
              </div>
              {air?.dominantPollutant && (
                <div className="flex items-center gap-2 text-xs text-[#142B3D]/65 dark:text-[#EDF4FA]/65">
                  <span>Primary driver:</span>
                  <span className="font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
                    {POLLUTANT_METADATA[air.dominantPollutant].label} (
                    {POLLUTANT_METADATA[air.dominantPollutant].formula})
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-[#142B3D]/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
              <span>0–50 Good</span>
              <span>51–100 Moderate</span>
              <span>101–150 Sensitive</span>
              <span>151–200 Unhealthy</span>
              <span>201–300 Very Unhealthy</span>
              <span>301+ Hazardous</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3478F6] hover:underline whitespace-nowrap cursor-pointer"
            >
              Ask AI about today&rsquo;s air
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Weather & Dispersion Card */}
        <section
          aria-label="Current Weather and Pollution Dispersion"
          className="lg:col-span-5 rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
                Weather &amp; Dispersion
              </h2>
              <span className="text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
                {describeWmoWeatherCode(weather?.weatherCode ?? null)}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5">
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
                  <Thermometer className="h-3.5 w-3.5 text-[#3478F6]" aria-hidden="true" />
                  <span>Temperature</span>
                </div>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#142B3D] dark:text-[#EDF4FA]">
                  {formatTemp(weather?.temperatureC ?? null, preferences.units)}
                </p>
                {weather?.apparentTempC !== null && weather?.apparentTempC !== undefined && (
                  <p className="text-xs text-[#142B3D]/55 dark:text-[#EDF4FA]/55 tabular-nums">
                    Feels like {formatTemp(weather.apparentTempC, preferences.units)}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
                  <Droplets className="h-3.5 w-3.5 text-[#3478F6]" aria-hidden="true" />
                  <span>Humidity</span>
                </div>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#142B3D] dark:text-[#EDF4FA]">
                  {weather?.humidityPct !== null && weather?.humidityPct !== undefined
                    ? `${Math.round(weather.humidityPct)}%`
                    : 'Unavailable'}
                </p>
                <p className="text-xs text-[#142B3D]/55 dark:text-[#EDF4FA]/55">Relative moisture</p>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
                  <Wind className="h-3.5 w-3.5 text-[#3478F6]" aria-hidden="true" />
                  <span>Wind Speed</span>
                </div>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#142B3D] dark:text-[#EDF4FA]">
                  {formatWind(weather?.windSpeedKmh ?? null, preferences.units)}
                </p>
                <p className="text-xs text-[#142B3D]/55 dark:text-[#EDF4FA]/55">At 10 m height</p>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
                  <Compass className="h-3.5 w-3.5 text-[#3478F6]" aria-hidden="true" />
                  <span>Wind Direction</span>
                </div>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#142B3D] dark:text-[#EDF4FA]">
                  {windDirectionLabel(weather?.windDirectionDeg ?? null)}
                </p>
                {weather?.surfacePressureHpa !== null &&
                  weather?.surfacePressureHpa !== undefined && (
                    <p className="text-xs text-[#142B3D]/55 dark:text-[#EDF4FA]/55 tabular-nums">
                      {Math.round(weather.surfacePressureHpa)} hPa pressure
                    </p>
                  )}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#142B3D]/8 dark:border-white/10">
            <p className="text-xs font-semibold text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
              How current weather affects pollution
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#142B3D]/80 dark:text-[#EDF4FA]/80">
              {weatherImpactText}
            </p>
          </div>
        </section>
      </div>

      {/* Interactive AQI Forecast Chart */}
      <section
        aria-label="Hourly AQI Forecast Trend"
        className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
              Hourly {standard === 'eu' ? 'European' : 'US'} AQI Forecast
            </h2>
            <p className="mt-0.5 text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
              {air?.isDemo
                ? 'Demo Mode sample forecast curve (not live measurements)'
                : `Real Open-Meteo hourly air quality forecast for ${location?.name ?? 'selected location'}`}
            </p>
          </div>

          <div
            role="group"
            aria-label="Forecast horizon"
            className="inline-flex items-center gap-1 rounded-xl bg-[#F4F7FA] dark:bg-[#0B1520] p-1 self-start sm:self-auto"
          >
            <button
              type="button"
              onClick={() => setForecastRange('24h')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                effectiveRange === '24h'
                  ? 'bg-white dark:bg-[#1A2E42] text-[#142B3D] dark:text-white shadow-xs'
                  : 'text-[#142B3D]/65 dark:text-[#EDF4FA]/65 hover:text-[#142B3D] dark:hover:text-white'
              }`}
            >
              Next 24 Hours
            </button>
            {has48h && (
              <button
                type="button"
                onClick={() => setForecastRange('48h')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  effectiveRange === '48h'
                    ? 'bg-white dark:bg-[#1A2E42] text-[#142B3D] dark:text-white shadow-xs'
                    : 'text-[#142B3D]/65 dark:text-[#EDF4FA]/65 hover:text-[#142B3D] dark:hover:text-white'
                }`}
              >
                Next 48 Hours
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 h-64 sm:h-72 w-full">
          {chartData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
              Hourly forecast data is unavailable for this location right now.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="aqiGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3478F6" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#3478F6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={preferences.theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(20,43,61,0.08)'}
                />
                {standard === 'us' && (
                  <>
                    <ReferenceArea y1={0} y2={50} fill="#16A34A" fillOpacity={0.05} />
                    <ReferenceArea y1={50} y2={100} fill="#CA8A04" fillOpacity={0.05} />
                    <ReferenceArea y1={100} y2={150} fill="#EA580C" fillOpacity={0.06} />
                    <ReferenceArea y1={150} y2={chartMaxY} fill="#DC2626" fillOpacity={0.06} />
                  </>
                )}
                <XAxis
                  dataKey="shortLabel"
                  tick={{
                    fontSize: 11,
                    fill: preferences.theme === 'dark' ? '#9CB3C9' : '#536A7E',
                  }}
                  tickLine={false}
                  axisLine={false}
                  interval={effectiveRange === '48h' ? 5 : 2}
                />
                <YAxis
                  domain={[0, chartMaxY]}
                  tick={{
                    fontSize: 11,
                    fill: preferences.theme === 'dark' ? '#9CB3C9' : '#536A7E',
                  }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const pt = payload[0].payload as (typeof chartData)[number];
                    return (
                      <div className="rounded-xl border border-[#142B3D]/15 dark:border-white/15 bg-white dark:bg-[#112030] px-3.5 py-2.5 shadow-md text-xs">
                        <p className="font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
                          {pt.fullLabel}
                        </p>
                        <div className="mt-1.5 flex items-center gap-2">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: pt.categoryColor }}
                          />
                          <span className="font-mono font-bold tabular-nums text-[#142B3D] dark:text-[#EDF4FA]">
                            {standard === 'eu' ? 'EAQI' : 'US AQI'} {pt.aqi ?? 'N/A'}
                          </span>
                          <span className="text-[#142B3D]/65 dark:text-[#EDF4FA]/65">
                            ({pt.categoryLabel})
                          </span>
                        </div>
                        {pt.pm2_5 !== null && (
                          <p className="mt-1 font-mono tabular-nums text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                            PM2.5: {pt.pm2_5.toFixed(1)} µg/m³
                          </p>
                        )}
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="aqi"
                  stroke="#3478F6"
                  strokeWidth={2.5}
                  fill="url(#aqiGradient)"
                  dot={false}
                  activeDot={{ r: 5, fill: '#3478F6', stroke: '#FFFFFF', strokeWidth: 2 }}
                  connectNulls
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* Individual Pollutants Grid */}
      <section aria-label="Individual Pollutant Concentrations">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
              Pollutant Breakdown
            </h2>
            <p className="text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
              Select any pollutant to inspect sources, health relevance, and practical precautions.
            </p>
          </div>
          <span className="text-xs text-[#142B3D]/55 dark:text-[#EDF4FA]/55">
            Missing measurements are marked &ldquo;Data unavailable&rdquo;
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {pollutants.map((p) => {
            const subCat = getUsAqiCategory(p.subIndexUsAqi);
            const isOpen = expandedPollutant === p.key;

            return (
              <article
                key={p.key}
                className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[#142B3D]/55 dark:text-[#EDF4FA]/55">
                        {p.label}
                      </p>
                      <h3 className="mt-0.5 text-lg font-bold text-[#142B3D] dark:text-[#EDF4FA]">
                        {p.formula}
                      </h3>
                    </div>
                    <div className="text-right">
                      {p.value !== null ? (
                        <>
                          <p className="font-mono text-xl font-bold tabular-nums text-[#142B3D] dark:text-[#EDF4FA]">
                            {p.value >= 100 ? Math.round(p.value) : p.value.toFixed(1)}{' '}
                            <span className="text-xs font-normal text-[#142B3D]/55 dark:text-[#EDF4FA]/55">
                              {p.unit}
                            </span>
                          </p>
                          <div className="mt-0.5 flex items-center justify-end gap-1.5 text-xs">
                            <span
                              className="inline-block h-2 w-2 rounded-full"
                              style={{ backgroundColor: subCat.color }}
                              aria-hidden="true"
                            />
                            <span className="text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                              {subCat.shortLabel}
                            </span>
                          </div>
                        </>
                      ) : (
                        <p className="text-xs font-medium text-[#142B3D]/50 dark:text-[#EDF4FA]/50">
                          Data unavailable
                        </p>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-[#142B3D]/75 dark:text-[#EDF4FA]/75">
                    {p.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#142B3D]/8 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setExpandedPollutant(isOpen ? null : p.key)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between text-xs font-semibold text-[#3478F6] hover:underline cursor-pointer"
                  >
                    <span>{isOpen ? 'Hide sources & precaution' : 'View sources & precaution'}</span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  {isOpen && (
                    <dl className="mt-3 space-y-2.5 text-xs leading-relaxed">
                      <div>
                        <dt className="font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
                          Main sources
                        </dt>
                        <dd className="mt-0.5 text-[#142B3D]/75 dark:text-[#EDF4FA]/75">
                          {p.sources}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
                          Why elevated levels matter
                        </dt>
                        <dd className="mt-0.5 text-[#142B3D]/75 dark:text-[#EDF4FA]/75">
                          {p.whyItMatters}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
                          Practical precaution
                        </dt>
                        <dd className="mt-0.5 text-[#142B3D]/75 dark:text-[#EDF4FA]/75">
                          {p.precaution}
                        </dd>
                      </div>
                    </dl>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Action Shortcuts */}
      <section aria-label="Next Steps" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('routine')}
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-[#DDF3FF]/50 dark:bg-[#142638] p-5 text-left hover:border-[#3478F6] transition-colors cursor-pointer"
        >
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#3478F6]">
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
              <span>Daily Routine Planner</span>
            </div>
            <p className="mt-1.5 text-sm font-medium text-[#142B3D] dark:text-[#EDF4FA]">
              Build a smog-smart schedule from today&rsquo;s forecast
            </p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#3478F6]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('transport')}
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-[#D9F5E8]/60 dark:bg-[#122925] p-5 text-left hover:border-[#16A34A] transition-colors cursor-pointer"
        >
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#15803D] dark:text-emerald-400">
              <Navigation className="h-4 w-4" aria-hidden="true" />
              <span>Low-Emission Transport</span>
            </div>
            <p className="mt-1.5 text-sm font-medium text-[#142B3D] dark:text-[#EDF4FA]">
              Compare commute exposure &amp; estimated CO₂ savings
            </p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#15803D] dark:text-emerald-400" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('indoor')}
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-5 text-left hover:border-[#3478F6] transition-colors cursor-pointer"
        >
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#3478F6]">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <span>Indoor Air Quality Guide</span>
            </div>
            <p className="mt-1.5 text-sm font-medium text-[#142B3D] dark:text-[#EDF4FA]">
              HEPA filtration, cooking exhaust &amp; ventilation tips
            </p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#3478F6]" aria-hidden="true" />
        </button>
      </section>
    </div>
  );
};
