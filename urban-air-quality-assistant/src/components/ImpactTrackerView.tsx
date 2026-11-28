import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Leaf, Plus, Trash2 } from 'lucide-react';
import type {
  EmissionFactors,
  ImpactActionType,
  ImpactRecord,
  ThemeMode,
} from '../types';
import { getTodayDateKey } from '../utils/storage';

interface ImpactTrackerViewProps {
  records: ImpactRecord[];
  emissionFactors: EmissionFactors;
  theme: ThemeMode;
  onAddRecord: (rec: ImpactRecord) => void;
  onDeleteRecord: (id: string) => void;
}

const ACTION_OPTIONS: Array<{
  type: ImpactActionType;
  label: string;
  unit: 'km' | 'min' | 'actions';
  defaultQty: number;
  promptLabel: string;
}> = [
  {
    type: 'public_transport',
    label: 'Used public transportation',
    unit: 'km',
    defaultQty: 10,
    promptLabel: 'Trip distance (km)',
  },
  {
    type: 'carpooling',
    label: 'Shared a carpool ride',
    unit: 'km',
    defaultQty: 12,
    promptLabel: 'Trip distance (km)',
  },
  {
    type: 'avoided_trip',
    label: 'Avoided an unnecessary car trip',
    unit: 'km',
    defaultQty: 6,
    promptLabel: 'Car distance avoided (km)',
  },
  {
    type: 'active_travel',
    label: 'Walked or cycled (suitable AQI)',
    unit: 'km',
    defaultQty: 4,
    promptLabel: 'Distance walked/cycled (km)',
  },
  {
    type: 'reduced_idling',
    label: 'Reduced vehicle engine idling',
    unit: 'min',
    defaultQty: 10,
    promptLabel: 'Minutes of idling avoided',
  },
  {
    type: 'energy_efficiency',
    label: 'Home energy-efficiency action',
    unit: 'actions',
    defaultQty: 1,
    promptLabel: 'Number of actions (e.g., thermostat/LED/unplug)',
  },
];

