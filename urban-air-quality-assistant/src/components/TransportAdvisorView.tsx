import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bike,
  Bus,
  Car,
  Check,
  Footprints,
  Info,
  PlusCircle,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import type {
  AirQualityData,
  EmissionFactors,
  ImpactRecord,
  LocationInfo,
  TravelMode,
  UnitSystem,
} from '../types';
import { formatDistance, getUsAqiCategory } from '../utils/aqi';
import { getTodayDateKey } from '../utils/storage';

interface TransportAdvisorViewProps {
  location: LocationInfo | null;
  air: AirQualityData | null;
  units: UnitSystem;
  emissionFactors: EmissionFactors;
  onUpdateEmissionFactors: (next: EmissionFactors) => void;
  onLogImpactRecord: (record: ImpactRecord) => void;
}

const MODES: Array<{
  id: TravelMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  factorKey: keyof EmissionFactors | null;
}> = [
  { id: 'walking', label: 'Walking', icon: Footprints, factorKey: null },
  { id: 'cycling', label: 'Cycling', icon: Bike, factorKey: null },
  { id: 'public_transport', label: 'Public transport', icon: Bus, factorKey: 'publicTransitKgPerKm' },
  { id: 'carpooling', label: 'Carpooling', icon: Users, factorKey: 'carpoolKgPerKm' },
  { id: 'two_wheeler', label: 'Two-wheeler', icon: Bike, factorKey: 'twoWheelerKgPerKm' },
  { id: 'car', label: 'Car (solo)', icon: Car, factorKey: 'carKgPerKm' },
];

