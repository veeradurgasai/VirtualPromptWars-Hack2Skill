import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Info,
  Loader2,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react';
import type { AirQualityData, LocationInfo } from '../types';
import { COMMUNITY_ACTIVITIES } from '../data/guidesData';
import { generateAwarenessMessage } from '../services/aiService';
import { getUsAqiCategory } from '../utils/aqi';

interface CommunityViewProps {
  location: LocationInfo | null;
  air: AirQualityData | null;
}

const TOPICS = [
  'Anti-idling reminder for school pickup zones',
  'Winter smog preparedness for families and seniors',
  'Promoting shared commutes and public transit week',
  'Stopping open leaf and waste burning in our neighborhood',
  'Pollution-conscious commuting and errand combining',
];

const AUDIENCES = [
  'Neighborhood Chat Group',
  'School Parents & Teachers',
  'Workplace / Office Team',
  'College Students & Youth',
];

const TONES = ['Practical & Calm', 'Action-Oriented', 'Friendly & Educational'];

export const CommunityView: React.FC<CommunityViewProps> = ({ location, air }) => {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [customTopic, setCustomTopic] = useState('');
  const [audience, setAudience] = useState(AUDIENCES[0]);
  const [tone, setTone] = useState(TONES[0]);
  const [includeLocationAqi, setIncludeLocationAqi] = useState(true);

  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState<{
    source: 'gemini' | 'deterministic';
    title: string;
    message: string;
    callToAction: string;
    fallbackReason?: string;
  } | null>(null);

  const [copied, setCopied] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const hasLiveLocationAqi = Boolean(location && air && !air.isDemo && air.usAqi !== null);
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (generating) return;

    setGenerating(true);
    setShareFeedback(null);

    const activeTopic = customTopic.trim() || topic;
    const locCtx =
      includeLocationAqi && hasLiveLocationAqi && location && air && air.usAqi !== null
        ? {
            location: location.name,
            usAqi: air.usAqi,
            category: getUsAqiCategory(air.usAqi).label,
          }
        : null;

    const result = await generateAwarenessMessage({
      topic: activeTopic,
      audience,
      tone,
      locationContext: locCtx,
    });

    setGenerated(result);
    setGenerating(false);
  };

  const fullShareText = generated
    ? `${generated.title}\n\n${generated.message}\n\n${generated.callToAction}`
    : '';

  const handleCopy = async () => {
    if (!fullShareText) return;
    try {
      await navigator.clipboard.writeText(fullShareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setShareFeedback('Could not access clipboard in this browser context. Select the text manually to copy.');
    }
  };

  const handleNativeShare = async () => {
    if (!fullShareText || !canNativeShare || !generated) return;
    try {
      await navigator.share({
        title: generated.title,
        text: fullShareText,
      });
      setShareFeedback('Shared successfully.');
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setShareFeedback('Native share was unavailable; use Copy Message instead.');
      }
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DDF3FF] dark:bg-[#1A2E42] text-[#3478F6]">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#3478F6]">
              Locally Generated Awareness Content
            </p>
            <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-[#142B3D] dark:text-[#EDF4FA]">
              Community Clean-Air Awareness
            </h1>
            <p className="mt-1 text-sm text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
              Practical neighborhood actions and an AI-powered awareness message drafter for
              families, schools, and local commuters.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-[#142B3D]/10 dark:border-white/10 bg-[#F4F7FA] dark:bg-[#0E1B28] px-4 py-3 flex items-start gap-3 text-xs leading-relaxed text-[#142B3D]/75 dark:text-[#EDF4FA]/75">
          <Info className="h-4 w-4 mt-0.5 shrink-0 text-[#3478F6]" aria-hidden="true" />
          <span>
            This section provides locally curated awareness guides and on-demand message drafting
            with Gemini. No public community feed or user-submitted database is simulated here.
          </span>
        </div>
      </section>

      {/* AI Awareness Message Generator */}
      <section className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6">
        <h2 className="text-lg font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
          Generate a Shareable Awareness Message
        </h2>
        <p className="mt-0.5 text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
          Draft a concise, respectful note ready for neighborhood chats, parent groups, or office
          bulletins.
        </p>

        <form onSubmit={handleGenerate} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                Campaign topic
              </span>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="mt-1.5 w-full h-10 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#0B1520] px-3 text-sm text-[#142B3D] dark:text-[#EDF4FA] focus:border-[#3478F6] focus:outline-none"
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                Target audience
              </span>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="mt-1.5 w-full h-10 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#0B1520] px-3 text-sm text-[#142B3D] dark:text-[#EDF4FA] focus:border-[#3478F6] focus:outline-none"
              >
                {AUDIENCES.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                Tone
              </span>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="mt-1.5 w-full h-10 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#0B1520] px-3 text-sm text-[#142B3D] dark:text-[#EDF4FA] focus:border-[#3478F6] focus:outline-none"
              >
                {TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-semibold text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
              Or write a custom topic (optional)
            </span>
            <input
              type="text"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="e.g., Carpool sign-up for Friday morning commute"
              className="mt-1.5 w-full h-10 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA] dark:bg-[#0B1520] px-3 text-sm text-[#142B3D] dark:text-[#EDF4FA] focus:border-[#3478F6] focus:outline-none"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-[#142B3D]/80 dark:text-[#EDF4FA]/80 cursor-pointer">
              <input
                type="checkbox"
                checked={includeLocationAqi && hasLiveLocationAqi}
                disabled={!hasLiveLocationAqi}
                onChange={(e) => setIncludeLocationAqi(e.target.checked)}
                className="h-4 w-4 rounded border-[#142B3D]/25 text-[#3478F6]"
              />
              <span>
                {hasLiveLocationAqi
                  ? `Include live ${location?.name} US AQI (${air?.usAqi}) context`
                  : 'Select a city with live data to include current AQI context'}
              </span>
            </label>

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
              <span>{generating ? 'Drafting Message...' : 'Generate Awareness Message'}</span>
            </button>
          </div>
        </form>

        {generated && (
          <div className="mt-6 pt-5 border-t border-[#142B3D]/10 dark:border-white/10 space-y-4">
            {generated.fallbackReason && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  Gemini was unavailable ({generated.fallbackReason}). Showing a locally drafted
                  template instead.
                </span>
              </div>
            )}

            <div className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-[#F4F7FA] dark:bg-[#0E1B28] p-5">
              <div className="flex items-center justify-between gap-2 text-xs text-[#142B3D]/55 dark:text-[#EDF4FA]/55 mb-2">
                <span>
                  {generated.source === 'gemini'
                    ? 'Drafted with Gemini AI'
                    : 'Local Fallback Template'}
                </span>
                <span>Locally generated content</span>
              </div>
              <h3 className="text-base font-bold text-[#142B3D] dark:text-[#EDF4FA]">
                {generated.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed whitespace-pre-line text-[#142B3D]/85 dark:text-[#EDF4FA]/85">
                {generated.message}
              </p>
              {generated.callToAction && (
                <p className="mt-3 pt-3 border-t border-[#142B3D]/8 dark:border-white/10 text-sm font-medium text-[#15803D] dark:text-emerald-400">
                  {generated.callToAction}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-white dark:bg-[#16283B] px-4 text-xs font-semibold text-[#142B3D] dark:text-[#EDF4FA] hover:bg-[#DDF3FF]/50 dark:hover:bg-[#1E354D] transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-[#16A34A]" />
                    <span>Copied to Clipboard</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-[#3478F6]" />
                    <span>Copy Message</span>
                  </>
                )}
              </button>

              {canNativeShare && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#142B3D] dark:bg-[#3478F6] px-4 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <Share2 className="h-4 w-4" />
                  <span>Share via Device</span>
                </button>
              )}

              {shareFeedback && (
                <span className="text-xs text-[#142B3D]/65 dark:text-[#EDF4FA]/65">
                  {shareFeedback}
                </span>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Practical Community Activities */}
      <section aria-label="Local awareness initiatives">
        <h2 className="text-lg font-semibold text-[#142B3D] dark:text-[#EDF4FA] mb-4">
          Practical Local Awareness Activities
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {COMMUNITY_ACTIVITIES.map((act) => (
            <article
              key={act.id}
              className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-[#142B3D]/55 dark:text-[#EDF4FA]/55">
                  <span className="font-semibold text-[#3478F6]">{act.category}</span>
                  <span aria-hidden="true">&middot;</span>
                  <span>{act.targetGroup}</span>
                </div>
                <h3 className="mt-1.5 text-base font-bold text-[#142B3D] dark:text-[#EDF4FA]">
                  {act.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#142B3D]/80 dark:text-[#EDF4FA]/80">
                  {act.description}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#142B3D]/8 dark:border-white/10 text-xs text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
                <strong className="font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
                  How to start:{' '}
                </strong>
                {act.howToStart}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
