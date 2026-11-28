import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  MapPin,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  AirQualityData,
  AssistantMessage,
  LocationInfo,
  UserRoutineProfile,
  WeatherData,
} from '../types';
import { askAiAssistant, buildAiContext } from '../services/aiService';
import { getUsAqiCategory } from '../utils/aqi';

interface AiAssistantViewProps {
  location: LocationInfo | null;
  air: AirQualityData | null;
  weather: WeatherData | null;
  profile: UserRoutineProfile;
  messages: AssistantMessage[];
  onUpdateMessages: (next: AssistantMessage[]) => void;
}

const SUGGESTED_QUESTIONS = [
  'Is it safe to go outside right now?',
  'Should I go for a morning walk today?',
  'What precautions should my family take?',
  'How can I improve indoor air quality?',
  'What should I do if AQI reaches 250?',
  'Is cycling to college a good idea today?',
  'How can I reduce my contribution to pollution?',
  'What should I do during severe winter smog?',
  "Explain today's air quality in simple language.",
  'What can I do to protect children and elderly family members?',
];

export const AiAssistantView: React.FC<AiAssistantViewProps> = ({
  location,
  air,
  weather,
  profile,
  messages,
  onUpdateMessages,
}) => {
  const [input, setInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const ctx = buildAiContext(location, air, weather, profile);
  const currentCat = getUsAqiCategory(air?.usAqi ?? null);

  const sendQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || submitting) return;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      timestamp: new Date().toISOString(),
      text: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    onUpdateMessages(nextMessages);
    setInput('');
    setSubmitting(true);

    const compactHistory = nextMessages.slice(-6).map((m) => ({
      role: m.role,
      text:
        m.role === 'user'
          ? m.text ?? ''
          : m.structured
          ? `${m.structured.currentSituation} ${m.structured.recommendedAction}`
          : m.text ?? '',
    }));

    const result = await askAiAssistant(trimmed, ctx, compactHistory);

    const assistantMsg: AssistantMessage = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      timestamp: new Date().toISOString(),
      source: result.source,
      dataBasis: result.dataBasis,
      fallbackReason: result.fallbackReason,
      structured: result.structured,
    };

    onUpdateMessages([...nextMessages, assistantMsg]);
    setSubmitting(false);

    requestAnimationFrame(() => {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  return (
    <div className="space-y-6">
      {/* Header & Active Context Summary */}
      <section className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#142B3D] dark:text-[#EDF4FA]">
              AI Air Quality Assistant
            </h1>
            <p className="mt-1 text-sm text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
              Context-aware environmental health guidance grounded in your selected location&rsquo;s
              live AQI, weather, and household profile.
            </p>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => onUpdateMessages([])}
              className="inline-flex items-center gap-1.5 self-start md:self-auto rounded-xl border border-[#142B3D]/12 dark:border-white/12 px-3 py-2 text-xs font-medium text-[#142B3D]/75 dark:text-[#EDF4FA]/75 hover:bg-[#F4F7FA] dark:hover:bg-[#1A2E42] transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear conversation
            </button>
          )}
        </div>

        {/* Context Strip */}
        <div className="mt-5 pt-4 border-t border-[#142B3D]/8 dark:border-white/10 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#142B3D]/70 dark:text-[#EDF4FA]/75">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#3478F6]" aria-hidden="true" />
            <strong className="font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
              {ctx.location ?? 'No location selected'}
            </strong>
          </span>
          <span aria-hidden="true">&middot;</span>
          {ctx.hasLiveData && air?.usAqi !== null && air?.usAqi !== undefined ? (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: currentCat.color }}
              />
              <span className="font-mono font-semibold tabular-nums text-[#142B3D] dark:text-[#EDF4FA]">
                US AQI {air.usAqi}
              </span>
              <span>({currentCat.label})</span>
            </span>
          ) : (
            <span className="text-amber-700 dark:text-amber-300 font-medium">
              {ctx.isDemoMode
                ? 'Demo Mode active — answers use general guidance'
                : 'No live readings — answers use general guidance'}
            </span>
          )}
          <span aria-hidden="true">&middot;</span>
          <span>
            Household:{' '}
            {profile.hasVulnerableMembers ? 'Includes children/seniors' : 'General adults'},{' '}
            {profile.hasAirPurifier ? 'HEPA purifier available' : 'No purifier listed'}
          </span>
        </div>
      </section>

      {/* Quick Prompts */}
      <section aria-label="Suggested questions">
        <p className="text-xs font-semibold text-[#142B3D]/60 dark:text-[#EDF4FA]/60 mb-2.5">
          Common questions you can ask right now
        </p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={submitting}
              onClick={() => sendQuestion(q)}
              className="rounded-xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] px-3 py-2 text-xs font-medium text-[#142B3D] dark:text-[#EDF4FA] hover:border-[#3478F6] hover:bg-[#DDF3FF]/50 dark:hover:bg-[#1A2E42] transition-colors disabled:opacity-50 cursor-pointer text-left"
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      {/* Conversation Thread */}
      <section
        aria-label="Assistant responses"
        className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] flex flex-col"
      >
        <div className="p-6 space-y-6 min-h-[300px] max-h-[620px] overflow-y-auto">
          {messages.length === 0 ? (
            <div className="py-10 text-center max-w-lg mx-auto">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DDF3FF] dark:bg-[#1A2E42] text-[#3478F6]">
                <Sparkles className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
                Ask anything about today&rsquo;s air quality or winter smog
              </h2>
              <p className="mt-1.5 text-sm text-[#142B3D]/65 dark:text-[#EDF4FA]/65">
                Every response breaks down the current situation, main risk, recommended actions,
                what to avoid, and environmental impact—never inventing readings or guaranteeing
                medical safety.
              </p>
            </div>
          ) : (
            messages.map((msg) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-xl rounded-2xl bg-[#3478F6] px-4 py-3 text-sm text-white">
                    <p>{msg.text}</p>
                  </div>
                </div>
              ) : (
                <article
                  key={msg.id}
                  className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-[#F4F7FA]/80 dark:bg-[#0E1B28] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#142B3D]/8 dark:border-white/10 text-xs">
                    <div className="flex flex-wrap items-center gap-2 text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                      <span className="font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
                        {msg.source === 'gemini'
                          ? 'Gemini AI Assistant'
                          : 'Rule-Based Fallback Guidance'}
                      </span>
                      <span aria-hidden="true">&middot;</span>
                      <span>
                        {msg.dataBasis === 'measured'
                          ? 'Based on live Open-Meteo data'
                          : 'General guidance (no live reading)'}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-[#142B3D]/50 dark:text-[#EDF4FA]/50">
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  {msg.fallbackReason && (
                    <div className="flex items-start justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-50/80 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span>
                          Gemini could not be reached ({msg.fallbackReason}). Showing deterministic
                          rule-based guidance instead.
                        </span>
                      </div>
                    </div>
                  )}

                  {msg.structured && (
                    <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 text-sm">
                      <div className="md:col-span-2">
                        <dt className="text-xs font-semibold text-[#3478F6]">
                          1. Current situation
                        </dt>
                        <dd className="mt-1 leading-relaxed text-[#142B3D] dark:text-[#EDF4FA]">
                          {msg.structured.currentSituation}
                        </dd>
                      </div>

                      <div>
                        <dt className="text-xs font-semibold text-[#142B3D]/65 dark:text-[#EDF4FA]/65">
                          2. Main risk or concern
                        </dt>
                        <dd className="mt-1 leading-relaxed text-[#142B3D]/90 dark:text-[#EDF4FA]/85">
                          {msg.structured.mainRisk}
                        </dd>
                      </div>

                      <div>
                        <dt className="text-xs font-semibold text-[#15803D] dark:text-emerald-400">
                          3. Recommended action
                        </dt>
                        <dd className="mt-1 leading-relaxed text-[#142B3D]/90 dark:text-[#EDF4FA]/85">
                          {msg.structured.recommendedAction}
                        </dd>
                      </div>

                      <div>
                        <dt className="text-xs font-semibold text-[#C2410C] dark:text-orange-400">
                          4. What to avoid
                        </dt>
                        <dd className="mt-1 leading-relaxed text-[#142B3D]/90 dark:text-[#EDF4FA]/85">
                          {msg.structured.whatToAvoid}
                        </dd>
                      </div>

                      <div>
                        <dt className="text-xs font-semibold text-[#3478F6]">
                          5. Expected environmental impact
                        </dt>
                        <dd className="mt-1 leading-relaxed text-[#142B3D]/90 dark:text-[#EDF4FA]/85">
                          {msg.structured.environmentalImpact}
                        </dd>
                      </div>
                    </dl>
                  )}

                  {msg.structured?.cautionNote && (
                    <div className="pt-3 border-t border-[#142B3D]/8 dark:border-white/10 flex items-start gap-2 text-xs text-[#142B3D]/65 dark:text-[#EDF4FA]/65">
                      <ShieldCheck className="h-4 w-4 mt-0.5 shrink-0 text-[#3478F6]" aria-hidden="true" />
                      <span>{msg.structured.cautionNote}</span>
                    </div>
                  )}
                </article>
              )
            )
          )}

          {submitting && (
            <div className="flex items-center gap-2.5 text-sm text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
              <Loader2 className="h-4 w-4 animate-spin text-[#3478F6]" />
              <span>Analyzing current conditions and preparing structured guidance...</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-[#142B3D]/10 dark:border-white/10 p-4 flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about outdoor safety, family precautions, indoor filtration, or winter smog..."
            aria-label="Ask the Air Quality Assistant a question"
            disabled={submitting}
            className="flex-1 h-11 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#0B1520] px-4 text-sm text-[#142B3D] dark:text-[#EDF4FA] placeholder:text-[#142B3D]/45 dark:placeholder:text-[#EDF4FA]/45 focus:border-[#3478F6] focus:bg-white dark:focus:bg-[#112030] focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting || !input.trim()}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#3478F6] px-5 text-sm font-semibold text-white hover:bg-[#2563EB] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {submitting ? (
              <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Ask</span>
          </button>
        </form>
      </section>
    </div>
  );
};
