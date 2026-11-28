import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Info, Search, Wind } from 'lucide-react';
import type { AirQualityData, LocationInfo } from '../types';
import { INDOOR_AIR_GUIDES, type IndoorGuideItem } from '../data/guidesData';
import { findForecastWindows } from '../services/aiService';
import { loadFromStorage, saveToStorage, STORAGE_KEYS } from '../utils/storage';

interface IndoorGuideViewProps {
  location: LocationInfo | null;
  air: AirQualityData | null;
}

const CATEGORIES: Array<'All' | IndoorGuideItem['category']> = [
  'All',
  'Filtration',
  'Ventilation',
  'Kitchen & Combustion',
  'Cleaning & Dust',
  'Myths & Maintenance',
];

export const IndoorGuideView: React.FC<IndoorGuideViewProps> = ({ location, air }) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | IndoorGuideItem['category']>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [adoptedIds, setAdoptedIds] = useState<string[]>(() =>
    loadFromStorage<string[]>(STORAGE_KEYS.INDOOR_CHECKLIST, [])
  );

  const windows = findForecastWindows(air);

  const toggleAdopted = (id: string) => {
    setAdoptedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveToStorage(STORAGE_KEYS.INDOOR_CHECKLIST, next);
      return next;
    });
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return INDOOR_AIR_GUIDES.filter((item) => {
      const catMatch = selectedCategory === 'All' || item.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.whatToDo.toLowerCase().includes(q) ||
        item.whyItHelps.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#142B3D] dark:text-[#EDF4FA]">
              Indoor Air Quality Guide
            </h1>
            <p className="mt-1 text-sm text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
              Practical, evidence-grounded actions to keep indoor air cleaner during urban haze and
              winter smog—without exaggerated claims.
            </p>
          </div>
          <div className="text-left md:text-right shrink-0">
            <p className="font-mono text-2xl font-bold tabular-nums text-[#3478F6]">
              {adoptedIds.length}/{INDOOR_AIR_GUIDES.length}
            </p>
            <p className="text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
              Home habits checked off
            </p>
          </div>
        </div>

        {/* Dynamic Ventilation Context */}
        {location && windows.bestWindow && (
          <div className="mt-5 rounded-xl bg-[#DDF3FF]/60 dark:bg-[#15283C] px-4 py-3 flex items-start gap-3 text-sm text-[#142B3D] dark:text-[#EDF4FA]">
            <Wind className="h-4 w-4 mt-0.5 shrink-0 text-[#3478F6]" aria-hidden="true" />
            <div>
              <span className="font-semibold">Today&rsquo;s ventilation timing ({location.name}): </span>
              <span>
                The lowest forecasted outdoor AQI in the next 24 hours is around{' '}
                <strong className="font-mono tabular-nums">{windows.bestWindow}</strong>.{' '}
                {(windows.bestAqi ?? 0) > 150
                  ? 'Because outdoor AQI stays Unhealthy all day, keep windows closed and prioritize HEPA filtration.'
                  : 'Use this window for brief 15–20 minute cross-ventilation, and close windows before evening inversion builds.'}
              </span>
            </div>
          </div>
        )}

        {/* Explicit Evidence Clarification on Houseplants */}
        <div className="mt-4 rounded-xl border border-[#142B3D]/10 dark:border-white/10 bg-[#F4F7FA] dark:bg-[#0E1B28] px-4 py-3 flex items-start gap-3 text-xs leading-relaxed text-[#142B3D]/80 dark:text-[#EDF4FA]/80">
          <Info className="h-4 w-4 mt-0.5 shrink-0 text-[#3478F6]" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
              Note on houseplants vs. filtration:
            </strong>{' '}
            Houseplants alone cannot meaningfully remove severe indoor PM2.5 or winter smog. A
            properly sized air purifier with True HEPA filtration—combined with source control and
            smart ventilation—is generally far more reliable for reducing airborne particles than
            decorative plants.
          </span>
        </div>

        {/* Search & Filter Bar */}
        <div className="mt-5 pt-5 border-t border-[#142B3D]/8 dark:border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter indoor air recommendations"
            className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F4F7FA] dark:bg-[#0B1520] p-1"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-white dark:bg-[#1A2E42] text-[#142B3D] dark:text-white shadow-xs'
                    : 'text-[#142B3D]/65 dark:text-[#EDF4FA]/65 hover:text-[#142B3D] dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#142B3D]/45 dark:text-[#EDF4FA]/45"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter topics..."
              aria-label="Filter indoor air quality topics"
              className="w-full h-9 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#0B1520] pl-9 pr-3 text-xs text-[#142B3D] dark:text-[#EDF4FA] focus:border-[#3478F6] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Recommendations Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-10 text-center text-sm text-[#142B3D]/65 dark:text-[#EDF4FA]/65">
          No recommendations match &ldquo;{searchQuery}&rdquo;. Try clearing your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((guide) => {
            const adopted = adoptedIds.includes(guide.id);
            return (
              <article
                key={guide.id}
                className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#142B3D]/55 dark:text-[#EDF4FA]/55">
                        <span>{guide.category}</span>
                        <span aria-hidden="true">&middot;</span>
                        <span>Difficulty: {guide.difficulty}</span>
                        <span aria-hidden="true">&middot;</span>
                        <span>Cost: {guide.estimatedCost}</span>
                      </div>
                      <h2 className="mt-1.5 text-base font-bold text-[#142B3D] dark:text-[#EDF4FA]">
                        {guide.title}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleAdopted(guide.id)}
                      aria-label={
                        adopted
                          ? `Remove ${guide.title} from your home checklist`
                          : `Mark ${guide.title} as in practice at home`
                      }
                      className="shrink-0 text-[#3478F6] hover:scale-105 transition-transform cursor-pointer"
                    >
                      {adopted ? (
                        <CheckCircle2 className="h-5 w-5 text-[#16A34A]" />
                      ) : (
                        <Circle className="h-5 w-5 text-[#142B3D]/30 dark:text-white/30" />
                      )}
                    </button>
                  </div>

                  <dl className="mt-4 space-y-3 text-sm">
                    <div>
                      <dt className="text-xs font-semibold text-[#3478F6]">What to do</dt>
                      <dd className="mt-0.5 leading-relaxed text-[#142B3D]/85 dark:text-[#EDF4FA]/85">
                        {guide.whatToDo}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-[#142B3D]/65 dark:text-[#EDF4FA]/65">
                        Why it helps
                      </dt>
                      <dd className="mt-0.5 leading-relaxed text-[#142B3D]/80 dark:text-[#EDF4FA]/80">
                        {guide.whyItHelps}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-[#15803D] dark:text-emerald-400">
                        Expected benefit
                      </dt>
                      <dd className="mt-0.5 leading-relaxed text-[#142B3D]/80 dark:text-[#EDF4FA]/80">
                        {guide.expectedBenefit}
                      </dd>
                    </div>
                  </dl>
                </div>

                {guide.importantNote && (
                  <p className="mt-4 pt-3 border-t border-[#142B3D]/8 dark:border-white/10 text-xs text-amber-800 dark:text-amber-300">
                    {guide.importantNote}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
