import React, { useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Circle,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type {
  AirQualityData,
  LocationInfo,
  SavedRoutineState,
  TravelMode,
  UserRoutineProfile,
  WeatherData,
} from '../types';
import {
  buildAiContext,
  findForecastWindows,
  generatePersonalizedRoutine,
} from '../services/aiService';
import { getTodayDateKey } from '../utils/storage';

interface RoutinePlannerViewProps {
  location: LocationInfo | null;
  air: AirQualityData | null;
  weather: WeatherData | null;
  profile: UserRoutineProfile;
  savedRoutine: SavedRoutineState | null;
  onUpdateProfile: (next: UserRoutineProfile) => void;
  onSaveRoutine: (next: SavedRoutineState) => void;
}

export const RoutinePlannerView: React.FC<RoutinePlannerViewProps> = ({
  location,
  air,
  weather,
  profile,
  savedRoutine,
  onUpdateProfile,
  onSaveRoutine,
}) => {
  const [generating, setGenerating] = useState(false);
  const [fallbackNote, setFallbackNote] = useState<string | null>(null);

  const windows = findForecastWindows(air);
  const todayKey = getTodayDateKey();

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (generating) return;

    setGenerating(true);
    setFallbackNote(null);

    const ctx = buildAiContext(location, air, weather, profile);
    const res = await generatePersonalizedRoutine(profile, ctx);

    if (res.fallbackReason) {
      setFallbackNote(res.fallbackReason);
    }

    onSaveRoutine({
      dateKey: todayKey,
      locationName: location ? location.name : 'General Urban Guidance',
      source: res.source,
      summary: res.summary,
      items: res.items,
      completedIds: [],
    });

    setGenerating(false);
  };

  const toggleCompleted = (id: string) => {
    if (!savedRoutine) return;
    const exists = savedRoutine.completedIds.includes(id);
    const nextIds = exists
      ? savedRoutine.completedIds.filter((x) => x !== id)
      : [...savedRoutine.completedIds, id];
    onSaveRoutine({
      ...savedRoutine,
      completedIds: nextIds,
    });
  };

  const resetProgress = () => {
    if (!savedRoutine) return;
    onSaveRoutine({ ...savedRoutine, completedIds: [] });
  };

  const totalItems = savedRoutine?.items.length ?? 0;
  const completedCount = savedRoutine?.completedIds.length ?? 0;
  const completionPct = totalItems > 0 ? Math.round((completedCount / totalItems) * 100) : 0;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#142B3D] dark:text-[#EDF4FA]">
              Personalized Daily Routine Planner
            </h1>
            <p className="mt-1 text-sm text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
              Tailor your morning, commute, ventilation, and evening habits to today&rsquo;s air
              quality forecast. All questions below are optional.
            </p>
          </div>
          {windows.bestWindow && (
            <div className="text-xs text-[#142B3D]/70 dark:text-[#EDF4FA]/75 md:text-right">
              <p className="font-semibold text-[#15803D] dark:text-emerald-400">
                Lowest-AQI window (24h): {windows.bestWindow}
              </p>
              {windows.worstWindow && (
                <p className="mt-0.5 text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
                  Peak pollution window: {windows.worstWindow}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Profile Form */}
        <form onSubmit={handleGenerate} className="mt-6 pt-5 border-t border-[#142B3D]/8 dark:border-white/10 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="block">
              <span className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                Occupation or daily activity
              </span>
              <input
                type="text"
                value={profile.occupation}
                onChange={(e) => onUpdateProfile({ ...profile, occupation: e.target.value })}
                placeholder="e.g., Student, Office, Parent"
                className="mt-1.5 w-full h-10 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#0B1520] px-3 text-sm text-[#142B3D] dark:text-[#EDF4FA] focus:border-[#3478F6] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                Typical outdoor duration
              </span>
              <select
                value={profile.outdoorDuration}
                onChange={(e) =>
                  onUpdateProfile({
                    ...profile,
                    outdoorDuration: e.target.value as UserRoutineProfile['outdoorDuration'],
                  })
                }
                className="mt-1.5 w-full h-10 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#0B1520] px-3 text-sm text-[#142B3D] dark:text-[#EDF4FA] focus:border-[#3478F6] focus:outline-none"
              >
                <option value="under_30m">Under 30 minutes</option>
                <option value="30_to_60m">30 – 60 minutes</option>
                <option value="1_to_2h">1 – 2 hours</option>
                <option value="over_2h">Over 2 hours</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                Preferred exercise time
              </span>
              <select
                value={profile.exerciseTime}
                onChange={(e) =>
                  onUpdateProfile({
                    ...profile,
                    exerciseTime: e.target.value as UserRoutineProfile['exerciseTime'],
                  })
                }
                className="mt-1.5 w-full h-10 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#0B1520] px-3 text-sm text-[#142B3D] dark:text-[#EDF4FA] focus:border-[#3478F6] focus:outline-none"
              >
                <option value="early_morning">Early morning (5–8 AM)</option>
                <option value="mid_morning">Mid-morning (8–11 AM)</option>
                <option value="afternoon">Afternoon (1–5 PM)</option>
                <option value="evening">Evening (5–8 PM)</option>
                <option value="none">No scheduled outdoor exercise</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                Primary travel method
              </span>
              <select
                value={profile.travelMethod}
                onChange={(e) =>
                  onUpdateProfile({
                    ...profile,
                    travelMethod: e.target.value as TravelMode,
                  })
                }
                className="mt-1.5 w-full h-10 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#0B1520] px-3 text-sm text-[#142B3D] dark:text-[#EDF4FA] focus:border-[#3478F6] focus:outline-none"
              >
                <option value="public_transport">Public transport</option>
                <option value="walking">Walking</option>
                <option value="cycling">Cycling</option>
                <option value="carpooling">Carpooling</option>
                <option value="two_wheeler">Two-wheeler</option>
                <option value="car">Personal car</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <label className="inline-flex items-center gap-2.5 text-sm text-[#142B3D] dark:text-[#EDF4FA] cursor-pointer">
              <input
                type="checkbox"
                checked={profile.hasVulnerableMembers}
                onChange={(e) =>
                  onUpdateProfile({ ...profile, hasVulnerableMembers: e.target.checked })
                }
                className="h-4 w-4 rounded border-[#142B3D]/25 text-[#3478F6] focus:ring-[#3478F6]"
              />
              <span>Children or elderly family members at home</span>
            </label>

            <label className="inline-flex items-center gap-2.5 text-sm text-[#142B3D] dark:text-[#EDF4FA] cursor-pointer">
              <input
                type="checkbox"
                checked={profile.hasAirPurifier}
                onChange={(e) =>
                  onUpdateProfile({ ...profile, hasAirPurifier: e.target.checked })
                }
                className="h-4 w-4 rounded border-[#142B3D]/25 text-[#3478F6] focus:ring-[#3478F6]"
              />
              <span>HEPA air purifier available</span>
            </label>

            <label className="inline-flex items-center gap-2.5 text-sm text-[#142B3D] dark:text-[#EDF4FA] cursor-pointer">
              <input
                type="checkbox"
                checked={profile.worksIndoors}
                onChange={(e) =>
                  onUpdateProfile({ ...profile, worksIndoors: e.target.checked })
                }
                className="h-4 w-4 rounded border-[#142B3D]/25 text-[#3478F6] focus:ring-[#3478F6]"
              />
              <span>Mostly work or study indoors</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-xs text-[#142B3D]/55 dark:text-[#EDF4FA]/55">
              Preferences and daily completions are saved locally in your browser.
            </p>
            <button
              type="submit"
              disabled={generating}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#3478F6] px-5 text-sm font-semibold text-white hover:bg-[#2563EB] transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              {generating ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{generating ? 'Building Routine...' : 'Generate Personalized Routine'}</span>
            </button>
          </div>
        </form>
      </section>

      {fallbackNote && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            Gemini was unavailable ({fallbackNote}). Generated your forecast-aware routine using
            our deterministic clean-air planner.
          </span>
        </div>
      )}

      {/* Routine Output & Progress */}
      {!savedRoutine || savedRoutine.items.length === 0 ? (
        <section className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DDF3FF] dark:bg-[#1A2E42] text-[#3478F6]">
            <CalendarClock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
            No daily routine generated yet
          </h2>
          <p className="mt-1.5 text-sm text-[#142B3D]/65 dark:text-[#EDF4FA]/65 max-w-md mx-auto">
            Adjust any optional lifestyle details above and click &ldquo;Generate Personalized
            Routine&rdquo; to build a schedule calibrated to your location&rsquo;s AQI forecast.
          </p>
        </section>
      ) : (
        <section className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#142B3D]/8 dark:border-white/10">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
                <span>{savedRoutine.locationName}</span>
                <span aria-hidden="true">&middot;</span>
                <span>
                  {savedRoutine.source === 'gemini'
                    ? 'Generated with Gemini'
                    : 'Deterministic Forecast Plan'}
                </span>
                <span aria-hidden="true">&middot;</span>
                <span className="font-mono tabular-nums">{savedRoutine.dateKey}</span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#142B3D] dark:text-[#EDF4FA]">
                {savedRoutine.summary}
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <div className="text-right">
                <p className="font-mono text-2xl font-bold tabular-nums text-[#3478F6]">
                  {completionPct}%
                </p>
                <p className="text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60 tabular-nums">
                  {completedCount} of {totalItems} done
                </p>
              </div>
              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={resetProgress}
                  title="Reset completed checkmarks"
                  aria-label="Reset completed checkmarks"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#142B3D]/12 dark:border-white/12 text-[#142B3D]/65 dark:text-[#EDF4FA]/65 hover:bg-[#F4F7FA] dark:hover:bg-[#1A2E42] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#F4F7FA] dark:bg-[#0B1520]">
            <div
              className="h-full rounded-full bg-[#3478F6] transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>

          {/* Timeline List */}
          <div className="divide-y divide-[#142B3D]/8 dark:divide-white/10">
            {savedRoutine.items.map((item) => {
              const done = savedRoutine.completedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`py-5 first:pt-1 last:pb-1 flex items-start gap-4 transition-opacity ${
                    done ? 'opacity-70' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleCompleted(item.id)}
                    aria-label={
                      done
                        ? `Mark ${item.activity} as incomplete`
                        : `Mark ${item.activity} as completed`
                    }
                    className="mt-0.5 shrink-0 text-[#3478F6] hover:scale-105 transition-transform cursor-pointer"
                  >
                    {done ? (
                      <CheckCircle2 className="h-6 w-6 text-[#16A34A]" />
                    ) : (
                      <Circle className="h-6 w-6 text-[#142B3D]/30 dark:text-white/30" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
                      <span className="font-mono font-semibold tabular-nums text-[#3478F6]">
                        {item.time}
                      </span>
                      <span aria-hidden="true">&middot;</span>
                      <span>{item.period}</span>
                    </div>

                    <h3
                      className={`mt-1 text-base font-semibold text-[#142B3D] dark:text-[#EDF4FA] ${
                        done ? 'line-through' : ''
                      }`}
                    >
                      {item.activity}
                    </h3>

                    <p className="mt-1.5 text-sm leading-relaxed text-[#142B3D]/85 dark:text-[#EDF4FA]/85">
                      {item.recommendation}
                    </p>

                    <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                          Why it matters:{' '}
                        </span>
                        <span className="text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                          {item.reason}
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold text-[#15803D] dark:text-emerald-400">
                          Expected benefit:{' '}
                        </span>
                        <span className="text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                          {item.expectedBenefit}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
