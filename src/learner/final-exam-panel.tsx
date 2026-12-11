"use client";

import { useEffect, useState } from "react";

import { CloseIcon } from "@/src/learner/icons";
import {
  EXAM_PASS_PERCENT,
  EXAM_SECONDS_PER_QUESTION,
} from "@/src/learner/exam-constants";
import { startFinalExam, submitFinalExam } from "@/src/learner/exam-actions";
import type { QuizQuestion } from "@/src/learner/quiz-actions";

function formatTimer(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function FinalExamPanel({
  courseSlug,
  ready,
  examStatus,
  examDetail,
  expectedQuestions,
}: {
  courseSlug: string;
  ready: boolean;
  examStatus: string;
  examDetail: string;
  expectedQuestions: number;
}) {
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fullscreen, setFullscreen] = useState(false);
  const [started, setStarted] = useState(false);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<{
    passed: boolean;
    percentage: number;
    certificateCode: string | null;
  } | null>(null);

  function exitFullscreenUi() {
    setFullscreen(false);
    setStarted(false);
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
  }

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
    if (submitting || !attemptId) return;
    if (!auto && questions.some((question) => !answers[question.id])) {
      setError("Answer every question before submitting.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const response = await submitFinalExam({ courseSlug, attemptId, answers });
      if (!response.ok) {
        setError(response.error);
        return;
      }
      setResult({
        passed: response.passed,
        percentage: response.percentage,
        certificateCode: response.certificateCode,
      });
      setStarted(false);
    } catch {
      setError("Could not submit the exam. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (!started || result || secondsLeft > 0 || questions.length === 0 || submitting) return;
    void handleSubmit(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  async function onStart() {
    if (!ready) return;
    setStarting(true);
    setError("");
    setResult(null);
    setAnswers({});
    setElapsed(0);
    try {
      const response = await startFinalExam(courseSlug);
      if (!response.ok) {
        setError(response.error);
        return;
      }
      setAttemptId(response.attemptId);
      setQuestions(response.questions);
      setSecondsLeft(Math.max(response.questions.length, 1) * EXAM_SECONDS_PER_QUESTION);
      setStarted(true);
      setFullscreen(true);
      const root = document.documentElement;
      if (root.requestFullscreen && !document.fullscreenElement) {
        void root.requestFullscreen().catch(() => undefined);
      }
    } catch {
      setError("Could not start the final exam.");
    } finally {
      setStarting(false);
    }
  }

  return (
    <section id="exam" className="scroll-mt-6 rounded-3xl bg-[#16324f] p-5 text-white">
      <p className="text-[11px] font-bold tracking-[0.16em] text-[#7ee8dc]">FINAL EXAM</p>
      <h2 className="mt-2 text-xl font-extrabold">Final examination</h2>
      <p className="mt-2 text-sm leading-6 text-white/75">
        {examDetail ||
          `${expectedQuestions} questions · 2 random from each module · pass mark ${EXAM_PASS_PERCENT}%.`}
      </p>
      <p className="mt-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
        Status: {examStatus}
      </p>

      {result ? (
        <div
          className={`mt-4 rounded-2xl px-4 py-3 text-sm font-semibold ${
            result.passed ? "bg-[#0d7a4f] text-white" : "bg-[#b42318] text-white"
          }`}
        >
          {result.passed
            ? `You passed with ${result.percentage}%.${result.certificateCode ? ` Certificate: ${result.certificateCode}` : ""}`
            : `Oops, you scored ${result.percentage}%. You need ${EXAM_PASS_PERCENT}% to pass. Try again when ready.`}
        </div>
      ) : null}

      {error && !fullscreen ? <p className="mt-3 text-sm font-semibold text-[#fda4a4]">{error}</p> : null}

      <button
        type="button"
        disabled={!ready || starting}
        onClick={() => void onStart()}
        className="mt-4 rounded-xl bg-[#12c4a8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0e9b8d] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {starting
          ? "Preparing exam…"
          : result
            ? "Retake final exam"
            : ready
              ? "Start final exam"
              : "Locked until all modules are done"}
      </button>

      {fullscreen ? (
        <div className="fixed inset-0 z-[90] flex flex-col bg-[#071525] text-white">
          <header className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-8">
            <div>
              <p className="text-[11px] font-bold tracking-[0.16em] text-[#7ee8dc]">FINAL EXAM</p>
              <p className="mt-1 text-sm font-semibold text-white/80">
                Pass mark {EXAM_PASS_PERCENT}% · {questions.length} questions
              </p>
            </div>
            <div className="flex items-center gap-3">
              {!result ? (
                <>
                  <div
                    className={`rounded-full px-4 py-2 text-sm font-extrabold tabular-nums ${
                      secondsLeft <= 60 ? "bg-[#b42318] text-white" : "bg-white/10 text-[#7ee8dc]"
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
                  if (started && !result && !window.confirm("Leave the exam? Your timer will stop and answers will be lost.")) {
                    return;
                  }
                  exitFullscreenUi();
                }}
                className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
                aria-label="Close full screen exam"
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
                      result.passed ? "bg-[#0d7a4f]/25 ring-[#3dd68c]/40" : "bg-[#b42318]/25 ring-[#fda4a4]/40"
                    }`}
                  >
                    <p className="text-[11px] font-bold tracking-[0.18em] text-white/70">EXAM RESULT</p>
                    <p className="mt-3 text-3xl font-extrabold text-white">
                      {result.passed ? "You passed the final exam!" : "Oops, you have not passed"}
                    </p>
                    <p className="mt-3 text-5xl font-extrabold tabular-nums text-white">{result.percentage}%</p>
                    {result.certificateCode ? (
                      <p className="mt-4 text-sm font-semibold text-white/85">
                        Certificate code: {result.certificateCode}
                      </p>
                    ) : null}
                    <button
                      type="button"
                      onClick={exitFullscreenUi}
                      className="mt-7 rounded-xl bg-[#12c4a8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0e9b8d]"
                    >
                      Close
                    </button>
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
                                name={`exam-${question.id}`}
                                checked={selected}
                                onChange={() =>
                                  setAnswers((current) => ({ ...current, [question.id]: option.id }))
                                }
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
            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#04101c] px-5 py-4 sm:px-8">
              <p className="text-xs font-semibold text-white/60">
                {Object.keys(answers).length}/{questions.length} answered
              </p>
              <button
                type="button"
                disabled={submitting || questions.length === 0}
                onClick={() => void handleSubmit(false)}
                className="rounded-xl bg-[#12c4a8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0e9b8d] disabled:opacity-60"
              >
                {submitting ? "Submitting…" : "Submit exam"}
              </button>
            </footer>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
