"use server";

import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { learnerSessionAllowed } from "@/src/auth/access";
import { auth } from "@/src/auth/auth";
import { learningDb } from "@/src/db/learning/client";
import {
  learningCertificates,
  learningCourses,
  learningEnrollments,
  learningExamAnswers,
  learningExamAttempts,
  learningLearners,
  learningLessonCompletions,
  learningModules,
  learningQuestionOptions,
  learningQuestions,
  learningQuizAttempts,
} from "@/src/db/learning/schema";
import {
  EXAM_PASS_PERCENT,
  EXAM_POINTS_PER_QUESTION,
  EXAM_QUESTIONS_PER_MODULE,
} from "@/src/learner/exam-constants";
import { MODULE_QUIZ_BANK_SIZE } from "@/src/learner/quiz-constants";
import type { QuizOption, QuizQuestion } from "@/src/learner/quiz-actions";
import { pickRandom, shuffleInPlace } from "@/src/learner/shuffle";

export type ExamStartResult =
  | {
      ok: true;
      attemptId: string;
      passPercent: number;
      questions: QuizQuestion[];
      questionCount: number;
    }
  | { ok: false; error: string };

export type ExamSubmitResult =
  | {
      ok: true;
      passed: boolean;
      percentage: number;
      scorePoints: number;
      maxPoints: number;
      certificateCode: string | null;
    }
  | { ok: false; error: string };

type ExamContext =
  | { error: string }
  | {
      email: string;
      name: string;
      slug: string;
      course: { id: string; title: string };
      learnerId: string;
      enrollmentId: string;
    };

async function examContext(courseSlug: string): Promise<ExamContext> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!learnerSessionAllowed(session) || !session?.user?.email) {
    return { error: "Please sign in to take the final exam." };
  }
  const email = session.user.email.trim().toLowerCase();
  const slug = courseSlug.trim();
  if (!slug) return { error: "Invalid exam request." };

  const courses = await learningDb
    .select({
      id: learningCourses.id,
      title: learningCourses.title,
      published: learningCourses.published,
      status: learningCourses.status,
    })
    .from(learningCourses)
    .where(eq(learningCourses.slug, slug))
    .limit(1);
  const course = courses[0];
  if (!course || !course.published || course.status === "draft" || course.status === "archived") {
    return { error: "Course not found." };
  }

  const learners = await learningDb
    .select({ id: learningLearners.id, name: learningLearners.name })
    .from(learningLearners)
    .where(sql`lower(${learningLearners.email}) = ${email}`)
    .limit(1);
  if (!learners[0]) return { error: "Enroll in this course to take the exam." };

  const enrollments = await learningDb
    .select({ id: learningEnrollments.id })
    .from(learningEnrollments)
    .where(and(eq(learningEnrollments.learnerId, learners[0].id), eq(learningEnrollments.courseId, course.id)))
    .limit(1);
  if (!enrollments[0]) return { error: "Enroll in this course to take the exam." };

  return {
    email,
    name: learners[0].name || session.user.name || email,
    slug,
    course: { id: course.id, title: course.title },
    learnerId: learners[0].id,
    enrollmentId: enrollments[0].id,
  };
}

async function modulesUnlocked(enrollmentId: string, courseId: string) {
  const published = await learningDb
    .select({
      id: learningModules.id,
      moduleNumber: learningModules.moduleNumber,
    })
    .from(learningModules)
    .where(and(eq(learningModules.courseId, courseId), eq(learningModules.status, "published")))
    .orderBy(asc(learningModules.sortOrder), asc(learningModules.moduleNumber));

  if (published.length === 0) return { ok: false as const, error: "No published modules found." };

  const completions = await learningDb
    .select({ moduleId: learningLessonCompletions.moduleId })
    .from(learningLessonCompletions)
    .where(eq(learningLessonCompletions.enrollmentId, enrollmentId));
  const done = new Set(completions.map((row) => row.moduleId));

  const quizPasses = await learningDb
    .select({ moduleId: learningQuizAttempts.moduleId, passed: learningQuizAttempts.passed })
    .from(learningQuizAttempts)
    .where(and(eq(learningQuizAttempts.enrollmentId, enrollmentId), eq(learningQuizAttempts.passed, true)));
  for (const row of quizPasses) done.add(row.moduleId);

  const missing = published.filter((mod) => !done.has(mod.id));
  if (missing.length > 0) {
    return { ok: false as const, error: "Pass every module quiz before starting the final exam." };
  }
  return { ok: true as const, modules: published };
}

