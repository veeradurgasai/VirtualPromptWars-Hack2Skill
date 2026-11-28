import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function classifyGeminiError(err: unknown): { status: number; code: string; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  if (lower.includes('403') || lower.includes('permission_denied')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message: 'Gemini API access denied. Check your API key in Settings > Secrets.',
    };
  }
  if (lower.includes('400') || lower.includes('api_key_invalid')) {
    return {
      status: 400,
      code: 'API_KEY_INVALID',
      message: 'Gemini API key appears invalid. Verify your key in Settings > Secrets.',
    };
  }
  if (lower.includes('429') || lower.includes('resource_exhausted')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message: 'Gemini API rate limit reached. Please retry shortly or use deterministic guidance.',
    };
  }
  return {
    status: 502,
    code: 'UPSTREAM_ERROR',
    message: 'Gemini service is temporarily unavailable.',
  };
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
  });
});

app.post('/api/ai/assistant', async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_NOT_CONFIGURED',
      message: 'Gemini API key is not configured on the server. Using local rule-based guidance instead.',
    });
    return;
  }

  const { question, context, history } = req.body ?? {};
  if (typeof question !== 'string' || !question.trim()) {
    res.status(400).json({ error: 'INVALID_INPUT', message: 'Please provide a question.' });
    return;
  }

  const sanitizedQuestion = question.trim().slice(0, 1000);
  const hasLiveData = Boolean(context?.hasLiveData && !context?.isDemoMode);

  const systemInstruction = `You are the Urban Air Quality Assistant, a careful, practical environmental-health advisor helping families and communities navigate severe winter smog and urban air pollution.

STRICT SAFETY AND RELIABILITY RULES:
1. NEVER invent, guess, or fabricate AQI numbers, pollutant concentrations, or weather figures. Only cite numbers explicitly provided in the CONTEXT JSON below.
2. If hasLiveData is false or isDemoMode is true, explicitly state in currentSituation that live measurements are unavailable (or demo sample data is active) and that your advice is based on general air-quality guidance rather than current local measurements.
3. NEVER claim that an external API succeeded when live data is missing.
4. NEVER guarantee that any outdoor activity is "completely safe". Use cautious phrasing such as "lower risk", "generally suitable for most people", or "consider reducing exertion".
5. NEVER diagnose medical conditions or replace professional medical advice.
6. During Unhealthy, Very Unhealthy, or Hazardous AQI (US AQI >= 151), explicitly recommend following local official public health advisories.
7. Clearly distinguish between measured/reported data from the app context and general environmental-health guidance.
8. Keep every field concise, calm, practical, and directly actionable (2-4 sentences per field). Do not use markdown headers or code blocks inside JSON strings.`;

  const priorTurns = Array.isArray(history)
    ? history
        .slice(-4)
        .map((h: { role?: string; text?: string }) => `${h.role === 'user' ? 'User' : 'Assistant'}: ${String(h.text ?? '').slice(0, 300)}`)
        .join('\n')
    : '';

  const prompt = `CONTEXT (Authoritative Application Data):
${JSON.stringify(context ?? { hasLiveData: false }, null, 2)}

${priorTurns ? `RECENT CONVERSATION:\n${priorTurns}\n\n` : ''}USER QUESTION:
${sanitizedQuestion}

Respond strictly in the requested JSON schema.`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            currentSituation: {
              type: Type.STRING,
              description: 'Summary of the current air quality/weather situation based strictly on provided context, or stating that live data is unavailable.',
            },
            mainRisk: {
              type: Type.STRING,
              description: 'Primary health or pollution exposure concern relevant to the question.',
            },
            recommendedAction: {
              type: Type.STRING,
              description: 'Clear, practical steps the user and their family can take now.',
            },
            whatToAvoid: {
              type: Type.STRING,
              description: 'Specific activities, habits, or exposures to avoid under these conditions.',
            },
            environmentalImpact: {
              type: Type.STRING,
              description: 'How the user’s low-emission choices affect local air quality, or N/A if purely protective.',
            },
            cautionNote: {
              type: Type.STRING,
              description: 'Brief medical/safety disclaimer or local advisory reminder.',
            },
          },
          required: [
            'currentSituation',
            'mainRisk',
            'recommendedAction',
            'whatToAvoid',
            'environmentalImpact',
            'cautionNote',
          ],
        },
      },
    });

    const raw = (response.text ?? '').trim();
    const parsed = JSON.parse(raw);
    res.json({
      source: 'gemini',
      dataBasis: hasLiveData ? 'measured' : 'general_guidance',
      structured: parsed,
    });
  } catch (err) {
    const classified = classifyGeminiError(err);
    res.status(classified.status).json({
      error: classified.code,
      message: classified.message,
    });
  }
});

