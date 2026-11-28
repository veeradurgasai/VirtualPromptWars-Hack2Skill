import type {
  EmissionFactors,
  ImpactRecord,
  LocationInfo,
  SavedRoutineState,
  UserPreferences,
  UserRoutineProfile,
} from '../types';

export const STORAGE_KEYS = {
  LOCATION: 'uaqa_last_location_v1',
  PREFERENCES: 'uaqa_preferences_v1',
  ROUTINE_PROFILE: 'uaqa_routine_profile_v1',
  SAVED_ROUTINE: 'uaqa_saved_routine_v1',
  IMPACT_RECORDS: 'uaqa_impact_records_v1',
  EMISSION_FACTORS: 'uaqa_emission_factors_v1',
  INDOOR_CHECKLIST: 'uaqa_indoor_checklist_v1',
} as const;

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'light',
  aqiStandard: 'us',
  units: 'metric',
  alerts: {
    enabled: true,
    thresholdUsAqi: 150,
    frequency: 'on_open',
    browserNotifications: false,
  },
};

export const DEFAULT_ROUTINE_PROFILE: UserRoutineProfile = {
  occupation: 'Office / Remote Hybrid',
  outdoorDuration: '30_to_60m',
  exerciseTime: 'early_morning',
  travelMethod: 'public_transport',
  hasVulnerableMembers: true,
  hasAirPurifier: false,
  worksIndoors: true,
};

/**
 * Transparent, documented emission factor defaults (kg CO2e).
 * Sources: UK DESNZ / DEFRA & US EPA average passenger vehicle factors.
 * Clearly presented in UI as configurable estimates, not measured emissions.
 */
export const DEFAULT_EMISSION_FACTORS: EmissionFactors = {
  carKgPerKm: 0.192, // Average mid-size petrol passenger car (1 occupant)
  twoWheelerKgPerKm: 0.103, // Average petrol motorcycle/scooter
  carpoolKgPerKm: 0.064, // Car shared by 3 passengers (0.192 / 3)
  publicTransitKgPerKm: 0.041, // Blended urban bus / metro rail per passenger-km
  idlingKgPerMin: 0.036, // ~2.16 kg CO2/hr average passenger car idling
  energyActionKg: 0.85, // Conservative single daily home energy efficiency step
};

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    if (parsed === null || parsed === undefined) return fallback;
    return parsed;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / private-browsing errors gracefully
  }
}

export function clearAllAppStorage(): void {
  try {
    Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore
  }
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadInitialLocation(): LocationInfo | null {
  return loadFromStorage<LocationInfo | null>(STORAGE_KEYS.LOCATION, null);
}

export function loadInitialPreferences(): UserPreferences {
  const saved = loadFromStorage<Partial<UserPreferences>>(STORAGE_KEYS.PREFERENCES, {});
  return {
    ...DEFAULT_PREFERENCES,
    ...saved,
    alerts: {
      ...DEFAULT_PREFERENCES.alerts,
      ...(saved.alerts ?? {}),
    },
  };
}

export function loadInitialProfile(): UserRoutineProfile {
  return {
    ...DEFAULT_ROUTINE_PROFILE,
    ...loadFromStorage<Partial<UserRoutineProfile>>(STORAGE_KEYS.ROUTINE_PROFILE, {}),
  };
}

export function loadInitialRoutine(): SavedRoutineState | null {
  return loadFromStorage<SavedRoutineState | null>(STORAGE_KEYS.SAVED_ROUTINE, null);
}

export function loadInitialImpactRecords(): ImpactRecord[] {
  return loadFromStorage<ImpactRecord[]>(STORAGE_KEYS.IMPACT_RECORDS, []);
}

export function loadInitialEmissionFactors(): EmissionFactors {
  return {
    ...DEFAULT_EMISSION_FACTORS,
    ...loadFromStorage<Partial<EmissionFactors>>(STORAGE_KEYS.EMISSION_FACTORS, {}),
  };
}