async function optionsForQuestions(questionIds: string[]) {
  if (questionIds.length === 0) return new Map<string, QuizOption[]>();
  const options = await learningDb
    .select({
      id: learningQuestionOptions.id,
      questionId: learningQuestionOptions.questionId,
      label: learningQuestionOptions.label,
    })
    .from(learningQuestionOptions)
    .where(inArray(learningQuestionOptions.questionId, questionIds))
    .orderBy(asc(learningQuestionOptions.sortOrder));
  const byQuestion = new Map<string, QuizOption[]>();
  for (const option of options) {
    const list = byQuestion.get(option.questionId) ?? [];
    list.push({ id: option.id, label: option.label });
    byQuestion.set(option.questionId, list);
  }
  for (const [id, list] of byQuestion) {
    byQuestion.set(id, shuffleInPlace([...list]));
  }
  return byQuestion;
}

function certificateCodeFor(courseSlug: string) {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ELG-${courseSlug.slice(0, 8).toUpperCase()}-${stamp}-${rand}`.slice(0, 40);
}

export async function startFinalExam(courseSlug: string): Promise<ExamStartResult> {
  const ctx = await examContext(courseSlug);
  if ("error" in ctx) return { ok: false, error: ctx.error };

  const unlock = await modulesUnlocked(ctx.enrollmentId, ctx.course.id);
  if (!unlock.ok) return { ok: false, error: unlock.error };

  const drawn: { id: string; prompt: string; moduleNumber: number }[] = [];
  const moduleNumbers: number[] = [];

  for (const mod of unlock.modules) {
    const bank = await learningDb
      .select({ id: learningQuestions.id, prompt: learningQuestions.prompt })
      .from(learningQuestions)
      .where(and(eq(learningQuestions.moduleId, mod.id), eq(learningQuestions.bank, "lesson")))
      .orderBy(asc(learningQuestions.sortOrder))
      .limit(MODULE_QUIZ_BANK_SIZE);
    if (bank.length === 0) continue;
    const pick = pickRandom(bank, EXAM_QUESTIONS_PER_MODULE);
    for (const question of pick) {
      drawn.push({ ...question, moduleNumber: mod.moduleNumber });
      moduleNumbers.push(mod.moduleNumber);
    }
  }

  if (drawn.length === 0) {
    return { ok: false, error: "No exam questions are available yet. Add lesson quiz questions in the Content Studio." };
  }

  shuffleInPlace(drawn);
  const questionIds = drawn.map((row) => row.id);
  const byQuestion = await optionsForQuestions(questionIds);
  const questions: QuizQuestion[] = drawn.map((row) => ({
    id: row.id,
    prompt: row.prompt,
    points: EXAM_POINTS_PER_QUESTION,
    options: byQuestion.get(row.id) ?? [],
  }));

  const attemptRows = await learningDb
    .select({ value: sql<number>`coalesce(max(${learningExamAttempts.attemptNumber}), 0)` })
    .from(learningExamAttempts)
    .where(eq(learningExamAttempts.enrollmentId, ctx.enrollmentId));
  const attemptNumber = Number(attemptRows[0]?.value ?? 0) + 1;

  const inserted = await learningDb
    .insert(learningExamAttempts)
    .values({
      enrollmentId: ctx.enrollmentId,
      learnerId: ctx.learnerId,
      courseId: ctx.course.id,
      attemptNumber,
      questionIds,
      moduleNumbers,
      startedAt: new Date(),
    })
    .returning({ id: learningExamAttempts.id });

  const attemptId = inserted[0]?.id;
  if (!attemptId) return { ok: false, error: "Could not start the exam." };

  return {
    ok: true,
    attemptId,
    passPercent: EXAM_PASS_PERCENT,
    questions,
    questionCount: questions.length,
  };
}

export async function submitFinalExam(input: {
  courseSlug: string;
  attemptId: string;
  answers: Record<string, string>;
}): Promise<ExamSubmitResult> {
  const ctx = await examContext(input.courseSlug);
  if ("error" in ctx) return { ok: false, error: ctx.error };

  const attempts = await learningDb
    .select()
    .from(learningExamAttempts)
    .where(eq(learningExamAttempts.id, input.attemptId))
    .limit(1);
  const attempt = attempts[0];
  if (!attempt || attempt.enrollmentId !== ctx.enrollmentId || attempt.courseId !== ctx.course.id) {
    return { ok: false, error: "Exam attempt not found." };
  }
  if (attempt.submittedAt) {
    return { ok: false, error: "This exam attempt was already submitted." };
  }

  const questionIds = attempt.questionIds ?? [];
  if (questionIds.length === 0) return { ok: false, error: "Exam has no questions." };

  const options = await learningDb
    .select({
      id: learningQuestionOptions.id,
      questionId: learningQuestionOptions.questionId,
      isCorrect: learningQuestionOptions.isCorrect,
    })
    .from(learningQuestionOptions)
    .where(inArray(learningQuestionOptions.questionId, questionIds));

  const correctByQuestion = new Map<string, string[]>();
  for (const option of options) {
    if (!option.isCorrect) continue;
    const list = correctByQuestion.get(option.questionId) ?? [];
    list.push(option.id);
    correctByQuestion.set(option.questionId, list);
  }

  let scorePoints = 0;
  const maxPoints = questionIds.length * EXAM_POINTS_PER_QUESTION;
  const graded: { questionId: string; selectedOptionIds: string[]; correct: boolean; pointsAwarded: number }[] = [];

  for (const questionId of questionIds) {
    const selected = input.answers[questionId];
    const correctIds = correctByQuestion.get(questionId) ?? [];
    const correct = Boolean(selected && correctIds.length === 1 && correctIds[0] === selected);
    const awarded = correct ? EXAM_POINTS_PER_QUESTION : 0;
    scorePoints += awarded;
    graded.push({
      questionId,
      selectedOptionIds: selected ? [selected] : [],
      correct,
      pointsAwarded: awarded,
    });
  }

  const percentage = maxPoints > 0 ? Math.round((scorePoints / maxPoints) * 100) : 0;
  const passed = percentage >= EXAM_PASS_PERCENT;

  await learningDb
    .update(learningExamAttempts)
    .set({
      submittedAt: new Date(),
      scorePoints,
      maxPoints,
      percentage,
      passed,
    })
    .where(eq(learningExamAttempts.id, input.attemptId));

  if (graded.length > 0) {
    await learningDb.insert(learningExamAnswers).values(
      graded.map((row) => ({
        attemptId: input.attemptId,
        questionId: row.questionId,
        selectedOptionIds: row.selectedOptionIds,
        correct: row.correct,
        pointsAwarded: row.pointsAwarded,
      })),
    );
  }

  let certificateCode: string | null = null;
  if (passed) {
    const existing = await learningDb
      .select({ code: learningCertificates.certificateCode })
      .from(learningCertificates)
      .where(eq(learningCertificates.enrollmentId, ctx.enrollmentId))
      .limit(1);
    if (existing[0]) {
      certificateCode = existing[0].code;
      await learningDb
        .update(learningCertificates)
        .set({
          examAttemptId: input.attemptId,
          scorePercent: percentage,
          completedAt: new Date(),
        })
        .where(eq(learningCertificates.enrollmentId, ctx.enrollmentId));
    } else {
      certificateCode = certificateCodeFor(ctx.slug);
      await learningDb.insert(learningCertificates).values({
        enrollmentId: ctx.enrollmentId,
        learnerId: ctx.learnerId,
        courseId: ctx.course.id,
        examAttemptId: input.attemptId,
        certificateCode,
        learnerName: ctx.name,
        courseTitle: ctx.course.title,
        scorePercent: percentage,
        completedAt: new Date(),
      });
    }
    await learningDb
      .update(learningEnrollments)
      .set({ completedAt: new Date(), lastAccessedAt: new Date() })
      .where(eq(learningEnrollments.id, ctx.enrollmentId));
  } else {
    await learningDb
      .update(learningEnrollments)
      .set({ lastAccessedAt: new Date() })
      .where(eq(learningEnrollments.id, ctx.enrollmentId));
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/courses/${ctx.slug}`);
  return {
    ok: true,
    passed,
    percentage,
    scorePoints,
    maxPoints,
    certificateCode,
  };
}

