import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  Database,
  Info,
  Moon,
  Sun,
  Trash2,
} from 'lucide-react';
import type {
  LocationInfo,
  NavSection,
  UserPreferences,
} from '../types';
import { getUsAqiCategory } from '../utils/aqi';

interface SettingsViewProps {
  preferences: UserPreferences;
  location: LocationInfo | null;
  notificationPermission: NotificationPermission | 'unsupported';
  onUpdatePreferences: (next: UserPreferences) => void;
  onRequestNotificationPermission: () => void;
  onTriggerTestAlert: () => void;
  onClearAllData: () => void;
  onNavigate: (section: NavSection) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  preferences,
  location,
  notificationPermission,
  onUpdatePreferences,
  onRequestNotificationPermission,
  onTriggerTestAlert,
  onClearAllData,
  onNavigate,
}) => {
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const thresholdCategory = getUsAqiCategory(preferences.alerts.thresholdUsAqi);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#142B3D] dark:text-[#EDF4FA]">
          Alerts &amp; Settings
        </h1>
        <p className="mt-1 text-sm text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
          Configure AQI alert thresholds, display units, theme, and saved local preferences. No
          account or login is required.
        </p>
      </section>

      {/* AQI Alert System */}
      <section className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bell className="h-5 w-5 text-[#3478F6]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
              AQI Alert Preferences
            </h2>
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#142B3D] dark:text-[#EDF4FA] cursor-pointer">
            <input
              type="checkbox"
              checked={preferences.alerts.enabled}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  alerts: { ...preferences.alerts, enabled: e.target.checked },
                })
              }
              className="h-4 w-4 rounded border-[#142B3D]/25 text-[#3478F6]"
            />
            <span>Enable in-app AQI alerts</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                US AQI Alert Threshold
              </span>
              <span className="font-mono font-bold tabular-nums text-[#142B3D] dark:text-[#EDF4FA]">
                {preferences.alerts.thresholdUsAqi} ({thresholdCategory.shortLabel})
              </span>
            </div>
            <input
              type="range"
              min={50}
              max={300}
              step={10}
              value={preferences.alerts.thresholdUsAqi}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  alerts: { ...preferences.alerts, thresholdUsAqi: Number(e.target.value) },
                })
              }
              aria-label="US AQI alert threshold"
              className="mt-3 w-full accent-[#3478F6]"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {[100, 150, 200, 250].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    onUpdatePreferences({
                      ...preferences,
                      alerts: { ...preferences.alerts, thresholdUsAqi: preset },
                    })
                  }
                  className={`rounded-lg border px-2.5 py-1 text-xs font-mono tabular-nums cursor-pointer ${
                    preferences.alerts.thresholdUsAqi === preset
                      ? 'border-[#3478F6] bg-[#DDF3FF]/70 dark:bg-[#19304A] font-semibold'
                      : 'border-[#142B3D]/12 dark:border-white/12 text-[#142B3D]/70 dark:text-[#EDF4FA]/70'
                  }`}
                >
                  AQI {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <label className="block">
              <span className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                Check frequency (while website is open)
              </span>
              <select
                value={preferences.alerts.frequency}
                onChange={(e) =>
                  onUpdatePreferences({
                    ...preferences,
                    alerts: {
                      ...preferences.alerts,
                      frequency: e.target.value as UserPreferences['alerts']['frequency'],
                    },
                  })
                }
                className="mt-1.5 w-full h-10 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#0B1520] px-3 text-sm text-[#142B3D] dark:text-[#EDF4FA]"
              >
                <option value="on_open">When opened or manually refreshed</option>
                <option value="every_30m">Every 30 minutes while tab is open</option>
                <option value="every_60m">Every 60 minutes while tab is open</option>
              </select>
            </label>

            <div className="text-xs text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
              <span>Monitored location: </span>
              <strong className="text-[#142B3D] dark:text-[#EDF4FA]">
                {location ? `${location.name}${location.country ? `, ${location.country}` : ''}` : 'None selected yet'}
              </strong>
            </div>
          </div>
        </div>

        {/* Browser Notifications */}
        <div className="pt-4 border-t border-[#142B3D]/8 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
              Browser Notifications
            </p>
            <p className="text-xs text-[#142B3D]/65 dark:text-[#EDF4FA]/65">
              Permission status:{' '}
              <strong className="capitalize">
                {notificationPermission === 'unsupported'
                  ? 'Not supported in this browser'
                  : notificationPermission}
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {notificationPermission !== 'unsupported' && notificationPermission !== 'granted' && (
              <button
                type="button"
                onClick={onRequestNotificationPermission}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#3478F6] px-4 text-xs font-semibold text-white hover:bg-[#2563EB] transition-colors cursor-pointer"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>Request Notification Permission</span>
              </button>
            )}

            {notificationPermission === 'granted' && (
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#142B3D] dark:text-[#EDF4FA] cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.alerts.browserNotifications}
                  onChange={(e) =>
                    onUpdatePreferences({
                      ...preferences,
                      alerts: { ...preferences.alerts, browserNotifications: e.target.checked },
                    })
                  }
                  className="h-4 w-4 rounded border-[#142B3D]/25 text-[#3478F6]"
                />
                <span>Send browser notification on threshold exceed</span>
              </label>
            )}

            <button
              type="button"
              onClick={onTriggerTestAlert}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#142B3D]/12 dark:border-white/12 px-3.5 text-xs font-semibold text-[#142B3D] dark:text-[#EDF4FA] hover:bg-[#F4F7FA] dark:hover:bg-[#1A2E42] cursor-pointer"
            >
              Test In-App Alert
            </button>
          </div>
        </div>

        {/* Explicit Notification Limitation Disclosure */}
        <div className="rounded-xl border border-[#142B3D]/10 dark:border-white/10 bg-[#F4F7FA] dark:bg-[#0E1B28] px-4 py-3 flex items-start gap-3 text-xs leading-relaxed text-[#142B3D]/75 dark:text-[#EDF4FA]/75">
          <BellOff className="h-4 w-4 mt-0.5 shrink-0 text-[#3478F6]" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
              Notification limitation:
            </strong>{' '}
            Alerts are evaluated when you open, refresh, or keep this website active. Because no
            background push-notification service worker backend is installed, alerts will not fire
            while the browser tab is closed.
          </span>
        </div>
      </section>

      {/* Display, Standard, and Unit Preferences */}
      <section className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6 space-y-5">
        <h2 className="text-lg font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
          Appearance, Standards &amp; Units
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <p className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70 mb-2">
              Theme
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdatePreferences({ ...preferences, theme: 'light' })}
                className={`flex items-center justify-center gap-2 h-10 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  preferences.theme === 'light'
                    ? 'border-[#3478F6] bg-[#DDF3FF]/70 text-[#142B3D]'
                    : 'border-[#142B3D]/12 dark:border-white/12 text-[#142B3D]/70 dark:text-[#EDF4FA]/70'
                }`}
              >
                <Sun className="h-4 w-4" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdatePreferences({ ...preferences, theme: 'dark' })}
                className={`flex items-center justify-center gap-2 h-10 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  preferences.theme === 'dark'
                    ? 'border-[#3478F6] bg-[#19304A] text-white'
                    : 'border-[#142B3D]/12 dark:border-white/12 text-[#142B3D]/70 dark:text-[#EDF4FA]/70'
                }`}
              >
                <Moon className="h-4 w-4" />
                <span>Dark</span>
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70 mb-2">
              AQI Standard
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdatePreferences({ ...preferences, aqiStandard: 'us' })}
                className={`h-10 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  preferences.aqiStandard === 'us'
                    ? 'border-[#3478F6] bg-[#DDF3FF]/70 dark:bg-[#19304A] text-[#142B3D] dark:text-white'
                    : 'border-[#142B3D]/12 dark:border-white/12 text-[#142B3D]/70 dark:text-[#EDF4FA]/70'
                }`}
              >
                US EPA AQI
              </button>
              <button
                type="button"
                onClick={() => onUpdatePreferences({ ...preferences, aqiStandard: 'eu' })}
                className={`h-10 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  preferences.aqiStandard === 'eu'
                    ? 'border-[#3478F6] bg-[#DDF3FF]/70 dark:bg-[#19304A] text-[#142B3D] dark:text-white'
                    : 'border-[#142B3D]/12 dark:border-white/12 text-[#142B3D]/70 dark:text-[#EDF4FA]/70'
                }`}
              >
                European AQI
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70 mb-2">
              Measurement Units
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdatePreferences({ ...preferences, units: 'metric' })}
                className={`h-10 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  preferences.units === 'metric'
                    ? 'border-[#3478F6] bg-[#DDF3FF]/70 dark:bg-[#19304A] text-[#142B3D] dark:text-white'
                    : 'border-[#142B3D]/12 dark:border-white/12 text-[#142B3D]/70 dark:text-[#EDF4FA]/70'
                }`}
              >
                Metric (°C, km)
              </button>
              <button
                type="button"
                onClick={() => onUpdatePreferences({ ...preferences, units: 'imperial' })}
                className={`h-10 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  preferences.units === 'imperial'
                    ? 'border-[#3478F6] bg-[#DDF3FF]/70 dark:bg-[#19304A] text-[#142B3D] dark:text-white'
                    : 'border-[#142B3D]/12 dark:border-white/12 text-[#142B3D]/70 dark:text-[#EDF4FA]/70'
                }`}
              >
                Imperial (°F, mi)
              </button>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#142B3D]/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#142B3D]/65 dark:text-[#EDF4FA]/65">
            Want to edit your household routine profile (children/elderly, purifier, travel mode)?
          </p>
          <button
            type="button"
            onClick={() => onNavigate('routine')}
            className="text-xs font-semibold text-[#3478F6] hover:underline cursor-pointer"
          >
            Open Daily Routine Profile &rarr;
          </button>
        </div>
      </section>

      {/* Data Management + About & Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-[#3478F6]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
              About &amp; Data Sources
            </h2>
          </div>

          <p className="text-sm leading-relaxed text-[#142B3D]/80 dark:text-[#EDF4FA]/80">
            <strong>Urban Air Quality Assistant</strong> helps families and communities navigate
            severe winter smog and urban pollution by pairing real environmental telemetry with
            practical, low-emission daily choices.
          </p>

          <dl className="space-y-2.5 text-xs text-[#142B3D]/75 dark:text-[#EDF4FA]/75">
            <div>
              <dt className="font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
                Air Quality &amp; Pollutant Telemetry
              </dt>
              <dd>Open-Meteo Air Quality API (US EPA AQI, European AQI, PM2.5, PM10, O₃, NO₂, SO₂, CO).</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
                Weather &amp; Geocoding
              </dt>
              <dd>Open-Meteo Weather Forecast API and Open-Meteo Geocoding API.</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
                AQI Fallback Calculation
              </dt>
              <dd>Official US EPA linear breakpoint interpolation when an API sub-index is omitted.</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
                AI Guidance &amp; Reliability
              </dt>
              <dd>
                Server-side Google Gemini integration with deterministic rule-based fallback. This
                app provides informational guidance and does not replace professional medical care
                or official government health advisories.
              </dd>
            </div>
          </dl>
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Info className="h-5 w-5 text-[#3478F6]" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
                Local Storage &amp; Reset
              </h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#142B3D]/75 dark:text-[#EDF4FA]/75">
              Your selected city, theme, alert preferences, daily routine checkoffs, and logged
              environmental impact entries are stored only in your browser&rsquo;s local storage.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-[#142B3D]/8 dark:border-white/10">
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-red-500/30 bg-red-50 dark:bg-red-950/30 px-4 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Clear All Saved Data</span>
            </button>
          </div>
        </section>
      </div>

      {/* Confirmation Modal */}
      {confirmClearOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-data-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#142B3D]/15 dark:border-white/15 bg-white dark:bg-[#112030] p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 mt-0.5 shrink-0 text-red-600 dark:text-red-400" />
              <div>
                <h3
                  id="clear-data-title"
                  className="text-base font-bold text-[#142B3D] dark:text-[#EDF4FA]"
                >
                  Clear all locally saved data?
                </h3>
                <p className="mt-1.5 text-sm text-[#142B3D]/75 dark:text-[#EDF4FA]/75">
                  This will remove your saved location, routine progress, environmental impact logs,
                  indoor checklist, and custom preferences from this browser.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="h-9 rounded-xl border border-[#142B3D]/15 dark:border-white/15 px-4 text-xs font-semibold text-[#142B3D] dark:text-[#EDF4FA] hover:bg-[#F4F7FA] dark:hover:bg-[#1A2E42] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClearOpen(false);
                }}
                className="h-9 rounded-xl bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                Clear Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
