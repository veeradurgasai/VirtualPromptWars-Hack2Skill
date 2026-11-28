import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { EDUCATION_TOPICS, QUIZ_QUESTIONS } from '../data/guidesData';

const InversionDiagram: React.FC = () => (
  <div className="my-4 rounded-xl border border-[#142B3D]/10 dark:border-white/10 bg-[#F4F7FA] dark:bg-[#0B1520] p-4">
    <p className="text-xs font-semibold text-[#142B3D] dark:text-[#EDF4FA] mb-3">
      Visual Guide: Normal Atmospheric Mixing vs. Winter Temperature Inversion
    </p>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <svg viewBox="0 0 320 150" className="w-full h-auto rounded-lg bg-white dark:bg-[#112030]" role="img" aria-label="Normal atmosphere where warm air near the ground rises and disperses pollution">
        <rect x="0" y="0" width="320" height="44" fill="#DDF3FF" fillOpacity="0.6" />
        <rect x="0" y="44" width="320" height="52" fill="#BDEBFF" fillOpacity="0.35" />
        <rect x="0" y="96" width="320" height="54" fill="#F4F7FA" fillOpacity="0.4" />
        <text x="12" y="18" fontSize="11" fontWeight="700" fill="#142B3D">Normal Conditions (Dispersion)</text>
        <text x="12" y="34" fontSize="10" fill="#3478F6">Cold air aloft</text>
        <text x="12" y="72" fontSize="10" fill="#536A7E">Cooler air</text>
        <text x="12" y="114" fontSize="10" fill="#15803D">Warm ground air rises freely</text>
        {/* Rising arrows */}
        <path d="M 225 128 L 225 32 M 218 40 L 225 30 L 232 40" stroke="#16A34A" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M 265 128 L 265 38 M 258 46 L 265 36 L 272 46" stroke="#16A34A" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        {/* Ground strip */}
        <rect x="0" y="134" width="320" height="16" fill="#142B3D" fillOpacity="0.18" />
        <text x="160" y="145" textAnchor="middle" fontSize="9" fill="#142B3D">City streets — emissions rise and dilute</text>
      </svg>

      <svg viewBox="0 0 320 150" className="w-full h-auto rounded-lg bg-white dark:bg-[#112030]" role="img" aria-label="Winter temperature inversion where a warm lid traps cool smog near city streets">
        <rect x="0" y="0" width="320" height="36" fill="#DDF3FF" fillOpacity="0.5" />
        <rect x="0" y="36" width="320" height="40" fill="#FED7AA" fillOpacity="0.65" />
        <rect x="0" y="76" width="320" height="58" fill="#94A3B8" fillOpacity="0.35" />
        <text x="12" y="18" fontSize="11" fontWeight="700" fill="#142B3D">Winter Inversion (Trapped Smog)</text>
        <text x="12" y="54" fontSize="10" fontWeight="600" fill="#C2410C">Warm inversion lid blocks rising air</text>
        <line x1="0" y1="76" x2="320" y2="76" stroke="#EA580C" strokeWidth="2" strokeDasharray="5 4" />
        <text x="12" y="98" fontSize="10" fill="#142B3D">Cold dense air + PM2.5 trapped</text>
        {/* Trapped curved arrows */}
        <path d="M 225 126 L 225 88 Q 225 80 242 84" stroke="#DC2626" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M 272 126 L 272 88 Q 272 80 256 84" stroke="#DC2626" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        {/* Ground strip */}
        <rect x="0" y="134" width="320" height="16" fill="#142B3D" fillOpacity="0.22" />
        <text x="160" y="145" textAnchor="middle" fontSize="9" fill="#142B3D">City streets — haze builds near ground</text>
      </svg>
    </div>
  </div>
);

