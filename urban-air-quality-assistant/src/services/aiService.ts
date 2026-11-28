import type {
  AirQualityData,
  AssistantStructuredResponse,
  LocationInfo,
  RoutineItem,
  UserRoutineProfile,
  WeatherData,
} from '../types';
import { getUsAqiCategory, POLLUTANT_METADATA, describeWmoWeatherCode } from '../utils/aqi';

export interface AiContextPayload {
  hasLiveData: boolean;
  isDemoMode: boolean;
  location: string | null;
  usAqi: number | null;
  aqiCategory: string | null;
  dominantPollutant: string | null;
  pollutants: Record<string, number | null> | null;
  weather: {
    temperatureC: number | null;
    humidityPct: number | null;
    windSpeedKmh: number | null;
    condition: string | null;
  } | null;
  bestForecastWindow: string | null;
  worstForecastWindow: string | null;
  profile: UserRoutineProfile;
}

export function findForecastWindows(air: AirQualityData | null): {
  bestWindow: string | null;
  worstWindow: string | null;
  bestAqi: number | null;
  worstAqi: number | null;
} {
  if (!air || air.hourly.length === 0) {
    return { bestWindow: null, worstWindow: null, bestAqi: null, worstAqi: null };
  }
  const next24 = air.hourly.slice(0, 24).filter((pt) => pt.usAqi !== null);
  if (next24.length === 0) {
    return { bestWindow: null, worstWindow: null, bestAqi: null, worstAqi: null };
  }

  let best = next24[0];
  let worst = next24[0];
  for (const pt of next24) {
    if ((pt.usAqi ?? 999) < (best.usAqi ?? 999)) best = pt;
    if ((pt.usAqi ?? -1) > (worst.usAqi ?? -1)) worst = pt;
  }

  const fmtHour = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(11, 16);
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };

  return {
    bestWindow: `${fmtHour(best.time)} (US AQI ${best.usAqi})`,
    worstWindow: `${fmtHour(worst.time)} (US AQI ${worst.usAqi})`,
    bestAqi: best.usAqi,
    worstAqi: worst.usAqi,
  };
}

export function buildAiContext(
  location: LocationInfo | null,
  air: AirQualityData | null,
  weather: WeatherData | null,
  profile: UserRoutineProfile
): AiContextPayload {
  const hasLiveData = Boolean(location && air && !air.isDemo);
  const windows = findForecastWindows(air);
  const category = air?.usAqi !== null && air?.usAqi !== undefined ? getUsAqiCategory(air.usAqi).label : null;

  return {
    hasLiveData,
    isDemoMode: Boolean(air?.isDemo),
    location: location
      ? [location.name, location.admin1, location.country].filter(Boolean).join(', ')
      : null,
    usAqi: air?.usAqi ?? null,
    aqiCategory: category,
    dominantPollutant: air?.dominantPollutant
      ? POLLUTANT_METADATA[air.dominantPollutant].formula
      : null,
    pollutants: air ? air.pollutants : null,
    weather: weather
      ? {
          temperatureC: weather.temperatureC,
          humidityPct: weather.humidityPct,
          windSpeedKmh: weather.windSpeedKmh,
          condition: describeWmoWeatherCode(weather.weatherCode),
        }
      : null,
    bestForecastWindow: windows.bestWindow,
    worstForecastWindow: windows.worstWindow,
    profile,
  };
}

/**
 * Deterministic rule-based fallback assistant when Gemini is unavailable.
 * Never invents AQI values and clearly distinguishes measured vs general guidance.
 */
