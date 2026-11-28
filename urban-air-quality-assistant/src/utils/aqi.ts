import type {
  AqiCategoryInfo,
  AqiStandard,
  PollutantKey,
  PollutantReading,
  UnitSystem,
} from '../types';

/**
 * Official US EPA AQI linear interpolation:
 * I = ((I_high - I_low) / (C_high - C_low)) * (C - C_low) + I_low
 */
interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

// US EPA 2024 Revised PM2.5 (µg/m³, 24-hr equivalent truncated to 0.1)
const PM25_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0.0, cHigh: 9.0, iLow: 0, iHigh: 50 },
  { cLow: 9.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
  { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
  { cLow: 55.5, cHigh: 125.4, iLow: 151, iHigh: 200 },
  { cLow: 125.5, cHigh: 225.4, iLow: 201, iHigh: 300 },
  { cLow: 225.5, cHigh: 325.4, iLow: 301, iHigh: 400 },
  { cLow: 325.5, cHigh: 500.4, iLow: 401, iHigh: 500 },
];

// US EPA PM10 (µg/m³, truncated to integer)
const PM10_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
  { cLow: 55, cHigh: 154, iLow: 51, iHigh: 100 },
  { cLow: 155, cHigh: 254, iLow: 101, iHigh: 150 },
  { cLow: 255, cHigh: 354, iLow: 151, iHigh: 200 },
  { cLow: 355, cHigh: 424, iLow: 201, iHigh: 300 },
  { cLow: 425, cHigh: 504, iLow: 301, iHigh: 400 },
  { cLow: 505, cHigh: 604, iLow: 401, iHigh: 500 },
];

// US EPA O3 (ppb, 8-hr; conversion from µg/m³ at 25°C, 1 atm: 1 ppb ≈ 1.96 µg/m³)
const O3_PPB_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
  { cLow: 55, cHigh: 70, iLow: 51, iHigh: 100 },
  { cLow: 71, cHigh: 85, iLow: 101, iHigh: 150 },
  { cLow: 86, cHigh: 105, iLow: 151, iHigh: 200 },
  { cLow: 106, cHigh: 200, iLow: 201, iHigh: 300 },
];

// US EPA NO2 (ppb, 1-hr; conversion from µg/m³: 1 ppb ≈ 1.88 µg/m³)
const NO2_PPB_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 53, iLow: 0, iHigh: 50 },
  { cLow: 54, cHigh: 100, iLow: 51, iHigh: 100 },
  { cLow: 101, cHigh: 360, iLow: 101, iHigh: 150 },
  { cLow: 361, cHigh: 649, iLow: 151, iHigh: 200 },
  { cLow: 650, cHigh: 1249, iLow: 201, iHigh: 300 },
  { cLow: 1250, cHigh: 2049, iLow: 301, iHigh: 500 },
];

// US EPA SO2 (ppb, 1-hr; conversion from µg/m³: 1 ppb ≈ 2.62 µg/m³)
const SO2_PPB_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 35, iLow: 0, iHigh: 50 },
  { cLow: 36, cHigh: 75, iLow: 51, iHigh: 100 },
  { cLow: 76, cHigh: 185, iLow: 101, iHigh: 150 },
  { cLow: 186, cHigh: 304, iLow: 151, iHigh: 200 },
  { cLow: 305, cHigh: 604, iLow: 201, iHigh: 300 },
  { cLow: 605, cHigh: 1004, iLow: 301, iHigh: 500 },
];

// US EPA CO (ppm, 8-hr; conversion from µg/m³: 1 ppm ≈ 1145 µg/m³)
const CO_PPM_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0.0, cHigh: 4.4, iLow: 0, iHigh: 50 },
  { cLow: 4.5, cHigh: 9.4, iLow: 51, iHigh: 100 },
  { cLow: 9.5, cHigh: 12.4, iLow: 101, iHigh: 150 },
  { cLow: 12.5, cHigh: 15.4, iLow: 151, iHigh: 200 },
  { cLow: 15.5, cHigh: 30.4, iLow: 201, iHigh: 300 },
  { cLow: 30.5, cHigh: 50.4, iLow: 301, iHigh: 500 },
];

