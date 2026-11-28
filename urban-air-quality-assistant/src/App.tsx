import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  CalendarClock,
  Home,
  LayoutDashboard,
  Leaf,
  MapPin,
  Menu,
  MessageSquare,
  Moon,
  Navigation,
  RefreshCw,
  Settings,
  Sun,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import type {
  AirQualityData,
  AssistantMessage,
  EmissionFactors,
  ImpactRecord,
  LocationInfo,
  NavSection,
  SavedRoutineState,
  UserPreferences,
  UserRoutineProfile,
  WeatherData,
} from './types';
import {
  buildDemoAirQuality,
  buildDemoWeather,
  fetchAirQuality,
  fetchWeather,
  reverseGeocodeCoords,
} from './services/openMeteo';
import { getUsAqiCategory } from './utils/aqi';
import {
  clearAllAppStorage,
  DEFAULT_EMISSION_FACTORS,
  DEFAULT_PREFERENCES,
  DEFAULT_ROUTINE_PROFILE,
  loadInitialEmissionFactors,
  loadInitialImpactRecords,
  loadInitialLocation,
  loadInitialPreferences,
  loadInitialProfile,
  loadInitialRoutine,
  saveToStorage,
  STORAGE_KEYS,
} from './utils/storage';
import { LocationSearch } from './components/LocationSearch';
import { DashboardView } from './components/DashboardView';
import { AiAssistantView } from './components/AiAssistantView';
import { RoutinePlannerView } from './components/RoutinePlannerView';
import { IndoorGuideView } from './components/IndoorGuideView';
import { TransportAdvisorView } from './components/TransportAdvisorView';
import { ImpactTrackerView } from './components/ImpactTrackerView';
import { EducationView } from './components/EducationView';
import { CommunityView } from './components/CommunityView';
import { SettingsView } from './components/SettingsView';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'assistant', label: 'AI Assistant', icon: MessageSquare },
  { id: 'routine', label: 'Daily Routine', icon: CalendarClock },
  { id: 'indoor', label: 'Indoor Air Guide', icon: Home },
  { id: 'transport', label: 'Transport Advisor', icon: Navigation },
  { id: 'impact', label: 'Impact Tracker', icon: TrendingUp },
  { id: 'education', label: 'Education & Quiz', icon: BookOpen },
  { id: 'community', label: 'Community', icon: Users },
  { id: 'settings', label: 'Alerts & Settings', icon: Settings },
];

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [location, setLocation] = useState<LocationInfo | null>(() => loadInitialLocation());
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadInitialPreferences());
  const [profile, setProfile] = useState<UserRoutineProfile>(() => loadInitialProfile());
  const [savedRoutine, setSavedRoutine] = useState<SavedRoutineState | null>(() => loadInitialRoutine());
  const [impactRecords, setImpactRecords] = useState<ImpactRecord[]>(() => loadInitialImpactRecords());
  const [emissionFactors, setEmissionFactors] = useState<EmissionFactors>(() =>
    loadInitialEmissionFactors()
  );

  const [air, setAir] = useState<AirQualityData | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const [assistantMessages, setAssistantMessages] = useState<AssistantMessage[]>([]);
  const [alertBanner, setAlertBanner] = useState<{ title: string; detail: string } | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  const dataAbortRef = useRef<AbortController | null>(null);
  const lastNotifiedRef = useRef<string | null>(null);

  // Sync light/dark theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveToStorage(STORAGE_KEYS.PREFERENCES, preferences);
  }, [preferences]);

  const evaluateAlerts = useCallback(
    (loc: LocationInfo, airData: AirQualityData, prefs: UserPreferences) => {
      if (!prefs.alerts.enabled || airData.usAqi === null) {
        setAlertBanner(null);
        return;
      }

      if (airData.usAqi >= prefs.alerts.thresholdUsAqi) {
        const cat = getUsAqiCategory(airData.usAqi);
        const demoPrefix = airData.isDemo ? '[Demo Mode Sample] ' : '';
        const title = `${demoPrefix}AQI Alert for ${loc.name}: US AQI ${airData.usAqi} (${cat.label})`;
        const detail = `Current US AQI exceeds your configured threshold of ${prefs.alerts.thresholdUsAqi}. ${cat.precaution}`;
        setAlertBanner({ title, detail });

        // Browser notification only if explicitly enabled & granted & live data
        const notifyKey = `${loc.id}-${airData.usAqi}-${prefs.alerts.thresholdUsAqi}`;
        if (
          !airData.isDemo &&
          prefs.alerts.browserNotifications &&
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted' &&
          lastNotifiedRef.current !== notifyKey
        ) {
          lastNotifiedRef.current = notifyKey;
          try {
            new Notification(title, { body: detail });
          } catch {
            // Ignore browser notification runtime restrictions inside iframes
          }
        }
      } else {
        setAlertBanner(null);
      }
    },
    []
  );

  const loadLocationData = useCallback(
    async (loc: LocationInfo, clearPrevious: boolean) => {
      dataAbortRef.current?.abort();
      const controller = new AbortController();
      dataAbortRef.current = controller;

      setLoading(true);
      setFetchError(null);
      if (clearPrevious) {
        // Ensure old location data is never left visible after selecting a new city
        setAir(null);
        setWeather(null);
      }

      try {
        const [airResult, weatherResult] = await Promise.allSettled([
          fetchAirQuality(loc.latitude, loc.longitude, controller.signal),
          fetchWeather(loc.latitude, loc.longitude, controller.signal),
        ]);

        if (controller.signal.aborted) return;

        if (airResult.status === 'fulfilled') {
          setAir(airResult.value);
          if (weatherResult.status === 'fulfilled') {
            setWeather(weatherResult.value);
          } else {
            setWeather(null);
          }
          setFetchError(null);
          evaluateAlerts(loc, airResult.value, preferences);
        } else {
          // Live air quality failed -> clearly labeled Demo Mode fallback
          const reason =
            airResult.reason instanceof Error
              ? airResult.reason.message
              : 'Network error fetching live air quality.';
          setFetchError(reason);
          const demoAir = buildDemoAirQuality();
          const demoWeather =
            weatherResult.status === 'fulfilled' ? weatherResult.value : buildDemoWeather();
          setAir(demoAir);
          setWeather(demoWeather);
          evaluateAlerts(loc, demoAir, preferences);
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setFetchError(err instanceof Error ? err.message : 'Unable to fetch environmental data.');
        const demoAir = buildDemoAirQuality();
        setAir(demoAir);
        setWeather(buildDemoWeather());
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [evaluateAlerts, preferences]
  );

  // Fetch data whenever selected location changes
  useEffect(() => {
    if (!location) return;
    loadLocationData(location, true);
    return () => {
      dataAbortRef.current?.abort();
    };
  }, [location?.id]);

  // Re-evaluate alert banner if user changes threshold
  useEffect(() => {
    if (location && air) {
      evaluateAlerts(location, air, preferences);
    }
  }, [preferences.alerts.enabled, preferences.alerts.thresholdUsAqi]);

  // Optional periodic refresh while tab is open
  useEffect(() => {
    if (!location) return;
    if (preferences.alerts.frequency === 'on_open') return;
    const ms = preferences.alerts.frequency === 'every_30m' ? 30 * 60 * 1000 : 60 * 60 * 1000;
    const id = setInterval(() => {
      loadLocationData(location, false);
    }, ms);
    return () => clearInterval(id);
  }, [location, preferences.alerts.frequency, loadLocationData]);

  const handleSelectLocation = (loc: LocationInfo) => {
    setGeoError(null);
    setLocation(loc);
    saveToStorage(STORAGE_KEYS.LOCATION, loc);
  };

  const handleRequestGeolocation = () => {
    setGeoError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Browser geolocation is not supported on this device. Please search for your city manually.');
      return;
    }

    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const resolved = await reverseGeocodeCoords(pos.coords.latitude, pos.coords.longitude);
          handleSelectLocation(resolved);
        } finally {
          setGeoLoading(false);
        }
      },
      (err) => {
        setGeoLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError(
            'Location permission was denied. You can search for any city, town, or region manually above.'
          );
        } else if (err.code === err.TIMEOUT) {
          setGeoError('Location request timed out. Please try again or search your city manually.');
        } else {
          setGeoError('Unable to determine your current location. Please select a city manually.');
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  const handleRefresh = () => {
    if (!location || loading) return;
    loadLocationData(location, false);
  };

  const handleToggleTheme = () => {
    setPreferences((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleUpdateProfile = (next: UserRoutineProfile) => {
    setProfile(next);
    saveToStorage(STORAGE_KEYS.ROUTINE_PROFILE, next);
  };

  const handleSaveRoutine = (next: SavedRoutineState) => {
    setSavedRoutine(next);
    saveToStorage(STORAGE_KEYS.SAVED_ROUTINE, next);
  };

  const handleAddImpactRecord = (rec: ImpactRecord) => {
    setImpactRecords((prev) => {
      const next = [rec, ...prev];
      saveToStorage(STORAGE_KEYS.IMPACT_RECORDS, next);
      return next;
    });
  };

  const handleDeleteImpactRecord = (id: string) => {
    setImpactRecords((prev) => {
      const next = prev.filter((r) => r.id !== id);
      saveToStorage(STORAGE_KEYS.IMPACT_RECORDS, next);
      return next;
    });
  };

  const handleUpdateEmissionFactors = (next: EmissionFactors) => {
    setEmissionFactors(next);
    saveToStorage(STORAGE_KEYS.EMISSION_FACTORS, next);
  };

  const handleRequestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setNotificationPermission(result);
      if (result === 'granted') {
        setPreferences((prev) => ({
          ...prev,
          alerts: { ...prev.alerts, browserNotifications: true },
        }));
      }
    } catch {
      setNotificationPermission(Notification.permission);
    }
  };

  const handleTriggerTestAlert = () => {
    setAlertBanner({
      title: `Test AQI Alert (Threshold: US AQI ${preferences.alerts.thresholdUsAqi})`,
      detail:
        'This is how in-app air quality alerts appear when live AQI exceeds your configured threshold.',
    });
  };

  const handleClearAllData = () => {
    clearAllAppStorage();
    setLocation(null);
    setAir(null);
    setWeather(null);
    setFetchError(null);
    setAlertBanner(null);
    setPreferences(DEFAULT_PREFERENCES);
    setProfile(DEFAULT_ROUTINE_PROFILE);
    setSavedRoutine(null);
    setImpactRecords([]);
    setEmissionFactors(DEFAULT_EMISSION_FACTORS);
    setAssistantMessages([]);
    setActiveNav('dashboard');
  };

  const navigateTo = (section: NavSection) => {
    setActiveNav(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex bg-[#F4F7FA] dark:bg-[#0B1520] text-[#142B3D] dark:text-[#EDF4FA] transition-colors duration-200">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#0F1C2B] z-30">
        <div className="flex h-16 items-center gap-2.5 px-5 border-b border-[#142B3D]/8 dark:border-white/10">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DDF3FF] dark:bg-[#19304A] text-[#3478F6]">
            <Leaf className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="font-display text-sm font-bold tracking-tight text-[#142B3D] dark:text-[#EDF4FA] leading-tight">
            Urban Air Quality Assistant
          </span>
        </div>

        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#DDF3FF]/80 dark:bg-[#182E46] text-[#142B3D] dark:text-white font-semibold'
                    : 'text-[#142B3D]/70 dark:text-[#EDF4FA]/70 hover:bg-[#F4F7FA] dark:hover:bg-[#152536] hover:text-[#142B3D] dark:hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[#3478F6]' : 'text-[#142B3D]/50 dark:text-[#EDF4FA]/50'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Current Location Footer inside Sidebar */}
        <div className="p-4 border-t border-[#142B3D]/8 dark:border-white/10 text-xs">
          <div className="flex items-center gap-2 text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#3478F6]" aria-hidden="true" />
            <span className="truncate font-medium text-[#142B3D] dark:text-[#EDF4FA]">
              {location ? location.name : 'No city selected'}
            </span>
          </div>
          {air && air.usAqi !== null && (
            <p className="mt-1 pl-5 font-mono text-[11px] tabular-nums text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
              {preferences.aqiStandard === 'eu'
                ? `EAQI ${air.euAqi ?? '—'}`
                : `US AQI ${air.usAqi}`}
              {air.isDemo ? ' · Demo' : ''}
            </p>
          )}
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[82vw] flex-col bg-white dark:bg-[#0F1C2B] border-r border-[#142B3D]/10 dark:border-white/10 shadow-xl">
            <div className="flex h-16 items-center justify-between px-4 border-b border-[#142B3D]/8 dark:border-white/10">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DDF3FF] dark:bg-[#19304A] text-[#3478F6]">
                  <Leaf className="h-4 w-4" />
                </div>
                <span className="font-display text-sm font-bold text-[#142B3D] dark:text-[#EDF4FA]">
                  Urban Air Quality
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#142B3D]/70 dark:text-[#EDF4FA]/70 hover:bg-[#F4F7FA] dark:hover:bg-[#1A2E42]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav aria-label="Mobile navigation" className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#DDF3FF]/80 dark:bg-[#182E46] text-[#142B3D] dark:text-white font-semibold'
                        : 'text-[#142B3D]/75 dark:text-[#EDF4FA]/75 hover:bg-[#F4F7FA] dark:hover:bg-[#152536]'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? 'text-[#3478F6]' : ''}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-20 border-b border-[#142B3D]/10 dark:border-white/10 bg-white/95 dark:bg-[#0F1C2B]/95 backdrop-blur-xs">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
            {/* Mobile Hamburger + Compact Brand */}
            <div className="flex items-center gap-2 lg:hidden shrink-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#142B3D]/12 dark:border-white/12 text-[#142B3D] dark:text-[#EDF4FA]"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Leaf className="h-5 w-5 text-[#3478F6]" aria-hidden="true" />
            </div>

            {/* Working Location Search */}
            <div className="flex-1 max-w-xl min-w-0">
              <LocationSearch
                currentLocation={location}
                onSelectLocation={handleSelectLocation}
                onRequestGeolocation={handleRequestGeolocation}
                geoLoading={geoLoading}
                compact
              />
            </div>

            {/* Right Controls: Refresh + Theme Toggle */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={!location || loading}
                title="Refresh air quality and weather data"
                aria-label="Refresh air quality and weather data"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-white dark:bg-[#112030] text-[#142B3D] dark:text-[#EDF4FA] hover:bg-[#DDF3FF]/50 dark:hover:bg-[#1A2E42] transition-colors disabled:opacity-45 cursor-pointer"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? 'animate-spin text-[#3478F6]' : ''}`}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={handleToggleTheme}
                title={preferences.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                aria-label={
                  preferences.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
                }
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-white dark:bg-[#112030] text-[#142B3D] dark:text-[#EDF4FA] hover:bg-[#DDF3FF]/50 dark:hover:bg-[#1A2E42] transition-colors cursor-pointer"
              >
                {preferences.theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4 text-[#3478F6]" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 space-y-5">
          {/* Clearly Labeled DEMO MODE Banner (ONLY when live API failed) */}
          {air?.isDemo && (
            <div
              role="status"
              className="rounded-2xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 text-sm text-amber-950 dark:text-amber-100">
                <AlertTriangle className="h-5 w-5 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="font-bold">
                    DEMO MODE — Sample Data Active (Not Live Measurements)
                  </p>
                  <p className="text-xs text-amber-900/80 dark:text-amber-200/80 mt-0.5">
                    Live Open-Meteo telemetry could not be loaded ({fetchError ?? 'connection error'}).
                    Displayed numbers are sample winter smog data for demonstration only.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={loading}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 text-xs font-semibold text-white hover:bg-amber-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Retry Live Data</span>
              </button>
            </div>
          )}

          {/* In-App AQI Threshold Alert Banner */}
          {alertBanner && (
            <div
              role="alert"
              className="rounded-2xl border border-red-500/35 bg-red-50 dark:bg-red-950/40 px-4 py-3.5 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 text-sm text-red-950 dark:text-red-100">
                <Bell className="h-5 w-5 mt-0.5 shrink-0 text-red-600 dark:text-red-400" />
                <div>
                  <p className="font-semibold">{alertBanner.title}</p>
                  <p className="mt-0.5 text-xs text-red-900/85 dark:text-red-200/85">
                    {alertBanner.detail}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAlertBanner(null)}
                aria-label="Dismiss AQI alert"
                className="rounded-lg p-1 text-red-800/70 dark:text-red-200/70 hover:bg-red-100 dark:hover:bg-red-900/40 shrink-0 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Active Section View */}
          {activeNav === 'dashboard' && (
            <DashboardView
              location={location}
              air={air}
              weather={weather}
              loading={loading}
              error={fetchError}
              geoError={geoError}
              geoLoading={geoLoading}
              preferences={preferences}
              onSelectLocation={handleSelectLocation}
              onRequestGeolocation={handleRequestGeolocation}
              onRefresh={handleRefresh}
              onNavigate={navigateTo}
            />
          )}

          {activeNav === 'assistant' && (
            <AiAssistantView
              location={location}
              air={air}
              weather={weather}
              profile={profile}
              messages={assistantMessages}
              onUpdateMessages={setAssistantMessages}
            />
          )}

          {activeNav === 'routine' && (
            <RoutinePlannerView
              location={location}
              air={air}
              weather={weather}
              profile={profile}
              savedRoutine={savedRoutine}
              onUpdateProfile={handleUpdateProfile}
              onSaveRoutine={handleSaveRoutine}
            />
          )}

          {activeNav === 'indoor' && <IndoorGuideView location={location} air={air} />}

          {activeNav === 'transport' && (
            <TransportAdvisorView
              location={location}
              air={air}
              units={preferences.units}
              emissionFactors={emissionFactors}
              onUpdateEmissionFactors={handleUpdateEmissionFactors}
              onLogImpactRecord={handleAddImpactRecord}
            />
          )}

          {activeNav === 'impact' && (
            <ImpactTrackerView
              records={impactRecords}
              emissionFactors={emissionFactors}
              theme={preferences.theme}
              onAddRecord={handleAddImpactRecord}
              onDeleteRecord={handleDeleteImpactRecord}
            />
          )}

          {activeNav === 'education' && <EducationView />}

          {activeNav === 'community' && <CommunityView location={location} air={air} />}

          {activeNav === 'settings' && (
            <SettingsView
              preferences={preferences}
              location={location}
              notificationPermission={notificationPermission}
              onUpdatePreferences={setPreferences}
              onRequestNotificationPermission={handleRequestNotificationPermission}
              onTriggerTestAlert={handleTriggerTestAlert}
              onClearAllData={handleClearAllData}
              onNavigate={navigateTo}
            />
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="border-t border-[#142B3D]/8 dark:border-white/10 py-5 px-4 sm:px-6">
          <div className="mx-auto max-w-6xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#142B3D]/55 dark:text-[#EDF4FA]/55">
            <span>Urban Air Quality Assistant — Environmental Health &amp; Low-Emission Guidance</span>
            <span>
              Air quality &amp; weather data via Open-Meteo &middot; Informational guidance only
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