export function generateDeterministicAssistantAnswer(
  question: string,
  ctx: AiContextPayload
): AssistantStructuredResponse {
  const q = question.toLowerCase();
  const hasMeasured = ctx.hasLiveData && ctx.usAqi !== null;
  const aqi = hasMeasured ? ctx.usAqi! : null;
  const cat = getUsAqiCategory(aqi);

  // Detect hypothetical AQI question (e.g., "if AQI reaches 250")
  const hypotheticalMatch = q.match(/aqi\s*(?:reaches|is|hits|at|above|over)?\s*(\d{2,3})/);
  const targetAqi = hypotheticalMatch ? Number(hypotheticalMatch[1]) : aqi;
  const effectiveCat = getUsAqiCategory(targetAqi);

  let currentSituation = '';
  if (hypotheticalMatch) {
    currentSituation = `You asked about a scenario with US AQI ${targetAqi} (${effectiveCat.label}).${
      hasMeasured
        ? ` For reference, your selected location (${ctx.location}) currently reports US AQI ${aqi} (${cat.label}).`
        : ' Live measurements for your location are not currently loaded, so this response provides general scenario guidance.'
    }`;
  } else if (hasMeasured) {
    const pm25Part =
      ctx.pollutants?.pm2_5 !== null && ctx.pollutants?.pm2_5 !== undefined
        ? ` Fine particulate matter (PM2.5) is ${ctx.pollutants.pm2_5.toFixed(1)} µg/m³.`
        : '';
    currentSituation = `Measured data for ${ctx.location} currently shows US AQI ${aqi} (${cat.label}).${pm25Part}${
      ctx.bestForecastWindow ? ` The lowest-AQI forecast window over the next 24 hours is around ${ctx.bestForecastWindow}.` : ''
    }`;
  } else if (ctx.isDemoMode) {
    currentSituation =
      'Live air quality data is currently unavailable and the app is displaying clearly labeled Demo Mode sample figures. The guidance below is general environmental-health advice rather than measured local readings.';
  } else {
    currentSituation =
      'No live location measurement is currently loaded. The recommendations below are general urban air-quality guidance—select a city or enable location access on the Dashboard for local readings.';
  }

  let mainRisk = effectiveCat.meaning;
  let recommendedAction = effectiveCat.precaution;
  let whatToAvoid =
    'Avoid idling vehicles, burning trash or incense indoors, and scheduling heavy outdoor exertion alongside congested roads.';
  let environmentalImpact =
    'Choosing public transport, carpooling, or combining errands reduces tailpipe NO₂ and fine particulate emissions in your immediate neighborhood.';

  if (q.includes('indoor') || q.includes('purifier') || q.includes('home') || q.includes('house')) {
    mainRisk =
      'Outdoor PM2.5 infiltrates through window gaps while indoor cooking smoke, dust, and incense can quietly raise particle levels inside.';
    recommendedAction = ctx.profile.hasAirPurifier
      ? 'Run your HEPA air purifier continuously in the main bedroom or living room with doors and windows closed during hazy hours, and always use a vented kitchen exhaust hood while cooking.'
      : 'Keep windows sealed during high-pollution hours, wet-mop floors instead of dry sweeping, use a kitchen exhaust fan while cooking, and time brief cross-ventilation for the lowest-AQI afternoon window.';
    whatToAvoid =
      'Avoid burning incense, candles, or solid fuels indoors, avoid dry dusting that resuspends particles, and do not rely on houseplants alone to remove heavy smog.';
    environmentalImpact =
      'Clean electric cooking methods, maintained HVAC/purifier filters, and avoiding indoor combustion protect indoor lungs while lowering neighborhood smoke.';
  } else if (q.includes('walk') || q.includes('run') || q.includes('exercise') || q.includes('cycling') || q.includes('bike')) {
    if (targetAqi !== null && targetAqi >= 151) {
      mainRisk = `At US AQI ${targetAqi} (${effectiveCat.label}), deep breathing during brisk walking, running, or cycling pulls significantly more fine particulates deep into the airways.`;
      recommendedAction =
        'Move cardio and cycling indoors today. If commuting is essential, switch to public transit or a closed-window carpool, and wear a snug N95/FFP2 mask when outdoors.';
      whatToAvoid =
        'Avoid morning workouts during winter temperature inversions and avoid cycling directly behind buses or heavy stop-and-go traffic.';
    } else if (targetAqi !== null && targetAqi >= 101) {
      mainRisk = `At US AQI ${targetAqi} (${effectiveCat.label}), prolonged outdoor exertion can irritate airways, especially for children, older adults, or people with asthma.`;
      recommendedAction = `Shorten outdoor duration, keep effort light-to-moderate, pick quieter green corridors away from main roads${
        ctx.bestForecastWindow ? `, and aim for around ${ctx.bestForecastWindow}` : ''
      }.`;
      whatToAvoid =
        'Avoid vigorous sprints or steep cycling routes along high-traffic arteries during rush hour.';
    } else {
      mainRisk =
        'When air quality is Good to Moderate, exposure risk is lower for most people, though roadside exhaust spikes can still occur along busy streets.';
      recommendedAction =
        'Light-to-moderate walking or cycling is generally lower risk right now; choose low-traffic streets or parks and monitor any sudden haze changes.';
      whatToAvoid =
        'Avoid exercising immediately beside idling traffic queues or active construction dust zones.';
    }
    environmentalImpact =
      'Replacing short car trips with walking or cycling when AQI is favorable eliminates tailpipe emissions entirely; during severe smog, shared transit offers the lowest emissions with lower personal breathing exposure.';
  } else if (q.includes('child') || q.includes('elder') || q.includes('family') || q.includes('senior') || q.includes('kid')) {
    mainRisk =
      'Children breathe faster relative to body weight while lungs are still developing, and older adults face heightened cardiovascular and respiratory stress from PM2.5 and NO₂.';
    recommendedAction =
      targetAqi !== null && targetAqi >= 101
        ? 'Shift children’s outdoor play indoors, keep a dedicated clean-air room with a HEPA purifier if available, keep prescribed inhalers/medications on hand, and watch for coughing or shortness of breath.'
        : 'Keep family outdoor play in parks away from major roads, monitor hourly AQI trends before school pickups, and maintain clean indoor ventilation habits.';
    whatToAvoid =
      'Avoid unmasked outdoor waiting near idling school buses, avoid vigorous recess play when US AQI exceeds 100, and avoid indoor smoke or aerosol sprays.';
    environmentalImpact =
      'Turning off car engines in school pickup lanes and organizing shared school carpools directly lowers NO₂ and particulate buildup where children breathe.';
  } else if (q.includes('winter') || q.includes('smog') || q.includes('250') || (targetAqi !== null && targetAqi >= 201)) {
    mainRisk =
      'Winter temperature inversions trap cold air, traffic exhaust, and heating smoke near ground level, pushing PM2.5 to Very Unhealthy or Hazardous levels.';
    recommendedAction =
      'Stay indoors as much as possible, seal drafty window gaps, run HEPA filtration continuously, wear a well-fitted N95/FFP2 respirator for unavoidable trips, and follow local official health advisories.';
    whatToAvoid =
      'Avoid early-morning and late-night outdoor exercise when inversions are strongest, avoid opening windows during peak smog, and avoid wood fires or backyard waste burning.';
    environmentalImpact =
      'During winter smog episodes, avoiding discretionary car trips, skipping wood/coal burning, and lowering home heating waste immediately helps prevent local pollution spikes from worsening.';
  } else if (q.includes('reduce') || q.includes('contribution') || q.includes('emission') || q.includes('sustain')) {
    mainRisk =
      'Everyday urban vehicle trips, engine idling, and inefficient energy use collectively drive a major share of city-level NO₂ and PM2.5.';
    recommendedAction =
      'Combine errands into a single trip, switch routine commutes to public transit or carpooling, switch off engines during stops longer than 30 seconds, and keep tires properly inflated.';
    whatToAvoid =
      'Avoid short cold-start solo car trips, idling in pickup lanes, and burning yard leaves or household waste.';
    environmentalImpact =
      'Shifting even a few solo car commutes per week to transit or carpooling cuts estimated passenger CO₂ emissions by roughly two-thirds to three-quarters while reducing local street-level exhaust.';
  }

  const cautionNote =
    targetAqi !== null && targetAqi >= 151
      ? 'This guidance is informational and does not replace professional medical advice. Because air quality is elevated, follow official local public health advisories and consult a clinician if you experience breathing symptoms.'
      : 'This assistant provides general environmental-health information, not medical diagnosis. No outdoor activity can be guaranteed completely risk-free; adjust plans if you feel irritation or have respiratory conditions.';

  return {
    currentSituation,
    mainRisk,
    recommendedAction,
    whatToAvoid,
    environmentalImpact,
    cautionNote,
  };
}