function interpolateBreakpoints(concentration: number, table: Breakpoint[]): number | null {
  if (!Number.isFinite(concentration) || concentration < 0) return null;
  for (const bp of table) {
    if (concentration >= bp.cLow && concentration <= bp.cHigh) {
      return Math.round(((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (concentration - bp.cLow) + bp.iLow);
    }
  }
  const last = table[table.length - 1];
  if (concentration > last.cHigh) {
    return 500;
  }
  return null;
}

export function calculatePollutantUsSubIndex(key: PollutantKey, valueUgM3: number | null): number | null {
  if (valueUgM3 === null || !Number.isFinite(valueUgM3) || valueUgM3 < 0) return null;
  switch (key) {
    case 'pm2_5': {
      const truncated = Math.floor(valueUgM3 * 10) / 10;
      return interpolateBreakpoints(truncated, PM25_BREAKPOINTS);
    }
    case 'pm10': {
      const truncated = Math.floor(valueUgM3);
      return interpolateBreakpoints(truncated, PM10_BREAKPOINTS);
    }
    case 'ozone': {
      const ppb = Math.floor(valueUgM3 / 1.96);
      return interpolateBreakpoints(ppb, O3_PPB_BREAKPOINTS);
    }
    case 'nitrogen_dioxide': {
      const ppb = Math.floor(valueUgM3 / 1.88);
      return interpolateBreakpoints(ppb, NO2_PPB_BREAKPOINTS);
    }
    case 'sulphur_dioxide': {
      const ppb = Math.floor(valueUgM3 / 2.62);
      return interpolateBreakpoints(ppb, SO2_PPB_BREAKPOINTS);
    }
    case 'carbon_monoxide': {
      const ppm = Math.floor((valueUgM3 / 1145) * 10) / 10;
      return interpolateBreakpoints(ppm, CO_PPM_BREAKPOINTS);
    }
  }
}

export function calculateFallbackUsAqi(
  pollutants: Record<PollutantKey, number | null>
): { aqi: number | null; dominant: PollutantKey | null } {
  let maxAqi: number | null = null;
  let dominant: PollutantKey | null = null;

  (Object.keys(pollutants) as PollutantKey[]).forEach((key) => {
    const sub = calculatePollutantUsSubIndex(key, pollutants[key]);
    if (sub !== null && (maxAqi === null || sub > maxAqi)) {
      maxAqi = sub;
      dominant = key;
    }
  });

  return { aqi: maxAqi, dominant };
}

export function getUsAqiCategory(aqi: number | null): AqiCategoryInfo {
  if (aqi === null || !Number.isFinite(aqi)) {
    return {
      level: 'unknown',
      label: 'Unavailable',
      shortLabel: 'N/A',
      color: '#64748B',
      bgTint: '#F1F5F9',
      darkBgTint: '#1E293B',
      textColor: '#475569',
      meaning: 'Air quality index data is currently unavailable for this location.',
      precaution: 'Check local environmental agency updates before planning strenuous outdoor activity.',
      rangeText: '—',
    };
  }

  if (aqi <= 50) {
    return {
      level: 'good',
      label: 'Good',
      shortLabel: 'Good',
      color: '#16A34A',
      bgTint: '#DCFCE7',
      darkBgTint: 'rgba(22, 163, 74, 0.16)',
      textColor: '#15803D',
      meaning: 'Air quality is satisfactory, and air pollution poses little or no risk for most people.',
      precaution: 'Outdoor activities and natural home ventilation are generally suitable.',
      rangeText: '0–50',
    };
  }
  if (aqi <= 100) {
    return {
      level: 'moderate',
      label: 'Moderate',
      shortLabel: 'Moderate',
      color: '#CA8A04',
      bgTint: '#FEF9C3',
      darkBgTint: 'rgba(202, 138, 4, 0.16)',
      textColor: '#A16207',
      meaning: 'Air quality is acceptable, though some pollutants may be a moderate concern for unusually sensitive people.',
      precaution: 'Unusually sensitive individuals should consider reducing prolonged heavy outdoor exertion.',
      rangeText: '51–100',
    };
  }
  if (aqi <= 150) {
    return {
      level: 'usg',
      label: 'Unhealthy for Sensitive Groups',
      shortLabel: 'Sensitive Groups',
      color: '#EA580C',
      bgTint: '#FFEDD5',
      darkBgTint: 'rgba(234, 88, 12, 0.18)',
      textColor: '#C2410C',
      meaning: 'Children, older adults, and people with heart or lung conditions may experience health effects.',
      precaution: 'Sensitive groups should limit prolonged outdoor exertion and keep indoor air filtered.',
      rangeText: '101–150',
    };
  }
  if (aqi <= 200) {
    return {
      level: 'unhealthy',
      label: 'Unhealthy',
      shortLabel: 'Unhealthy',
      color: '#DC2626',
      bgTint: '#FEE2E2',
      darkBgTint: 'rgba(220, 38, 38, 0.18)',
      textColor: '#B91C1C',
      meaning: 'Everyone may begin to experience health effects; sensitive groups may experience more serious effects.',
      precaution: 'Move vigorous workouts indoors, close windows during peak haze, and consider a well-fitting N95/FFP2 mask outdoors.',
      rangeText: '151–200',
    };
  }
  if (aqi <= 300) {
    return {
      level: 'very-unhealthy',
      label: 'Very Unhealthy',
      shortLabel: 'Very Unhealthy',
      color: '#9333EA',
      bgTint: '#F3E8FF',
      darkBgTint: 'rgba(147, 51, 234, 0.2)',
      textColor: '#7E22CE',
      meaning: 'Health alert: the risk of respiratory and cardiovascular effects is elevated for everyone.',
      precaution: 'Avoid outdoor exertion, keep windows tightly shut, run HEPA air filtration, and follow local health advisories.',
      rangeText: '201–300',
    };
  }
  return {
    level: 'hazardous',
    label: 'Hazardous',
    shortLabel: 'Hazardous',
    color: '#881337',
    bgTint: '#FFE4E6',
    darkBgTint: 'rgba(136, 19, 55, 0.28)',
    textColor: '#881337',
    meaning: 'Emergency conditions: the entire population is likely to be affected by severe pollution.',
    precaution: 'Remain indoors with filtered air, avoid all outdoor physical activity, and follow official emergency advisories.',
    rangeText: '301–500',
  };
}

export function getEuAqiCategory(aqi: number | null): AqiCategoryInfo {
  if (aqi === null || !Number.isFinite(aqi)) {
    return getUsAqiCategory(null);
  }
  if (aqi <= 20) {
    return { ...getUsAqiCategory(25), label: 'Good (EAQI)', shortLabel: 'Good', rangeText: '0–20' };
  }
  if (aqi <= 40) {
    return { ...getUsAqiCategory(45), label: 'Fair (EAQI)', shortLabel: 'Fair', color: '#65A30D', rangeText: '20–40' };
  }
  if (aqi <= 60) {
    return { ...getUsAqiCategory(75), label: 'Moderate (EAQI)', shortLabel: 'Moderate', rangeText: '40–60' };
  }
  if (aqi <= 80) {
    return { ...getUsAqiCategory(130), label: 'Poor (EAQI)', shortLabel: 'Poor', rangeText: '60–80' };
  }
  if (aqi <= 100) {
    return { ...getUsAqiCategory(180), label: 'Very Poor (EAQI)', shortLabel: 'Very Poor', rangeText: '80–100' };
  }
  return { ...getUsAqiCategory(260), label: 'Extremely Poor (EAQI)', shortLabel: 'Extremely Poor', rangeText: '100+' };
}

export function getAqiCategory(aqi: number | null, standard: AqiStandard): AqiCategoryInfo {
  return standard === 'eu' ? getEuAqiCategory(aqi) : getUsAqiCategory(aqi);
}

export const POLLUTANT_METADATA: Record<
  PollutantKey,
  {
    label: string;
    formula: string;
    defaultUnit: string;
    description: string;
    sources: string;
    whyItMatters: string;
    precaution: string;
  }
> = {
  pm2_5: {
    label: 'Fine Particulate Matter',
    formula: 'PM2.5',
    defaultUnit: 'µg/m³',
    description: 'Microscopic inhalable particles smaller than 2.5 micrometers in diameter—about 30 times thinner than a human hair.',
    sources: 'Vehicle exhaust, residential wood/coal heating, power plants, industrial emissions, crop residue burning, and winter smog.',
    whyItMatters: 'Because they are so tiny, PM2.5 particles penetrate deep into the lungs and can enter the bloodstream, aggravating asthma and cardiovascular strain.',
    precaution: 'Use a true HEPA air purifier indoors during elevated readings and wear a snug N95/FFP2 respirator if prolonged outdoor time is unavoidable.',
  },
  pm10: {
    label: 'Coarse Particulate Matter',
    formula: 'PM10',
    defaultUnit: 'µg/m³',
    description: 'Inhalable airborne particles up to 10 micrometers in diameter, including dust, pollen, and soot fragments.',
    sources: 'Road dust kicked up by traffic, construction sites, unpaved roads, industrial crushing, and windblown soil.',
    whyItMatters: 'Elevated PM10 irritates the eyes, nose, throat, and upper airways and can trigger coughing or wheezing in children and sensitive adults.',
    precaution: 'Wet-mop floors instead of dry sweeping, keep windows closed near busy roads, and remove outdoor shoes at the entryway.',
  },
  ozone: {
    label: 'Ground-Level Ozone',
    formula: 'O₃',
    defaultUnit: 'µg/m³',
    description: 'A reactive secondary gas formed near the ground when sunlight triggers reactions between vehicle/industrial emissions.',
    sources: 'Not emitted directly; created by sunlight reacting with nitrogen oxides (NOₓ) and volatile organic compounds from traffic and industry.',
    whyItMatters: 'High ozone levels inflame lung tissue, reduce lung capacity during exercise, and worsen asthma symptoms, especially on sunny afternoons.',
    precaution: 'Schedule strenuous outdoor workouts earlier in the morning before afternoon sunlight pushes ozone levels higher.',
  },
  nitrogen_dioxide: {
    label: 'Nitrogen Dioxide',
    formula: 'NO₂',
    defaultUnit: 'µg/m³',
    description: 'A reddish-brown reactive gas closely associated with urban traffic corridors and fuel combustion.',
    sources: 'Diesel and petrol motor vehicles, power generation, gas stoves without exhaust ventilation, and industrial boilers.',
    whyItMatters: 'Short-term spikes irritate airways and increase susceptibility to respiratory infections, particularly for children living near heavy traffic.',
    precaution: 'Choose quieter side streets away from idling traffic when walking and run a vented range hood whenever cooking with gas.',
  },
  sulphur_dioxide: {
    label: 'Sulphur Dioxide',
    formula: 'SO₂',
    defaultUnit: 'µg/m³',
    description: 'A sharp-smelling colorless gas released when sulfur-containing fossil fuels are burned.',
    sources: 'Coal- and oil-fired power plants, industrial smelting, heavy shipping fuels, and high-sulfur diesel combustion.',
    whyItMatters: 'SO₂ quickly irritates the lining of the nose, throat, and bronchial tubes and can rapidly provoke airway narrowing in people with asthma.',
    precaution: 'Stay indoors with windows closed when industrial plumes or haze are elevated and keep prescribed asthma relief inhalers accessible.',
  },
  carbon_monoxide: {
    label: 'Carbon Monoxide',
    formula: 'CO',
    defaultUnit: 'µg/m³',
    description: 'A colorless, odorless gas produced by incomplete combustion of carbon-based fuels.',
    sources: 'Idling vehicles in congested traffic, poorly vented heaters, generators, indoor charcoal/wood stoves, and enclosed parking garages.',
    whyItMatters: 'CO reduces the amount of oxygen carried in the bloodstream; high localized indoor or traffic exposure can cause headaches and fatigue.',
    precaution: 'Never idle vehicles in enclosed spaces, avoid running fuel heaters without ventilation, and install UL-certified CO detectors at home.',
  },
};

export function buildPollutantReadings(
  pollutants: Record<PollutantKey, number | null>,
  units: Record<PollutantKey, string>
): PollutantReading[] {
  const order: PollutantKey[] = [
    'pm2_5',
    'pm10',
    'ozone',
    'nitrogen_dioxide',
    'sulphur_dioxide',
    'carbon_monoxide',
  ];
  return order.map((key) => {
    const meta = POLLUTANT_METADATA[key];
    const value = pollutants[key];
    return {
      key,
      label: meta.label,
      formula: meta.formula,
      value,
      unit: units[key] || meta.defaultUnit,
      subIndexUsAqi: calculatePollutantUsSubIndex(key, value),
      description: meta.description,
      sources: meta.sources,
      whyItMatters: meta.whyItMatters,
      precaution: meta.precaution,
    };
  });
}

export function formatTemp(tempC: number | null, units: UnitSystem): string {
  if (tempC === null || !Number.isFinite(tempC)) return 'Unavailable';
  if (units === 'imperial') {
    return `${Math.round((tempC * 9) / 5 + 32)}°F`;
  }
  return `${Math.round(tempC)}°C`;
}

export function formatWind(speedKmh: number | null, units: UnitSystem): string {
  if (speedKmh === null || !Number.isFinite(speedKmh)) return 'Unavailable';
  if (units === 'imperial') {
    return `${(speedKmh * 0.621371).toFixed(1)} mph`;
  }
  return `${speedKmh.toFixed(1)} km/h`;
}

export function formatDistance(km: number, units: UnitSystem): string {
  if (units === 'imperial') {
    return `${(km * 0.621371).toFixed(1)} mi`;
  }
  return `${km.toFixed(1)} km`;
}

export function windDirectionLabel(deg: number | null): string {
  if (deg === null || !Number.isFinite(deg)) return 'Unavailable';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return `${dirs[idx]} (${Math.round(deg)}°)`;
}

export function describeWmoWeatherCode(code: number | null): string {
  if (code === null) return 'Conditions unavailable';
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Partly cloudy';
  if (code === 45 || code === 48) return 'Fog or freezing fog';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snowfall';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code >= 85 && code <= 86) return 'Snow showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Mixed skies';
}

export function explainWeatherPollutionImpact(
  tempC: number | null,
  humidityPct: number | null,
  windSpeedKmh: number | null,
  weatherCode: number | null
): string {
  const parts: string[] = [];

  if (windSpeedKmh !== null) {
    if (windSpeedKmh < 8) {
      parts.push('Calm winds slow pollutant dispersion, allowing vehicle and heating emissions to accumulate near ground level.');
    } else if (windSpeedKmh < 18) {
      parts.push('Light-to-moderate breeze provides modest atmospheric mixing, though localized traffic corridors can still trap haze.');
    } else {
      parts.push('Brisk winds actively disperse airborne particles and help dilute localized urban smog.');
    }
  }

  if (weatherCode !== null && (weatherCode === 45 || weatherCode === 48)) {
    parts.push('Fog often signals a shallow temperature inversion layer that traps fine winter smog close to the street.');
  } else if (weatherCode !== null && ((weatherCode >= 61 && weatherCode <= 67) || (weatherCode >= 80 && weatherCode <= 82))) {
    parts.push('Active rain helps wash larger particulate matter out of the lower atmosphere.');
  } else if (tempC !== null && tempC <= 10 && (windSpeedKmh === null || windSpeedKmh < 12)) {
    parts.push('Cool temperatures combined with low wind increase the likelihood of morning and evening temperature inversions.');
  } else if (humidityPct !== null && humidityPct >= 80) {
    parts.push('High humidity can make haze appear denser as water vapor clings to fine particulate aerosols.');
  }

  if (parts.length === 0) {
    return 'Wind speed, rain washout, and temperature inversions strongly determine whether urban emissions disperse or build up near ground level.';
  }
  return parts.join(' ');
}