export const EducationView: React.FC = () => {
  const [openTopicId, setOpenTopicId] = useState<string | null>(EDUCATION_TOPICS[0].id);

  // Interactive Quiz State
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Array<{ questionId: string; selected: number; correct: boolean }>>([]);
  const [quizFinished, setQuizFinished] = useState(false);

  const currentQuestion = QUIZ_QUESTIONS[quizIndex];
  const hasAnsweredCurrent = selectedOption !== null;

  const handleSelectOption = (idx: number) => {
    if (hasAnsweredCurrent) return;
    setSelectedOption(idx);
    const isCorrect = idx === currentQuestion.correctIndex;
    setAnswers((prev) => [
      ...prev,
      { questionId: currentQuestion.id, selected: idx, correct: isCorrect },
    ]);
  };

  const handleNextQuestion = () => {
    if (quizIndex + 1 < QUIZ_QUESTIONS.length) {
      setQuizIndex((prev) => prev + 1);
      setSelectedOption(null);
    } else {
      setQuizFinished(true);
    }
  };

  const handleRestartQuiz = () => {
    setQuizIndex(0);
    setSelectedOption(null);
    setAnswers([]);
    setQuizFinished(false);
  };

  const correctCount = answers.filter((a) => a.correct).length;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DDF3FF] dark:bg-[#1A2E42] text-[#3478F6]">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#142B3D] dark:text-[#EDF4FA]">
              Air Pollution Education Center
            </h1>
            <p className="mt-1 text-sm text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
              Clear, accurate explanations of AQI, fine particulates, winter temperature inversions,
              and how weather and daily choices shape urban air—built for families and students.
            </p>
          </div>
        </div>
      </section>

      {/* Expandable Educational Cards */}
      <section aria-label="Educational topics" className="space-y-3">
        {EDUCATION_TOPICS.map((topic, index) => {
          const isOpen = openTopicId === topic.id;
          return (
            <article
              key={topic.id}
              className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenTopicId(isOpen ? null : topic.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left hover:bg-[#F4F7FA]/70 dark:hover:bg-[#16283B]/60 transition-colors cursor-pointer"
              >
                <div className="flex items-baseline gap-3 min-w-0">
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#3478F6] shrink-0">
                    {String(index + 1).padStart(2, '0')}.
                  </span>
                  <h2 className="text-base font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
                    {topic.title}
                  </h2>
                </div>
                {isOpen ? (
                  <ChevronUp className="h-5 w-5 shrink-0 text-[#3478F6]" aria-hidden="true" />
                ) : (
                  <ChevronDown
                    className="h-5 w-5 shrink-0 text-[#142B3D]/45 dark:text-[#EDF4FA]/45"
                    aria-hidden="true"
                  />
                )}
              </button>

              {isOpen && (
                <div className="px-6 pb-6 pt-1 border-t border-[#142B3D]/6 dark:border-white/8">
                  <p className="mt-3 text-sm leading-relaxed text-[#142B3D]/85 dark:text-[#EDF4FA]/85">
                    {topic.summary}
                  </p>

                  {topic.hasInversionDiagram && <InversionDiagram />}

                  <ul className="mt-4 space-y-2 text-sm text-[#142B3D]/80 dark:text-[#EDF4FA]/80">
                    {topic.keyPoints.map((pt, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[#3478F6] shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 rounded-xl bg-[#D9F5E8]/55 dark:bg-[#122925] px-4 py-3 text-xs leading-relaxed text-[#142B3D] dark:text-[#EDF4FA]">
                    <strong className="font-semibold text-[#15803D] dark:text-emerald-400">
                      Family takeaway:{' '}
                    </strong>
                    {topic.familyTakeaway}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </section>

      {/* Interactive Quiz */}
      <section
        aria-label="Air Quality Knowledge Quiz"
        className="rounded-2xl border border-[#142B3D]/10 dark:border-white/10 bg-white dark:bg-[#112030] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#142B3D]/8 dark:border-white/10">
          <div>
            <h2 className="text-lg font-bold text-[#142B3D] dark:text-[#EDF4FA]">
              Clean-Air Knowledge Check
            </h2>
            <p className="text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
              Test your understanding of AQI scales, winter inversions, and indoor air facts.
            </p>
          </div>
          {!quizFinished && (
            <span className="font-mono text-xs font-semibold tabular-nums text-[#3478F6]">
              Question {quizIndex + 1} of {QUIZ_QUESTIONS.length}
            </span>
          )}
        </div>

        {quizFinished ? (
          <div className="py-8 text-center max-w-lg mx-auto">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D9F5E8] dark:bg-[#122925] text-[#16A34A]">
              <Award className="h-7 w-7" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-xl font-bold text-[#142B3D] dark:text-[#EDF4FA]">
              Quiz Complete: {correctCount} / {QUIZ_QUESTIONS.length} Correct
            </h3>
            <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#3478F6]">
              Score: {Math.round((correctCount / QUIZ_QUESTIONS.length) * 100)}%
            </p>
            <p className="mt-2 text-sm text-[#142B3D]/70 dark:text-[#EDF4FA]/70">
              {correctCount >= 7
                ? 'Strong command of urban air pollution science and protective household habits.'
                : correctCount >= 5
                ? 'Solid foundation—revisit any expandable topic above to brush up on the details.'
                : 'Great start—review the cards above and try again to build confidence for smog season.'}
            </p>
            <button
              type="button"
              onClick={handleRestartQuiz}
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-[#3478F6] px-5 text-sm font-semibold text-white hover:bg-[#2563EB] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Restart Quiz</span>
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Quiz progress bar */}
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F4F7FA] dark:bg-[#0B1520]">
              <div
                className="h-full rounded-full bg-[#3478F6] transition-all duration-300"
                style={{ width: `${((quizIndex + (hasAnsweredCurrent ? 1 : 0)) / QUIZ_QUESTIONS.length) * 100}%` }}
              />
            </div>

            <h3 className="text-base font-semibold text-[#142B3D] dark:text-[#EDF4FA]">
              {currentQuestion.question}
            </h3>

            <div className="space-y-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === currentQuestion.correctIndex;
                let styleClass =
                  'border-[#142B3D]/12 dark:border-white/12 bg-[#F4F7FA]/70 dark:bg-[#0E1B28] hover:border-[#3478F6]';
                if (hasAnsweredCurrent) {
                  if (isCorrect) {
                    styleClass =
                      'border-[#16A34A] bg-[#D9F5E8]/70 dark:bg-[#122925] text-[#142B3D] dark:text-white';
                  } else if (isSelected && !isCorrect) {
                    styleClass =
                      'border-red-500 bg-red-50 dark:bg-red-950/35 text-red-900 dark:text-red-200';
                  } else {
                    styleClass =
                      'border-[#142B3D]/8 dark:border-white/8 opacity-60 bg-[#F4F7FA]/40 dark:bg-[#0E1B28]';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={hasAnsweredCurrent}
                    onClick={() => handleSelectOption(idx)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors cursor-pointer disabled:cursor-default ${styleClass}`}
                  >
                    <span>{opt}</span>
                    {hasAnsweredCurrent && isCorrect && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#16A34A]" aria-hidden="true" />
                    )}
                    {hasAnsweredCurrent && isSelected && !isCorrect && (
                      <XCircle className="h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            {hasAnsweredCurrent && (
              <div className="rounded-xl border border-[#142B3D]/10 dark:border-white/10 bg-[#DDF3FF]/45 dark:bg-[#142638] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-sm leading-relaxed text-[#142B3D] dark:text-[#EDF4FA]">
                  <p className="font-semibold">
                    {selectedOption === currentQuestion.correctIndex ? 'Correct' : 'Not quite right'}
                  </p>
                  <p className="mt-1 text-xs text-[#142B3D]/80 dark:text-[#EDF4FA]/80">
                    {currentQuestion.explanation}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-[#3478F6] px-5 text-xs font-semibold text-white hover:bg-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {quizIndex + 1 < QUIZ_QUESTIONS.length ? 'Next Question' : 'View Final Score'}
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