export async function askAiAssistant(
  question: string,
  ctx: AiContextPayload,
  history: Array<{ role: 'user' | 'assistant'; text: string }>
): Promise<{
  source: 'gemini' | 'deterministic';
  dataBasis: 'measured' | 'general_guidance';
  structured: AssistantStructuredResponse;
  fallbackReason?: string;
}> {
  try {
    const res = await fetch('/api/ai/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, context: ctx, history }),
    });
    const data = await res.json();
    if (!res.ok || !data?.structured) {
      throw new Error(data?.message || `Server responded with ${res.status}`);
    }
    return {
      source: 'gemini',
      dataBasis: data.dataBasis === 'measured' ? 'measured' : 'general_guidance',
      structured: data.structured as AssistantStructuredResponse,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Gemini service could not be reached.';
    return {
      source: 'deterministic',
      dataBasis: ctx.hasLiveData ? 'measured' : 'general_guidance',
      structured: generateDeterministicAssistantAnswer(question, ctx),
      fallbackReason: reason,
    };
  }
}

export function generateDeterministicRoutine(
  profile: UserRoutineProfile,
  ctx: AiContextPayload
): { summary: string; items: RoutineItem[] } {
  const aqi = ctx.hasLiveData && ctx.usAqi !== null ? ctx.usAqi : null;
  const highPollution = aqi !== null && aqi >= 151;
  const moderatePollution = aqi !== null && aqi >= 101 && aqi < 151;
  const locationLabel = ctx.location ?? 'your area';
  const bestHint = ctx.bestForecastWindow
    ? `around ${ctx.bestForecastWindow}`
    : 'mid-afternoon when mixing is typically strongest';

  const summary = aqi !== null
    ? `Tailored for ${locationLabel} (current US AQI ${aqi}, ${getUsAqiCategory(aqi).label}). Focuses on shifting outdoor activity toward cleaner hours (${bestHint}) and protecting indoor air.`
    : `General urban clean-air daily schedule (live local measurements unavailable). Select a city on the Dashboard to align ventilation and travel windows with your live hourly forecast.`;

  const items: RoutineItem[] = [
    {
      id: 'slot-1',
      period: 'Morning',
      time: '07:00 AM',
      activity: 'Morning AQI & Ventilation Check',
      recommendation: highPollution
        ? `Keep windows sealed during early morning haze and ${
            profile.hasAirPurifier
              ? 'run your HEPA air purifier on medium-high in bedrooms.'
              : 'keep interior doors closed to preserve cleaner room air.'
          }`
        : `Check the latest hourly AQI before opening windows; ${
            moderatePollution
              ? 'delay airing out until mid-afternoon when inversion layers typically lift.'
              : 'briefly cross-ventilate bedrooms if outdoor air smells clear and AQI stays under 100.'
          }`,
      reason:
        'Cool overnight air often traps vehicle and heating emissions near ground level in a shallow inversion layer.',
      expectedBenefit: 'Reduces early-morning indoor PM2.5 infiltration before the household wakes up.',
    },
    {
      id: 'slot-2',
      period: 'Morning',
      time: profile.exerciseTime === 'early_morning' ? '07:30 AM' : '08:30 AM',
      activity:
        profile.exerciseTime === 'none'
          ? 'Low-Emission Commute Preparation'
          : 'Daily Movement & Exercise',
      recommendation: highPollution
        ? 'Move cardio and stretching indoors today. Avoid outdoor jogging or brisk cycling while particulate levels are elevated.'
        : moderatePollution
        ? `Keep outdoor exercise light-to-moderate, stick to parks away from main roads, and shorten sessions${
            profile.hasVulnerableMembers ? '—especially for children or older adults.' : '.'
          }`
        : `Outdoor activity is lower risk when AQI remains under 100; choose green side streets away from heavy rush-hour lanes.`,
      reason:
        'Aerobic exertion multiplies breathing volume, increasing the total dose of inhaled particulates when smog is present.',
      expectedBenefit: 'Maintains daily fitness while keeping respiratory irritation and particulate dose low.',
    },
    {
      id: 'slot-3',
      period: 'Midday',
      time: '09:30 AM',
      activity: `Commute & Work/Study (${profile.occupation || 'Daily Schedule'})`,
      recommendation:
        profile.travelMethod === 'car' || profile.travelMethod === 'two_wheeler'
          ? `Combine errands into one trip, switch off the engine during stops over 30 seconds, and consider public transit or carpooling when practical.${
              highPollution ? ' Keep vehicle cabin air on recirculate in traffic.' : ''
            }`
          : highPollution && (profile.travelMethod === 'walking' || profile.travelMethod === 'cycling')
          ? 'Consider switching to public transit or carpooling during high-AQI hours, or wear a snug N95/FFP2 respirator along quiet side streets.'
          : `Continue your low-emission ${profile.travelMethod.replace('_', ' ')} routine while favoring lower-traffic corridors away from bus idling zones.`,
      reason:
        'Traffic intersections concentrate NO₂ and exhaust particulates; fewer solo trips also directly cut neighborhood emissions.',
      expectedBenefit: 'Lowers personal roadside exposure and reduces estimated daily tailpipe CO₂.',
    },
    {
      id: 'slot-4',
      period: 'Afternoon',
      time: '02:30 PM',
      activity: 'Strategic Home Ventilation Window',
      recommendation: highPollution
        ? `Even at the cleanest hour (${bestHint}), keep windows mostly closed and rely on indoor filtration; avoid outdoor dust-heavy chores.`
        : `Use the afternoon dispersion window (${bestHint}) for 15–20 minutes of cross-ventilation to flush indoor CO₂ and cooking moisture.`,
      reason:
        'Daytime warming breaks down morning inversions, frequently creating the lowest outdoor particulate window of the day.',
      expectedBenefit: 'Refreshes stale indoor air while minimizing outdoor smog intake.',
    },
    {
      id: 'slot-5',
      period: 'Evening',
      time: '06:30 PM',
      activity: 'Clean-Air Cooking & Household Protection',
      recommendation: `Run your kitchen exhaust hood before turning on burners, cover simmering pans, and avoid frying without ventilation.${
        profile.hasVulnerableMembers
          ? ' Keep children and older family members in a separate well-filtered room during heavy cooking.'
          : ''
      }`,
      reason:
        'High-heat cooking and gas burners release short bursts of indoor PM2.5 and NO₂ that linger if windows are shut for evening smog.',
      expectedBenefit: 'Prevents indoor evening pollution spikes during peak family time at home.',
    },
    {
      id: 'slot-6',
      period: 'Night',
      time: '09:30 PM',
      activity: 'Evening Wind-Down & Clean Sleep Environment',
      recommendation: `Close exterior windows before night temperatures drop, skip incense or scented candles, wipe surfaces with a damp cloth, and ${
        profile.hasAirPurifier
          ? 'set your HEPA purifier to quiet sleep mode overnight.'
          : 'keep bedroom doors closed after settling dust.'
      }`,
      reason:
        'Nighttime cooling rebuilds surface inversions, often raising outdoor PM2.5 late in the evening while bedrooms accumulate trapped particles.',
      expectedBenefit: 'Supports restorative sleep with cleaner overnight breathing air.',
    },
  ];

  return { summary, items };
}