export const TransportAdvisorView: React.FC<TransportAdvisorViewProps> = ({
  location,
  air,
  units,
  emissionFactors,
  onUpdateEmissionFactors,
  onLogImpactRecord,
}) => {
  const [selectedMode, setSelectedMode] = useState<TravelMode>('public_transport');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [distanceInput, setDistanceInput] = useState('8');
  const [showAssumptions, setShowAssumptions] = useState(false);
  const [loggedSuccess, setLoggedSuccess] = useState(false);

  const numericDist = Math.max(0.5, Math.min(500, Number(distanceInput) || 0));
  const distanceKm = units === 'imperial' ? numericDist / 0.621371 : numericDist;

  const hasLiveAqi = Boolean(air && !air.isDemo && air.usAqi !== null);
  const aqi = air?.usAqi ?? null;
  const aqiCat = getUsAqiCategory(aqi);

  const getFactorKgPerKm = (mode: TravelMode): number => {
    switch (mode) {
      case 'walking':
      case 'cycling':
        return 0;
      case 'public_transport':
        return emissionFactors.publicTransitKgPerKm;
      case 'carpooling':
        return emissionFactors.carpoolKgPerKm;
      case 'two_wheeler':
        return emissionFactors.twoWheelerKgPerKm;
      case 'car':
        return emissionFactors.carKgPerKm;
    }
  };

  const comparisons = useMemo(() => {
    const soloCarCo2 = emissionFactors.carKgPerKm * distanceKm;
    return MODES.map((m) => {
      const factor = getFactorKgPerKm(m.id);
      const tripCo2 = factor * distanceKm;
      const savedVsCar = Math.max(0, soloCarCo2 - tripCo2);
      return {
        ...m,
        factor,
        tripCo2,
        savedVsCar,
      };
    });
  }, [distanceKm, emissionFactors]);

  const currentComparison = comparisons.find((c) => c.id === selectedMode) ?? comparisons[0];

  const recommendations = useMemo(() => {
    const items: string[] = [];
    const severe = aqi !== null && aqi >= 151;
    const sensitive = aqi !== null && aqi >= 101 && aqi < 151;

    if (selectedMode === 'walking' || selectedMode === 'cycling') {
      if (severe) {
        items.push(
          `Current ${air?.isDemo ? 'sample ' : ''}US AQI (${aqi}) is ${aqiCat.label}. Avoid strenuous outdoor ${selectedMode} today—consider switching to enclosed public transit or carpooling to lower deep lung particulate intake.`
        );
        items.push(
          'If walking or cycling is unavoidable, reduce pace, avoid main bus/truck arteries, and wear a snug N95/FFP2 mask.'
        );
      } else if (sensitive) {
        items.push(
          `US AQI (${aqi}) is Unhealthy for Sensitive Groups. Keep your ${selectedMode} pace gentle and prefer quieter green side streets away from idling traffic.`
        );
      } else {
        items.push(
          `${selectedMode === 'walking' ? 'Walking' : 'Cycling'} produces zero direct tailpipe emissions and is generally lower risk while AQI stays below 100.`
        );
      }
    } else if (selectedMode === 'car') {
      items.push(
        'Consider public transport or carpooling when practical—shifting a solo car trip typically offers the largest passenger CO₂ reduction.'
      );
      items.push(
        'Combine multiple errands into one trip to avoid cold-start emissions, and switch off your engine instead of idling for more than 30 seconds.'
      );
      if (severe) {
        items.push(
          'During elevated smog, keep car cabin ventilation on recirculate mode while in slow traffic and replace your cabin air filter regularly.'
        );
      }
    } else if (selectedMode === 'two_wheeler') {
      items.push(
        'Two-wheelers expose riders directly to roadside tailpipe exhaust—wear a well-fitted particulate mask in heavy traffic and avoid sitting behind diesel buses.'
      );
      items.push(
        'Switch off the engine at long traffic lights and consider public transit on high-smog days.'
      );
    } else if (selectedMode === 'public_transport') {
      items.push(
        'Public transport significantly reduces per-passenger urban emissions and shields riders from direct heavy exertion during hazy periods.'
      );
      items.push(
        'Wait slightly back from bus tailpipes at stops, and wear a mask during waiting intervals if US AQI exceeds 150.'
      );
    } else if (selectedMode === 'carpooling') {
      items.push(
        'Sharing a ride cuts per-person fuel use and helps reduce peak-hour congestion and roadside NO₂ buildup.'
      );
      items.push(
        'Keep cabin air on recirculate in stop-and-go traffic and turn off the engine while waiting for passengers.'
      );
    }

    return items;
  }, [aqi, aqiCat.label, air?.isDemo, selectedMode]);

  const handleLogToImpact = () => {
    if (selectedMode === 'car' || selectedMode === 'two_wheeler') return;
    const actionType =
      selectedMode === 'public_transport'
        ? 'public_transport'
        : selectedMode === 'carpooling'
        ? 'carpooling'
        : 'active_travel';

    const label =
      selectedMode === 'public_transport'
        ? 'Public transport trip'
        : selectedMode === 'carpooling'
        ? 'Carpool commute'
        : selectedMode === 'cycling'
        ? 'Cycling trip'
        : 'Walking trip';

    const routeNote =
      origin.trim() && destination.trim()
        ? `${origin.trim()} to ${destination.trim()}`
        : `${formatDistance(distanceKm, units)} low-emission trip`;

    onLogImpactRecord({
      id: `imp-${Date.now()}`,
      date: getTodayDateKey(),
      timestamp: new Date().toISOString(),
      actionType,
      label,
      quantity: Number(distanceKm.toFixed(1)),
      unit: 'km',
      estimatedCo2Kg: Number(currentComparison.savedVsCar.toFixed(2)),
      note: routeNote,
    });

    setLoggedSuccess(true);
    setTimeout(() => setLoggedSuccess(false), 3000);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#142B3D] dark:text-[#EDF4FA]">
              Low-Emission Route &amp; Transportation Advisor
            </h1>
            <p className="mt-1 text-sm text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
              Compare estimated trip CO₂ savings and get AQI-aware travel recommendations before
              heading out.
            </p>
          </div>
          {location && aqi !== null && (
            <div className="flex items-center gap-2 text-xs text-[#142B3D]/75 dark:text-[#EDF4FA]/75 shrink-0">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: aqiCat.color }}
              />
              <span>
                {location.name}: <strong className="font-mono tabular-nums">US AQI {aqi}</strong> (
                {aqiCat.shortLabel})
              </span>
            </div>
          )}
        </div>

        {/* Explicit Data Scope Disclosure */}
        <div className="mt-4 rounded-xl border border-[#142B3D]/10 dark:border-white/10 bg-[#F4F7FA] dark:bg-[#0E1B28] px-4 py-3 flex items-start gap-3 text-xs leading-relaxed text-[#142B3D]/75 dark:text-[#EDF4FA]/75">
          <Info className="h-4 w-4 mt-0.5 shrink-0 text-[#3478F6]" aria-hidden="true" />
          <span>
            Route guidance is based on general location-level AQI (
            {hasLiveAqi ? `${location?.name} live Open-Meteo reading` : 'general guidance / demo mode'}
            ), not street-level pollution sensors, live traffic congestion, or turn-by-turn
            navigation. All CO₂ numbers below are clearly documented{' '}
            <strong className="font-semibold text-[#142B3D] dark:text-[#EDF4FA]">estimates</strong>,
            not measured tailpipe emissions.
          </span>
        </div>

        {/* Inputs */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block">
            <span className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
              Starting location (optional)
            </span>
            <input
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="e.g., Home / Sector 14"
              className="mt-1.5 w-full h-10 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#0B1520] px-3 text-sm text-[#142B3D] dark:text-[#EDF4FA] focus:border-[#3478F6] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
              Destination (optional)
            </span>
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="e.g., Downtown Office / Campus"
              className="mt-1.5 w-full h-10 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#0B1520] px-3 text-sm text-[#142B3D] dark:text-[#EDF4FA] focus:border-[#3478F6] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
              Approximate trip distance ({units === 'imperial' ? 'miles' : 'km'})
            </span>
            <input
              type="number"
              min={0.5}
              max={500}
              step={0.5}
              value={distanceInput}
              onChange={(e) => setDistanceInput(e.target.value)}
              className="mt-1.5 w-full h-10 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#0B1520] px-3 font-mono text-sm tabular-nums text-[#142B3D] dark:text-[#EDF4FA] focus:border-[#3478F6] focus:outline-none"
            />
          </label>
        </div>

        {/* Mode Selector */}
        <div className="mt-5">
          <p className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70 mb-2.5">
            Select travel mode
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {MODES.map((m) => {
              const Icon = m.icon;
              const active = selectedMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMode(m.id)}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-[#3478F6] bg-[#DDF3FF]/70 dark:bg-[#19304A] text-[#142B3D] dark:text-white'
                      : 'border-[#142B3D]/10 dark:border-white/10 bg-[#F4F7FA] dark:bg-[#0E1B28] text-[#142B3D]/70 dark:text-[#EDF4FA]/70 hover:border-[#3478F6]/50'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-[#3478F6]' : ''}`} />
                  <span className="whitespace-nowrap">{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recommendations + CO2 Result Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-6 rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
              Travel Guidance for {currentComparison.label}
            </h2>
            {origin.trim() && destination.trim() && (
              <p className="mt-0.5 text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
                {origin.trim()} &rarr; {destination.trim()} ({formatDistance(distanceKm, units)})
              </p>
            )}

            {aqi !== null && aqi >= 151 && (selectedMode === 'walking' || selectedMode === 'cycling') && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-3 text-xs text-amber-900 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  High particulate alert: avoid intense outdoor breathing exposure on this trip when
                  enclosed transit or carpooling is available.
                </span>
              </div>
            )}

            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#142B3D]/85 dark:text-[#EDF4FA]/85">
              {recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[#3478F6] shrink-0" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 pt-4 border-t border-[#142B3D]/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
                Estimated CO₂ saved vs. solo car
              </p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#15803D] dark:text-emerald-400">
                {currentComparison.savedVsCar.toFixed(2)} kg CO₂e
              </p>
            </div>

            {selectedMode !== 'car' && selectedMode !== 'two_wheeler' ? (
              <button
                type="button"
                onClick={handleLogToImpact}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#3478F6] px-4 text-xs font-semibold text-white hover:bg-[#2563EB] transition-colors whitespace-nowrap cursor-pointer"
              >
                {loggedSuccess ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Logged to Impact Tracker</span>
                  </>
                ) : (
                  <>
                    <PlusCircle className="h-4 w-4" />
                    <span>Log Trip to Impact Tracker</span>
                  </>
                )}
              </button>
            ) : (
              <span className="text-xs text-[#142B3D]/55 dark:text-[#EDF4FA]/55">
                Switch to transit, carpool, walk, or cycle to log CO₂ savings
              </span>
            )}
          </div>
        </section>

        {/* Mode Comparison Table */}
        <section className="lg:col-span-6 rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
                Estimated Emissions Comparison
              </h2>
              <p className="text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
                For a {formatDistance(distanceKm, units)} trip (estimates only)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAssumptions((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#142B3D]/12 dark:border-white/12 px-2.5 py-1.5 text-xs font-medium text-[#142B3D] dark:text-[#EDF4FA] hover:bg-[#F4F7FA] dark:hover:bg-[#1A2E42] cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#3478F6]" />
              <span>{showAssumptions ? 'Hide factors' : 'Edit factors'}</span>
            </button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#142B3D]/10 dark:border-white/10 text-[#142B3D]/55 dark:text-[#EDF4FA]/55">
                  <th className="py-2 font-semibold">Mode</th>
                  <th className="py-2 font-semibold text-right">Factor (kg/km)</th>
                  <th className="py-2 font-semibold text-right">Est. Trip CO₂</th>
                  <th className="py-2 font-semibold text-right">Est. Saved vs Car</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#142B3D]/6 dark:divide-white/8">
                {comparisons.map((row) => (
                  <tr
                    key={row.id}
                    className={
                      row.id === selectedMode
                        ? 'bg-[#DDF3FF]/50 dark:bg-[#182D42] font-semibold'
                        : ''
                    }
                  >
                    <td className="py-2.5 text-[#142B3D] dark:text-[#EDF4FA]">{row.label}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                      {row.factor.toFixed(3)}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-[#142B3D] dark:text-[#EDF4FA]">
                      {row.tripCo2.toFixed(2)} kg
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-[#15803D] dark:text-emerald-400">
                      {row.savedVsCar > 0 ? `+${row.savedVsCar.toFixed(2)} kg` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
            Formula: <code className="font-mono">Est. CO₂ Saved = (Car Factor &minus; Chosen Mode Factor) &times; Distance (km)</code>.
            Default factors reflect average urban passenger benchmarks (UK DESNZ / US EPA reference ranges) and are configurable below.
          </p>

          {showAssumptions && (
            <div className="mt-4 pt-4 border-t border-[#142B3D]/10 dark:border-white/10 grid grid-cols-2 gap-3 text-xs">
              <label className="block">
                <span className="text-[#142B3D]/70 dark:text-[#EDF4FA]/70">Solo Car (kg/km)</span>
                <input
                  type="number"
                  step="0.005"
                  min="0.05"
                  max="0.6"
                  value={emissionFactors.carKgPerKm}
                  onChange={(e) =>
                    onUpdateEmissionFactors({
                      ...emissionFactors,
                      carKgPerKm: Math.max(0.05, Number(e.target.value) || 0.192),
                    })
                  }
                  className="mt-1 w-full h-9 rounded-lg border border-[#142B3D]/15 dark:border-white/15 bg-[#F4F7FA] dark:bg-[#0B1520] px-2.5 font-mono tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[#142B3D]/70 dark:text-[#EDF4FA]/70">Two-wheeler (kg/km)</span>
                <input
                  type="number"
                  step="0.005"
                  min="0.02"
                  max="0.4"
                  value={emissionFactors.twoWheelerKgPerKm}
                  onChange={(e) =>
                    onUpdateEmissionFactors({
                      ...emissionFactors,
                      twoWheelerKgPerKm: Math.max(0.02, Number(e.target.value) || 0.103),
                    })
                  }
                  className="mt-1 w-full h-9 rounded-lg border border-[#142B3D]/15 dark:border-white/15 bg-[#F4F7FA] dark:bg-[#0B1520] px-2.5 font-mono tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[#142B3D]/70 dark:text-[#EDF4FA]/70">Carpool (kg/p-km)</span>
                <input
                  type="number"
                  step="0.005"
                  min="0.01"
                  max="0.3"
                  value={emissionFactors.carpoolKgPerKm}
                  onChange={(e) =>
                    onUpdateEmissionFactors({
                      ...emissionFactors,
                      carpoolKgPerKm: Math.max(0.01, Number(e.target.value) || 0.064),
                    })
                  }
                  className="mt-1 w-full h-9 rounded-lg border border-[#142B3D]/15 dark:border-white/15 bg-[#F4F7FA] dark:bg-[#0B1520] px-2.5 font-mono tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[#142B3D]/70 dark:text-[#EDF4FA]/70">Public Transit (kg/p-km)</span>
                <input
                  type="number"
                  step="0.005"
                  min="0.005"
                  max="0.2"
                  value={emissionFactors.publicTransitKgPerKm}
                  onChange={(e) =>
                    onUpdateEmissionFactors({
                      ...emissionFactors,
                      publicTransitKgPerKm: Math.max(0.005, Number(e.target.value) || 0.041),
                    })
                  }
                  className="mt-1 w-full h-9 rounded-lg border border-[#142B3D]/15 dark:border-white/15 bg-[#F4F7FA] dark:bg-[#0B1520] px-2.5 font-mono tabular-nums"
                />
              </label>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