app.post('/api/ai/routine', async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_NOT_CONFIGURED',
      message: 'Gemini API key is not configured on the server.',
    });
    return;
  }

  const { profile, airContext } = req.body ?? {};

  const systemInstruction = `You are an environmental-health daily routine planner for the Urban Air Quality Assistant.
Generate a realistic, tailored 6-slot daily routine spanning Morning, Midday, Afternoon, Evening, and Night.
Rules:
1. Ground timing advice strictly in the provided airContext (current AQI, best/worst forecast hours, weather). Never invent AQI values not in airContext.
2. If airContext has no live data, base recommendations on general urban smog/winter pollution patterns (e.g., checking AQI before early morning workouts when winter inversions trap pollutants) and note that live data was not available.
3. Tailor every slot to the user's profile (occupation, preferred exercise time, travel method, children/elderly at home, air purifier ownership, indoor/outdoor work).
4. Never guarantee complete safety; use cautious, practical language.
5. Return exactly 6 items ordered chronologically.`;

  const prompt = `USER LIFESTYLE PROFILE:
${JSON.stringify(profile ?? {}, null, 2)}

AIR QUALITY & FORECAST CONTEXT:
${JSON.stringify(airContext ?? { hasLiveData: false }, null, 2)}

Create the personalized 6-item daily routine JSON array.`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: 'A 1-2 sentence overview of today’s routine strategy.',
            },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  period: { type: Type.STRING, description: 'Morning, Midday, Afternoon, Evening, or Night' },
                  time: { type: Type.STRING, description: 'Time window e.g. 07:00 AM' },
                  activity: { type: Type.STRING, description: 'Short activity title' },
                  recommendation: { type: Type.STRING, description: 'Specific practical action' },
                  reason: { type: Type.STRING, description: 'Why this timing or step matters based on air quality/profile' },
                  expectedBenefit: { type: Type.STRING, description: 'Qualitative health or emissions benefit' },
                },
                required: ['id', 'period', 'time', 'activity', 'recommendation', 'reason', 'expectedBenefit'],
              },
            },
          },
          required: ['summary', 'items'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json({
      source: 'gemini',
      summary: parsed.summary,
      items: Array.isArray(parsed.items) ? parsed.items : [],
    });
  } catch (err) {
    const classified = classifyGeminiError(err);
    res.status(classified.status).json({
      error: classified.code,
      message: classified.message,
    });
  }
});

app.post('/api/ai/awareness', async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_NOT_CONFIGURED',
      message: 'Gemini API key is not configured on the server.',
    });
    return;
  }

  const { topic, audience, tone, locationContext } = req.body ?? {};
  if (typeof topic !== 'string' || !topic.trim()) {
    res.status(400).json({ error: 'INVALID_INPUT', message: 'Topic is required.' });
    return;
  }

  const systemInstruction = `You draft clear, respectful, factual community awareness messages about urban air pollution and practical low-emission actions.
Rules:
1. Never invent statistics, fabricated percentages, or fake community reports.
2. Only cite an AQI value if explicitly provided in locationContext (and not demo data).
3. Keep the message ready to copy and share in a neighborhood chat, school parent group, or workplace bulletin (90-160 words).
4. Include 2-3 concrete, practical actions readers can take immediately.`;

  const prompt = `TOPIC: ${String(topic).slice(0, 200)}
AUDIENCE: ${String(audience ?? 'Local Community').slice(0, 100)}
TONE: ${String(tone ?? 'Practical & Calm').slice(0, 100)}
LOCATION CONTEXT: ${JSON.stringify(locationContext ?? null)}

Return a JSON object with title, message, and callToAction.`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            message: { type: Type.STRING },
            callToAction: { type: Type.STRING },
          },
          required: ['title', 'message', 'callToAction'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json({
      source: 'gemini',
      ...parsed,
    });
  } catch (err) {
    const classified = classifyGeminiError(err);
    res.status(classified.status).json({
      error: classified.code,
      message: classified.message,
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Urban Air Quality Assistant listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