export async function generatePersonalizedRoutine(
  profile: UserRoutineProfile,
  ctx: AiContextPayload
): Promise<{
  source: 'gemini' | 'deterministic';
  summary: string;
  items: RoutineItem[];
  fallbackReason?: string;
}> {
  try {
    const res = await fetch('/api/ai/routine', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile, airContext: ctx }),
    });
    const data = await res.json();
    if (!res.ok || !Array.isArray(data?.items) || data.items.length === 0) {
      throw new Error(data?.message || `Server responded with ${res.status}`);
    }
    return {
      source: 'gemini',
      summary: String(data.summary || ''),
      items: data.items as RoutineItem[],
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Gemini service unavailable.';
    const det = generateDeterministicRoutine(profile, ctx);
    return {
      source: 'deterministic',
      summary: det.summary,
      items: det.items,
      fallbackReason: reason,
    };
  }
}

export async function generateAwarenessMessage(params: {
  topic: string;
  audience: string;
  tone: string;
  locationContext: { location: string; usAqi: number; category: string } | null;
}): Promise<{
  source: 'gemini' | 'deterministic';
  title: string;
  message: string;
  callToAction: string;
  fallbackReason?: string;
}> {
  try {
    const res = await fetch('/api/ai/awareness', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok || !data?.message) {
      throw new Error(data?.message || `Server responded with ${res.status}`);
    }
    return {
      source: 'gemini',
      title: String(data.title || params.topic),
      message: String(data.message),
      callToAction: String(data.callToAction || ''),
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Gemini service unavailable.';
    const locLine = params.locationContext
      ? `In ${params.locationContext.location}, current reported US AQI is ${params.locationContext.usAqi} (${params.locationContext.category}). `
      : '';
    return {
      source: 'deterministic',
      title: `${params.topic} — ${params.audience} Note`,
      message: `Hello neighbors and ${params.audience.toLowerCase()}, ${locLine}Small everyday choices add up when urban haze and winter smog settle over our streets. Today we can protect local lungs by turning off idling engines while waiting, combining errands or carpooling whenever practical, and keeping home ventilation timed to cleaner afternoon hours. Let's look out for children, older adults, and anyone with asthma by sharing timely air-quality updates.`,
      callToAction: 'Pick one low-emission habit today—such as switching off your engine during pickups or sharing a ride—and invite one neighbor to join.',
      fallbackReason: reason,
    };
  }
}
