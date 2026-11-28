export type NavSection =
  | 'dashboard'
  | 'assistant'
  | 'routine'
  | 'indoor'
  | 'transport'
  | 'impact'
  | 'education'
  | 'community'
  | 'settings';

export type AqiStandard = 'us' | 'eu';
export type UnitSystem = 'metric' | 'imperial';
export type ThemeMode = 'light' | 'dark';

export interface LocationInfo {
  id: string;
  name: string;
  admin1?: string;
  country?: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  source: 'search' | 'geolocation' | 'preset';
}

export type PollutantKey =
  | 'pm2_5'
  | 'pm10'
  | 'ozone'
  | 'nitrogen_dioxide'
  | 'sulphur_dioxide'
  | 'carbon_monoxide';

export interface PollutantReading {
  key: PollutantKey;
  label: string;
  formula: string;
  value: number | null;
  unit: string;
  subIndexUsAqi: number | null;
  description: string;
  sources: string;
  whyItMatters: string;
  precaution: string;
}

export interface HourlyAirPoint {
  time: string; // ISO string
  usAqi: number | null;
  euAqi: number | null;
  pm2_5: number | null;
  pm10: number | null;
  ozone: number | null;
  nitrogen_dioxide: number | null;
  sulphur_dioxide: number | null;
  carbon_monoxide: number | null;
}

export interface AirQualityData {
  fetchedAt: string;
  timezone: string;
  usAqi: number | null;
  usAqiCalculated: boolean;
  euAqi: number | null;
  dominantPollutant: PollutantKey | null;
  pollutants: Record<PollutantKey, number | null>;
  units: Record<PollutantKey, string>;
  hourly: HourlyAirPoint[];
  isDemo: boolean;
}

export interface WeatherData {
  fetchedAt: string;
  temperatureC: number | null;
  apparentTempC: number | null;
  humidityPct: number | null;
  windSpeedKmh: number | null;
  windDirectionDeg: number | null;
  weatherCode: number | null;
  surfacePressureHpa: number | null;
  isDemo: boolean;
}

export interface AqiCategoryInfo {
  level: 'good' | 'moderate' | 'usg' | 'unhealthy' | 'very-unhealthy' | 'hazardous' | 'unknown';
  label: string;
  shortLabel: string;
  color: string;
  bgTint: string;
  darkBgTint: string;
  textColor: string;
  meaning: string;
  precaution: string;
  rangeText: string;
}

export interface UserRoutineProfile {
  occupation: string;
  outdoorDuration: 'under_30m' | '30_to_60m' | '1_to_2h' | 'over_2h';
  exerciseTime: 'early_morning' | 'mid_morning' | 'afternoon' | 'evening' | 'none';
  travelMethod: TravelMode;
  hasVulnerableMembers: boolean;
  hasAirPurifier: boolean;
  worksIndoors: boolean;
}

export interface RoutineItem {
  id: string;
  period: string;
  time: string;
  activity: string;
  recommendation: string;
  reason: string;
  expectedBenefit: string;
}

export interface SavedRoutineState {
  dateKey: string; // YYYY-MM-DD
  locationName: string;
  source: 'gemini' | 'deterministic';
  summary: string;
  items: RoutineItem[];
  completedIds: string[];
}

export type TravelMode =
  | 'walking'
  | 'cycling'
  | 'public_transport'
  | 'carpooling'
  | 'two_wheeler'
  | 'car';

export type ImpactActionType =
  | 'public_transport'
  | 'carpooling'
  | 'avoided_trip'
  | 'active_travel'
  | 'reduced_idling'
  | 'energy_efficiency';

export interface ImpactRecord {
  id: string;
  date: string; // YYYY-MM-DD
  timestamp: string;
  actionType: ImpactActionType;
  label: string;
  quantity: number; // km, minutes, or actions
  unit: 'km' | 'min' | 'actions';
  estimatedCo2Kg: number;
  note?: string;
}

export interface EmissionFactors {
  carKgPerKm: number;
  twoWheelerKgPerKm: number;
  carpoolKgPerKm: number;
  publicTransitKgPerKm: number;
  idlingKgPerMin: number;
  energyActionKg: number;
}

export interface AlertPreferences {
  enabled: boolean;
  thresholdUsAqi: number;
  frequency: 'on_open' | 'every_30m' | 'every_60m';
  browserNotifications: boolean;
}

export interface UserPreferences {
  theme: ThemeMode;
  aqiStandard: AqiStandard;
  units: UnitSystem;
  alerts: AlertPreferences;
}

export interface AssistantStructuredResponse {
  currentSituation: string;
  mainRisk: string;
  recommendedAction: string;
  whatToAvoid: string;
  environmentalImpact: string;
  cautionNote: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  timestamp: string;
  text?: string;
  source?: 'gemini' | 'deterministic';
  dataBasis?: 'measured' | 'general_guidance';
  fallbackReason?: string;
  structured?: AssistantStructuredResponse;
}
