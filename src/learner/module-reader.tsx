"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  CloseIcon,
} from "@/src/learner/icons";
import type { DeskModule } from "@/src/learner/desk-types";
import {
  loadModuleQuiz,
  startModuleQuiz,
  submitModuleQuiz,
  type QuizQuestion,
} from "@/src/learner/quiz-actions";
import {
  MODULE_QUIZ_DRAW,
  MODULE_QUIZ_PASS_PERCENT,
  MODULE_QUIZ_SECONDS_PER_QUESTION,
} from "@/src/learner/quiz-constants";
import { looksLikeHtml, SafeHtml } from "@/src/learner/safe-html";
import { MODULE_SECTION_DEFS } from "@/src/learning/module-sections";

type ModuleSection = {
  id: string;
  title: string;
  body?: ReactNode;
  quiz?: boolean;
};

export function ModuleReader({
  courseSlug,
  module,
  totalModules,
  prevModule,
  nextModule,
  enrolled,
  onClose,
  onSelectModule,
  onQuizPassed,
}: {
  courseSlug: string;
  module: DeskModule;
  totalModules: number;
  prevModule: DeskModule | null;
  nextModule: DeskModule | null;
  enrolled: boolean;
  onClose: () => void;
  onSelectModule: (id: string) => void;
  onQuizPassed: (moduleId: string, percentage: number) => void;
}) {
  const sections = useMemo(() => buildSections(module), [module]);
  const quizIndex = useMemo(() => sections.findIndex((section) => section.quiz), [sections]);
  const [active, setActive] = useState(0);
  const [openedMax, setOpenedMax] = useState(0);
  const [quizPassed, setQuizPassed] = useState(module.quizPassed);
  const [quizPercent, setQuizPercent] = useState(module.quizPercent);
  const canGoNextModule = quizPassed;

  useEffect(() => {
    setActive(0);
    setOpenedMax(module.quizPassed || module.completed ? Math.max(sections.length - 1, 0) : 0);
    setQuizPassed(module.quizPassed);
    setQuizPercent(module.quizPercent);
  }, [module.id, module.completed, module.quizPassed, sections.length]);

  useEffect(() => {
    setQuizPassed(module.quizPassed);
    setQuizPercent(module.quizPercent);
    if (module.quizPassed) {
      setOpenedMax(Math.max(sections.length - 1, 0));
    }
  }, [module.quizPassed, module.quizPercent, sections.length]);

  function sectionUnlocked(index: number) {
    if (quizPassed || module.completed) return true;
    if (quizIndex >= 0 && index > quizIndex && !quizPassed) return false;
    return index <= openedMax + 1;
  }

  const openedCount = Math.min(openedMax + 1, sections.length);
  const progressPercent =
    sections.length > 0 ? Math.round((openedCount / sections.length) * 100) : 0;
  const current = sections[active] ?? sections[0];
  const atLast = active >= sections.length - 1;
  const nextSection = !atLast ? sections[active + 1] : null;
  const canOpenNextSection = nextSection ? sectionUnlocked(active + 1) : false;

  function openSection(index: number) {
    if (!sectionUnlocked(index)) return;
    setActive(index);
    setOpenedMax((max) => Math.max(max, index));
  }

  function goNextSection() {
    if (atLast || !canOpenNextSection) return;
    openSection(active + 1);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-[#10253f]/55 p-3 backdrop-blur-[2px] sm:p-5"
      role="presentation"
      onClick={onClose}
    >
      <article
        role="dialog"
        aria-modal="true"
        aria-labelledby="module-reader-title"
        className="flex h-full max-h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl bg-white text-[#16324f] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 border-b border-[#e4eeea] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold tracking-[0.08em] text-[#5c6f80]">
              <span>
                MODULE {String(module.moduleNumber).padStart(2, "0")} OF {String(totalModules).padStart(2, "0")}
              </span>
              {quizPassed ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f9f0] px-2.5 py-0.5 text-[11px] font-bold tracking-normal text-[#0d7a4f]">
                  <CheckIcon size={11} />
                  Quiz passed{quizPercent != null ? ` · ${quizPercent}%` : ""}
                </span>
              ) : (
                <span className="rounded-full bg-[#fff3e0] px-2.5 py-0.5 text-[11px] font-bold tracking-normal text-[#b45309]">
                  Quiz required
                </span>
              )}
              <span className="font-semibold tracking-normal text-[#8aa0b0]">{module.estimatedMinutes} minutes</span>
            </div>
            <h2 id="module-reader-title" className="mt-2 text-xl font-extrabold leading-snug sm:text-2xl">
              {module.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close module"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#5c6f80] hover:bg-[#f4fbfa] hover:text-[#16324f]"
          >
            <CloseIcon size={17} />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="hidden border-r border-[#eef3f4] bg-[#fbfefe] lg:flex lg:flex-col">
            <p className="px-4 pt-4 text-[11px] font-bold tracking-[0.16em] text-[#8aa0b0]">SECTIONS</p>
            <nav className="curriculum-scroll mt-2 flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
              {sections.map((section, index) => {
                const unlocked = sectionUnlocked(index);
                const done = section.quiz ? quizPassed : index < openedMax;
                const selected = index === active;
                return (
                  <button
                    key={section.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => openSection(index)}
                    className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                      selected
                        ? "bg-[#e7f8f6] text-[#0e9b8d]"
                        : unlocked
                          ? "text-[#3e5870] hover:bg-white"
                          : "cursor-not-allowed text-[#b0bec8]"
                    }`}
                  >
                    <span className="w-5 shrink-0 tabular-nums opacity-70">{String(index + 1).padStart(2, "0")}</span>
                    <span className="min-w-0 flex-1 truncate">{section.title}</span>
                    {done ? (
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-[#12c4a8] text-white">
                        <CheckIcon size={11} />
                      </span>
                    ) : !unlocked ? (
                      <LockGlyph />
                    ) : null}
                  </button>
                );
              })}
            </nav>
          </aside>

          <div className="flex min-h-0 flex-col">
            <div className="border-b border-[#eef3f4] px-5 py-3 sm:px-6">
              <div className="flex items-center justify-between gap-3 text-[11px] font-bold">
                <span className="tracking-[0.12em] text-[#8aa0b0]">LESSON PROGRESS</span>
                <span className="tabular-nums text-[#0e9b8d]">{progressPercent}%</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#e7eef2]">
                <div
                  className="h-1.5 rounded-full bg-[#14c4b0] transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] font-semibold text-[#7b8fa0]">
                {openedCount} of {sections.length} sections opened
              </p>
            </div>

            <div className="curriculum-scroll min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-8">
              {current ? (
                <>
                  <p className="text-[11px] font-bold tracking-[0.14em] text-[#0e9b8d]">
                    SECTION {String(active + 1).padStart(2, "0")} OF {String(sections.length).padStart(2, "0")}
                  </p>
                  <h3 className="mt-2 text-2xl font-extrabold text-[#16324f]">{current.title}</h3>
                  <div className="mt-4 text-sm leading-7 text-[#3e5870]">
                    {current.quiz ? (
                      enrolled ? (
                        <ModuleQuizPanel
                          courseSlug={courseSlug}
                          moduleId={module.id}
                          alreadyPassed={quizPassed}
                          lastPercentage={quizPercent}
                          hasNextModule={Boolean(nextModule)}
                          onPassed={(percentage) => {
                            setQuizPassed(true);
                            setQuizPercent(percentage);
                            setOpenedMax(sections.length - 1);
                            onQuizPassed(module.id, percentage);
                          }}
                          onGoNextModule={() => {
                            if (nextModule) onSelectModule(nextModule.id);
                          }}
                        />
                      ) : (
                        <p>Enroll in this course to take the module quiz.</p>
                      )
                    ) : (
                      current.body
                    )}
                  </div>

                  {nextSection && canOpenNextSection ? (
                    <button
                      type="button"
                      onClick={goNextSection}
                      className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#12c4a8] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0e9b8d]"
                    >
                      Next: {nextSection.title}
                      <ArrowRightIcon size={14} />
                    </button>
                  ) : nextSection && !canOpenNextSection ? (
                    <div className="mt-8 rounded-2xl border border-[#fff3e0] bg-[#fffaf3] p-4">
                      <p className="text-sm font-semibold text-[#b45309]">
                        Pass the 5-Question Knowledge Check to unlock {nextSection.title}.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-8 rounded-2xl border border-[#e4eeea] bg-[#f8fcfc] p-4">
                      {quizPassed ? (
                        <p className="text-sm font-semibold text-[#0d7a4f]">
                          Module complete. You can move to the next module.
                        </p>
                      ) : (
                        <p className="text-sm font-semibold text-[#b45309]">
                          Pass the knowledge check to unlock the next module.
                        </p>
                      )}
                    </div>
                  )}
                </>
              ) : null}
            </div>

            <nav className="flex border-t border-[#e4eeea] bg-[#0c2340] text-white">
              <button
                type="button"
                disabled={!prevModule}
                onClick={() => prevModule && onSelectModule(prevModule.id)}
                className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left transition hover:bg-white/5 disabled:opacity-40"
              >
                <ArrowLeftIcon size={16} />
                <span className="min-w-0">
                  <span className="block text-[10px] font-bold tracking-[0.14em] text-white/55">PREVIOUS</span>
                  <span className="block truncate text-xs font-semibold">
                    {prevModule ? `Module ${String(prevModule.moduleNumber).padStart(2, "0")}: ${prevModule.title}` : "Start of the course"}
                  </span>
                </span>
              </button>
              <button
                type="button"
                disabled={!nextModule || !canGoNextModule}
                onClick={() => nextModule && canGoNextModule && onSelectModule(nextModule.id)}
                className="flex min-w-0 flex-[1.15] items-center justify-end gap-3 bg-[#0e9b8d] px-4 py-3 text-right transition hover:bg-[#12c4a8] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="min-w-0">
                  <span className="block text-[10px] font-bold tracking-[0.14em] text-white/80">
                    {canGoNextModule ? "NEXT" : "LOCKED"}
                  </span>
                  <span className="block truncate text-xs font-semibold">
                    {!nextModule
                      ? "End of the course"
                      : canGoNextModule
                        ? `Module ${String(nextModule.moduleNumber).padStart(2, "0")}: ${nextModule.title}`
                        : "Pass the quiz to continue"}
                  </span>
                </span>
                <ArrowRightIcon size={16} />
              </button>
            </nav>
          </div>
        </div>
      </article>
    </div>
  );
}

function formatTimer(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function ModuleQuizPanel({
  courseSlug,
  moduleId,
  alreadyPassed,
  lastPercentage,
  hasNextModule,
  onPassed,
  onGoNextModule,
}: {
  courseSlug: string;
  moduleId: string;
  alreadyPassed: boolean;
  lastPercentage: number | null;
  hasNextModule: boolean;
  onPassed: (percentage: number) => void;
  onGoNextModule: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [drawCount, setDrawCount] = useState(MODULE_QUIZ_DRAW);
  const [bankCount, setBankCount] = useState(0);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [fallbackAttempt, setFallbackAttempt] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [fullscreen, setFullscreen] = useState(false);
  const [started, setStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<{ passed: boolean; percentage: number } | null>(
    alreadyPassed && lastPercentage != null ? { passed: true, percentage: lastPercentage } : null,
  );
  const passPercent = MODULE_QUIZ_PASS_PERCENT;
  const timeLimit = drawCount * MODULE_QUIZ_SECONDS_PER_QUESTION;

  function exitFullscreenUi() {
    setFullscreen(false);
    setStarted(false);
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
  }

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    setAnswers({});
    setStarted(false);
    setFullscreen(false);
    setElapsed(0);
    setAttemptId(null);
    setFallbackAttempt(false);
    setQuestions([]);
    setResult(null);
    loadModuleQuiz(courseSlug, moduleId)
      .then((payload) => {
        if (!alive) return;
        if ("error" in payload) {
          setError(payload.error);
          return;
        }
        setDrawCount(payload.drawCount);
        setBankCount(payload.bankCount);
        setSecondsLeft(payload.drawCount * MODULE_QUIZ_SECONDS_PER_QUESTION);
        if (payload.alreadyPassed) {
          setResult({ passed: true, percentage: payload.lastPercentage ?? 100 });
        } else if (payload.lastPercentage != null) {
          setResult({ passed: false, percentage: payload.lastPercentage });
        }
      })
      .catch(() => {
        if (alive) setError("Could not load the quiz.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [courseSlug, moduleId]);

  useEffect(() => {
    if (!started || !fullscreen || result) return;
    const timer = window.setInterval(() => {
      setElapsed((value) => value + 1);
      setSecondsLeft((value) => {
        if (value <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [started, fullscreen, result]);

  async function handleSubmit(auto = false) {
    if (submitting) return;
    if (!auto && questions.some((question) => !answers[question.id])) {
      setError("Answer every question before submitting.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const response = await submitModuleQuiz({
        courseSlug,
        moduleId,
        attemptId,
        answers,
        fallback: fallbackAttempt,
      });
      if (!response.ok) {
        setError(response.error);
        return;
      }
      setResult({ passed: response.passed, percentage: response.percentage });
      setStarted(false);
      if (response.passed) {
        onPassed(response.percentage);
      }
    } catch {
      setError("Could not submit the quiz. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (!started || result || secondsLeft > 0 || questions.length === 0 || submitting) return;
    void handleSubmit(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  async function startQuiz() {
    setStarting(true);
    setAnswers({});
    setError("");
    setResult(null);
    setElapsed(0);
    try {
      const response = await startModuleQuiz(courseSlug, moduleId);
      if (!response.ok) {
        setError(response.error);
        return;
      }
      setAttemptId(response.attemptId);
      setFallbackAttempt(response.fallback);
      setQuestions(response.questions);
      setSecondsLeft(Math.max(response.questions.length, 1) * MODULE_QUIZ_SECONDS_PER_QUESTION);
      setStarted(true);
      setFullscreen(true);
      const root = document.documentElement;
      if (root.requestFullscreen && !document.fullscreenElement) {
        void root.requestFullscreen().catch(() => {
          /* overlay still covers the app if browser blocks fullscreen */
        });
      }
    } catch {
      setError("Could not start the quiz. Try again.");
    } finally {
      setStarting(false);
    }
  }

  if (loading) {
    return <p className="text-sm font-semibold text-[#7b8fa0]">Loading module quiz…</p>;
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#f4fbfa] p-4 ring-1 ring-[#e4eeea]">
        <p className="text-sm font-extrabold text-[#16324f]">5-Question Knowledge Check</p>
        <p className="mt-1 text-sm text-[#5c6f80]">
          Opens in full screen with a live timer. {drawCount} random questions (1 point each) from a bank of{" "}
          {bankCount || "up to 15"}. Pass mark {passPercent}% · time limit {formatTimer(timeLimit)}.
        </p>
      </div>

      {result ? (
        <div
          className={`rounded-2xl px-4 py-3 text-sm font-semibold ring-1 ${
            result.passed
              ? "bg-[#e6f9f0] text-[#0d7a4f] ring-[#b7ebd2]"
              : "bg-[#fff5f5] text-[#b42318] ring-[#f5c2c0]"
          }`}
        >
          {result.passed
            ? `You passed with ${result.percentage}%. Next module is unlocked.`
            : `Oops, you have not passed. You scored ${result.percentage}% (need ${passPercent}%). Take the test again.`}
        </div>
      ) : null}

      {error && !fullscreen ? <p className="text-sm font-semibold text-[#b42318]">{error}</p> : null}

      <button
        type="button"
        disabled={starting || loading}
        onClick={() => void startQuiz()}
        className="inline-flex items-center gap-2 rounded-xl bg-[#16324f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0c2340] disabled:opacity-60"
      >
        {starting
          ? "Starting…"
          : result?.passed
            ? "Retake quiz in full screen"
            : result
              ? "Take test again"
              : "Start quiz in full screen"}
      </button>

      {fullscreen ? (
        <div className="fixed inset-0 z-[80] flex flex-col bg-[#0b1c33] text-white">
          <header className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-8">
            <div>
              <p className="text-[11px] font-bold tracking-[0.16em] text-[#7ee8dc]">MODULE QUIZ</p>
              <p className="mt-1 text-sm font-semibold text-white/80">
                Pass mark {passPercent}% · {questions.length} questions
              </p>
            </div>
            <div className="flex items-center gap-3">
              {!result ? (
                <>
                  <div
                    className={`rounded-full px-4 py-2 text-sm font-extrabold tabular-nums ${
                      secondsLeft <= 30 ? "bg-[#b42318] text-white" : "bg-white/10 text-[#7ee8dc]"
                    }`}
                  >
                    {formatTimer(secondsLeft)}
                  </div>
                  <div className="hidden rounded-full bg-white/10 px-3 py-2 text-xs font-semibold text-white/70 sm:block">
                    Elapsed {formatTimer(elapsed)}
                  </div>
                </>
              ) : (
                <div className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white/80">Result</div>
              )}
              <button
                type="button"
                onClick={() => {
                  if (started && !result && !window.confirm("Leave the quiz? Your timer will stop and answers will be lost.")) {
                    return;
                  }
                  exitFullscreenUi();
                }}
                className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
                aria-label="Close full screen quiz"
              >
                <CloseIcon size={16} />
              </button>
            </div>
          </header>

          <div className="curriculum-scroll min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-10">
            <div className="mx-auto w-full max-w-3xl space-y-4">
              {result ? (
                <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
                  <div
                    className={`w-full max-w-lg rounded-3xl px-6 py-8 ring-1 ${
                      result.passed
                        ? "bg-[#0d7a4f]/25 ring-[#3dd68c]/40"
                        : "bg-[#b42318]/25 ring-[#fda4a4]/40"
                    }`}
                  >
                    <p className="text-[11px] font-bold tracking-[0.18em] text-white/70">QUIZ RESULT</p>
                    <p className="mt-3 text-3xl font-extrabold text-white">
                      {result.passed ? "You passed!" : "Oops, you have not passed"}
                    </p>
                    <p className="mt-3 text-5xl font-extrabold tabular-nums text-white">{result.percentage}%</p>
                    <p className="mt-4 text-sm font-semibold text-white/85">
                      {result.passed
                        ? hasNextModule
                          ? "The next module is unlocked. Continue when you are ready."
                          : "Module complete. You finished the last module in this course."
                        : `You need at least ${passPercent}% to unlock the next module. Take the test again.`}
                    </p>
                    <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                      {result.passed ? (
                        <>
                          {hasNextModule ? (
                            <button
                              type="button"
                              onClick={() => {
                                exitFullscreenUi();
                                onGoNextModule();
                              }}
                              className="rounded-xl bg-[#12c4a8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0e9b8d]"
                            >
                              Continue to next module
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={exitFullscreenUi}
                            className="rounded-xl bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20"
                          >
                            Close
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void startQuiz()}
                          className="rounded-xl bg-[#12c4a8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0e9b8d]"
                        >
                          Take test again
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {error ? <p className="text-sm font-semibold text-[#fda4a4]">{error}</p> : null}
                  {questions.map((question, index) => (
                    <fieldset key={question.id} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                      <legend className="px-1 text-xs font-bold tracking-[0.14em] text-[#7ee8dc]">
                        QUESTION {String(index + 1).padStart(2, "0")}
                      </legend>
                      <p className="mt-1 text-base font-semibold text-white">{question.prompt}</p>
                      <div className="mt-4 space-y-2">
                        {question.options.map((option) => {
                          const selected = answers[question.id] === option.id;
                          return (
                            <label
                              key={option.id}
                              className={`flex cursor-pointer items-start gap-3 rounded-xl px-3 py-3 text-sm ring-1 transition ${
                                selected
                                  ? "bg-[#12c4a8]/20 font-semibold text-[#7ee8dc] ring-[#12c4a8]/50"
                                  : "bg-white/5 text-white/85 ring-white/10 hover:bg-white/10"
                              }`}
                            >
                              <input
                                type="radio"
                                className="mt-1"
                                name={`fs-${question.id}`}
                                checked={selected}
                                onChange={() => setAnswers((current) => ({ ...current, [question.id]: option.id }))}
                              />
                              <span>{option.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  ))}
                </>
              )}
            </div>
          </div>

          {!result ? (
            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#071525] px-5 py-4 sm:px-8">
              <p className="text-xs font-semibold text-white/60">
                {Object.keys(answers).length}/{questions.length} answered
              </p>
              <button
                type="button"
                disabled={submitting || questions.length === 0}
                onClick={() => handleSubmit(false)}
                className="rounded-xl bg-[#12c4a8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0e9b8d] disabled:opacity-60"
              >
                {submitting ? "Submitting…" : "Submit quiz"}
              </button>
            </footer>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function ContentBlock({ value, className }: { value: string; className?: string }) {
  if (!value.trim()) return null;
  if (looksLikeHtml(value)) {
    return <SafeHtml html={value} className={`studio-prose leading-7 text-[#253b4f] ${className ?? ""}`} />;
  }
  return <div className={`whitespace-pre-wrap leading-7 text-[#253b4f] ${className ?? ""}`}>{value}</div>;
}

function emptySection(title: string) {
  return <p className="text-[#5c6f80]">Content for “{title}” has not been added yet.</p>;
}

function ListBlock({ items, emptyTitle }: { items: string[]; emptyTitle: string }) {
  if (items.length === 0) return emptySection(emptyTitle);
  return (
    <ul className="list-disc space-y-1.5 pl-5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function VideoBlock({ module }: { module: DeskModule }) {
  const provider = module.videoProvider;
  const url = module.videoUrl?.trim() ?? "";
  if (!url || provider === "placeholder" || provider === "none") {
    return (
      <div className="space-y-3">
        {emptySection("Video")}
        {module.videoScript.trim() ? (
          <div>
            <p className="mb-1 text-xs font-bold tracking-[0.08em] text-[#8aa0b0]">TRANSCRIPT</p>
            <ContentBlock value={module.videoScript} />
          </div>
        ) : null}
      </div>
    );
  }

  let embed: ReactNode = null;
  if (provider === "youtube") {
    const id = url.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{6,20})/)?.[1];
    if (id) {
      embed = (
        <iframe
          title="Module video"
          src={`https://www.youtube.com/embed/${id}`}
          className="aspect-video w-full rounded-2xl border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      );
    }
  } else if (provider === "vimeo") {
    const id = url.match(/(\d{6,12})/)?.[1];
    if (id) {
      embed = (
        <iframe
          title="Module video"
          src={`https://player.vimeo.com/video/${id}`}
          className="aspect-video w-full rounded-2xl border-0"
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
        />
      );
    }
  } else if (provider === "https") {
    embed = <video controls className="aspect-video w-full rounded-2xl bg-black" src={url} />;
  }

  return (
    <div className="space-y-4">
      {embed ?? (
        <a href={url} target="_blank" rel="noreferrer" className="font-semibold text-[#0e9b8d] underline">
          Open video
        </a>
      )}
      {module.videoScript.trim() ? (
        <div>
          <p className="mb-1 text-xs font-bold tracking-[0.08em] text-[#8aa0b0]">TRANSCRIPT</p>
          <ContentBlock value={module.videoScript} />
        </div>
      ) : null}
    </div>
  );
}

function buildSections(module: DeskModule): ModuleSection[] {
  const summaryFallback =
    module.moduleSummary.trim() ||
    (module.takeaways.length > 0 ? module.takeaways.map((item) => `• ${item}`).join("\n") : "");

  return MODULE_SECTION_DEFS.map((def) => {
    if (def.kind === "quiz") {
      return { id: def.id, title: def.title, quiz: true };
    }
    if (def.kind === "video") {
      return { id: def.id, title: def.title, body: <VideoBlock module={module} /> };
    }
    if (def.kind === "list") {
      const items =
        def.field === "learningObjectives"
          ? module.objectives
          : def.field === "keyConcepts"
            ? module.keyConcepts
            : def.field === "practicalChecklist"
              ? module.practicalChecklist
              : [];
      return {
        id: def.id,
        title: def.title,
        body: <ListBlock items={items} emptyTitle={def.title} />,
      };
    }

    const richValue =
      def.field === "prerequisites"
        ? module.prerequisites
        : def.field === "glossary"
          ? module.glossary
          : def.field === "summary"
            ? module.summary
            : def.field === "lessonContent"
              ? module.lessonContent
              : def.field === "practicalExample"
                ? module.practicalExample
                : def.field === "cybersecurityAngle"
                  ? module.cybersecurityAngle
                  : def.field === "dosAndDonts"
                    ? module.dosAndDonts
                    : def.field === "caseStudy"
                      ? module.caseStudy
                      : def.field === "organisationAction"
                        ? module.organisationAction
                        : def.field === "moduleSummary"
                          ? summaryFallback
                          : "";

    return {
      id: def.id,
      title: def.title,
      body: richValue.trim() ? <ContentBlock value={richValue} /> : emptySection(def.title),
    };
  });
}

function LockGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