export async function getExamMeta(courseSlug: string) {
  const ctx = await examContext(courseSlug);
  if ("error" in ctx) return { error: ctx.error as string };

  const unlock = await modulesUnlocked(ctx.enrollmentId, ctx.course.id);
  const publishedCount = unlock.ok
    ? unlock.modules.length
    : (
        await learningDb
          .select({ value: sql<number>`count(*)` })
          .from(learningModules)
          .where(and(eq(learningModules.courseId, ctx.course.id), eq(learningModules.status, "published")))
      )[0]?.value ?? 0;

  const expectedQuestions = Number(publishedCount) * EXAM_QUESTIONS_PER_MODULE;
  const latest = await learningDb
    .select({
      percentage: learningExamAttempts.percentage,
      passed: learningExamAttempts.passed,
      submittedAt: learningExamAttempts.submittedAt,
    })
    .from(learningExamAttempts)
    .where(eq(learningExamAttempts.enrollmentId, ctx.enrollmentId))
    .orderBy(desc(learningExamAttempts.startedAt))
    .limit(1);

  return {
    ready: unlock.ok,
    passPercent: EXAM_PASS_PERCENT,
    expectedQuestions,
    lastPercentage: latest[0]?.percentage ?? null,
    lastPassed: latest[0]?.passed ?? false,
  };
}