export const ImpactTrackerView: React.FC<ImpactTrackerViewProps> = ({
  records,
  emissionFactors,
  theme,
  onAddRecord,
  onDeleteRecord,
}) => {
  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [actionType, setActionType] = useState<ImpactActionType>('public_transport');
  const [quantity, setQuantity] = useState('10');
  const [note, setNote] = useState('');

  const selectedMeta =
    ACTION_OPTIONS.find((a) => a.type === actionType) ?? ACTION_OPTIONS[0];

  const computeEstimatedCo2 = (type: ImpactActionType, qty: number): number => {
    switch (type) {
      case 'public_transport':
        return Math.max(0, (emissionFactors.carKgPerKm - emissionFactors.publicTransitKgPerKm) * qty);
      case 'carpooling':
        return Math.max(0, (emissionFactors.carKgPerKm - emissionFactors.carpoolKgPerKm) * qty);
      case 'avoided_trip':
      case 'active_travel':
        return Math.max(0, emissionFactors.carKgPerKm * qty);
      case 'reduced_idling':
        return Math.max(0, emissionFactors.idlingKgPerMin * qty);
      case 'energy_efficiency':
        return Math.max(0, emissionFactors.energyActionKg * qty);
    }
  };

  const previewCo2 = computeEstimatedCo2(actionType, Math.max(0, Number(quantity) || 0));

  const handleLogAction = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Math.max(0.5, Number(quantity) || 0);
    if (qty <= 0) return;

    onAddRecord({
      id: `imp-${Date.now()}`,
      date: getTodayDateKey(),
      timestamp: new Date().toISOString(),
      actionType,
      label: selectedMeta.label,
      quantity: qty,
      unit: selectedMeta.unit,
      estimatedCo2Kg: Number(computeEstimatedCo2(actionType, qty).toFixed(2)),
      note: note.trim() || undefined,
    });
    setNote('');
  };

  // Filtered records based on view horizon
  const now = new Date();
  const cutoffDays = viewMode === 'daily' ? 1 : viewMode === 'weekly' ? 7 : 30;
  const filteredRecords = useMemo(() => {
    const todayStr = getTodayDateKey();
    if (viewMode === 'daily') {
      return records.filter((r) => r.date === todayStr);
    }
    const cutoff = new Date(now.getTime() - (cutoffDays - 1) * 86400 * 1000);
    cutoff.setHours(0, 0, 0, 0);
    return records.filter((r) => {
      const d = new Date(`${r.date}T12:00:00`);
      return d >= cutoff;
    });
  }, [records, viewMode, cutoffDays]);

  const totalCo2 = filteredRecords.reduce((acc, r) => acc + r.estimatedCo2Kg, 0);
  const lowEmissionTrips = filteredRecords.filter(
    (r) =>
      r.actionType === 'public_transport' ||
      r.actionType === 'carpooling' ||
      r.actionType === 'avoided_trip' ||
      r.actionType === 'active_travel'
  ).length;
  const totalActions = filteredRecords.length;

  // Weekly goal progress (e.g., 10 kg estimated CO2 avoided/week)
  const weeklyTargetKg = 10;
  const weeklyCo2 = useMemo(() => {
    const cutoff = new Date(now.getTime() - 6 * 86400 * 1000);
    cutoff.setHours(0, 0, 0, 0);
    return records
      .filter((r) => new Date(`${r.date}T12:00:00`) >= cutoff)
      .reduce((sum, r) => sum + r.estimatedCo2Kg, 0);
  }, [records]);
  const weeklyProgressPct = Math.min(100, Math.round((weeklyCo2 / weeklyTargetKg) * 100));

  // Build chart series
  const chartSeries = useMemo(() => {
    if (viewMode === 'daily') {
      return ACTION_OPTIONS.map((opt) => {
        const sum = filteredRecords
          .filter((r) => r.actionType === opt.type)
          .reduce((acc, r) => acc + r.estimatedCo2Kg, 0);
        return {
          label: opt.label.split(' ').slice(0, 2).join(' '),
          co2: Number(sum.toFixed(2)),
        };
      });
    }

    const days = viewMode === 'weekly' ? 7 : 30;
    const buckets: Array<{ dateKey: string; label: string; co2: number }> = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400 * 1000);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateKey = `${y}-${m}-${day}`;
      const label =
        viewMode === 'weekly'
          ? d.toLocaleDateString([], { weekday: 'short' })
          : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
      const co2 = records
        .filter((r) => r.date === dateKey)
        .reduce((acc, r) => acc + r.estimatedCo2Kg, 0);
      buckets.push({ dateKey, label, co2: Number(co2.toFixed(2)) });
    }
    return buckets;
  }, [records, filteredRecords, viewMode]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#142B3D] dark:text-[#EDF4FA]">
              Environmental Impact Tracker
            </h1>
            <p className="mt-1 text-sm text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
              Log everyday low-emission choices and monitor your estimated contribution toward
              cleaner urban air. All totals are transparent estimates saved locally.
            </p>
          </div>

          <div
            role="group"
            aria-label="Impact tracker timeframe"
            className="inline-flex items-center gap-1 rounded-xl bg-[#F4F7FA] dark:bg-[#0B1520] p-1 self-start sm:self-auto"
          >
            {(['daily', 'weekly', 'monthly'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors cursor-pointer ${
                  viewMode === m
                    ? 'bg-white dark:bg-[#1A2E42] text-[#142B3D] dark:text-white shadow-xs'
                    : 'text-[#142B3D]/65 dark:text-[#EDF4FA]/65 hover:text-[#142B3D] dark:hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5 border-t border-[#142B3D]/8 dark:border-white/10">
          <div>
            <p className="text-xs font-medium text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
              Estimated CO₂ Avoided ({viewMode})
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#15803D] dark:text-emerald-400">
              {totalCo2.toFixed(2)} <span className="text-sm font-normal">kg CO₂e</span>
            </p>
            <p className="text-[11px] text-[#142B3D]/50 dark:text-[#EDF4FA]/50">
              Estimated via configurable factors
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
              Low-Emission Trips
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#142B3D] dark:text-[#EDF4FA]">
              {lowEmissionTrips}
            </p>
            <p className="text-[11px] text-[#142B3D]/50 dark:text-[#EDF4FA]/50">
              Transit, carpool, walk/bike, avoided
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
              Sustainable Actions Logged
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#142B3D] dark:text-[#EDF4FA]">
              {totalActions}
            </p>
            <p className="text-[11px] text-[#142B3D]/50 dark:text-[#EDF4FA]/50">
              In selected {viewMode} window
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-medium text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
              <span>Weekly Progress (10 kg goal)</span>
              <span className="font-mono font-semibold tabular-nums text-[#3478F6]">
                {weeklyProgressPct}%
              </span>
            </div>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#142B3D] dark:text-[#EDF4FA]">
              {weeklyCo2.toFixed(2)} / {weeklyTargetKg} kg
            </p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F4F7FA] dark:bg-[#0B1520]">
              <div
                className="h-full rounded-full bg-[#16A34A] transition-all duration-300"
                style={{ width: `${weeklyProgressPct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Log Action Form + Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-5 rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6">
          <h2 className="text-lg font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
            Log a Sustainable Action
          </h2>
          <p className="mt-1 text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
            Record low-emission choices to track your personal estimated CO₂ impact.
          </p>

          <form onSubmit={handleLogAction} className="mt-5 space-y-4">
            <label className="block">
              <span className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                Action type
              </span>
              <select
                value={actionType}
                onChange={(e) => {
                  const nextType = e.target.value as ImpactActionType;
                  setActionType(nextType);
                  const found = ACTION_OPTIONS.find((o) => o.type === nextType);
                  if (found) setQuantity(String(found.defaultQty));
                }}
                className="mt-1.5 w-full h-10 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#0B1520] px-3 text-sm text-[#142B3D] dark:text-[#EDF4FA] focus:border-[#3478F6] focus:outline-none"
              >
                {ACTION_OPTIONS.map((opt) => (
                  <option key={opt.type} value={opt.type}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                {selectedMeta.promptLabel}
              </span>
              <input
                type="number"
                min={0.5}
                max={500}
                step={selectedMeta.unit === 'actions' ? 1 : 0.5}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1.5 w-full h-10 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#0B1520] px-3 font-mono text-sm tabular-nums text-[#142B3D] dark:text-[#EDF4FA] focus:border-[#3478F6] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                Short note (optional)
              </span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g., Metro to college, turned off engine at pickup"
                className="mt-1.5 w-full h-10 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#0B1520] px-3 text-sm text-[#142B3D] dark:text-[#EDF4FA] focus:border-[#3478F6] focus:outline-none"
              />
            </label>

            <div className="rounded-xl bg-[#D9F5E8]/60 dark:bg-[#122925] px-4 py-3 flex items-center justify-between text-xs">
              <span className="text-[#142B3D]/80 dark:text-[#EDF4FA]/80">
                Estimated CO₂ avoided:
              </span>
              <span className="font-mono text-sm font-bold tabular-nums text-[#15803D] dark:text-emerald-400">
                ~{previewCo2.toFixed(2)} kg CO₂e
              </span>
            </div>

            <button
              type="submit"
              className="w-full inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#3478F6] px-4 text-sm font-semibold text-white hover:bg-[#2563EB] transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Action Entry</span>
            </button>
          </form>
        </section>

        {/* Chart */}
        <section className="lg:col-span-7 rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
              Estimated CO₂ Avoided ({viewMode === 'daily' ? 'Today by Category' : viewMode === 'weekly' ? 'Last 7 Days' : 'Last 30 Days'})
            </h2>
            <p className="mt-0.5 text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
              Values represent estimated kg CO₂e avoided compared to solo petrol car travel or idling.
            </p>
          </div>

          <div className="mt-6 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartSeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(20,43,61,0.08)'}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: theme === 'dark' ? '#9CB3C9' : '#536A7E' }}
                  tickLine={false}
                  axisLine={false}
                  interval={viewMode === 'monthly' ? 4 : 0}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: theme === 'dark' ? '#9CB3C9' : '#536A7E' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(52,120,246,0.06)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload as { label: string; co2: number };
                    return (
                      <div className="rounded-xl border border-[#142B3D]/15 dark:border-white/15 bg-white dark:bg-[#112030] px-3 py-2 shadow-md text-xs">
                        <p className="font-semibold text-[#142B3D] dark:text-[#EDF4FA]">{p.label}</p>
                        <p className="mt-0.5 font-mono tabular-nums text-[#15803D] dark:text-emerald-400">
                          Est. {p.co2.toFixed(2)} kg CO₂e avoided
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="co2" fill="#3478F6" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <p className="mt-4 text-[11px] text-[#142B3D]/55 dark:text-[#EDF4FA]/55">
            Assumptions: Solo car {emissionFactors.carKgPerKm} kg/km &middot; Public transit{' '}
            {emissionFactors.publicTransitKgPerKm} kg/km &middot; Carpool{' '}
            {emissionFactors.carpoolKgPerKm} kg/km &middot; Idling {emissionFactors.idlingKgPerMin}{' '}
            kg/min &middot; Energy step {emissionFactors.energyActionKg} kg/action.
          </p>
        </section>
      </div>

      {/* Logged History */}
      <section className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6">
        <h2 className="text-lg font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
          Logged Actions History
        </h2>

        {records.length === 0 ? (
          <div className="py-10 text-center">
            <Leaf className="mx-auto h-8 w-8 text-[#3478F6]/60" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-[#142B3D] dark:text-[#EDF4FA]">
              No actions logged yet
            </p>
            <p className="mt-1 text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
              Use the form above or log a commute directly from the Transport Advisor to start
              tracking your estimated impact.
            </p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#142B3D]/10 dark:border-white/10 text-xs text-[#142B3D]/55 dark:text-[#EDF4FA]/55">
                  <th className="py-2.5 font-semibold">Date</th>
                  <th className="py-2.5 font-semibold">Action</th>
                  <th className="py-2.5 font-semibold text-right">Amount</th>
                  <th className="py-2.5 font-semibold text-right">Est. CO₂ Avoided</th>
                  <th className="py-2.5 font-semibold text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#142B3D]/6 dark:divide-white/8">
                {records.slice(0, 25).map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 font-mono text-xs tabular-nums text-[#142B3D]/65 dark:text-[#EDF4FA]/65 whitespace-nowrap">
                      {r.date}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-[#142B3D] dark:text-[#EDF4FA]">{r.label}</p>
                      {r.note && (
                        <p className="text-xs text-[#142B3D]/55 dark:text-[#EDF4FA]/55">{r.note}</p>
                      )}
                    </td>
                    <td className="py-3 text-right font-mono text-xs tabular-nums text-[#142B3D]/75 dark:text-[#EDF4FA]/75 whitespace-nowrap">
                      {r.quantity} {r.unit}
                    </td>
                    <td className="py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#15803D] dark:text-emerald-400 whitespace-nowrap">
                      ~{r.estimatedCo2Kg.toFixed(2)} kg
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(r.id)}
                        aria-label={`Delete ${r.label} entry from ${r.date}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#142B3D]/45 hover:bg-red-50 hover:text-red-600 dark:text-[#EDF4FA]/45 dark:hover:bg-red-950/40 dark:hover:text-red-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
