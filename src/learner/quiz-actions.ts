"use server";

import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { learnerSessionAllowed } from "@/src/auth/access";
import { auth } from "@/src/auth/auth";
import { learningDb } from "@/src/db/learning/client";
import {
  learningCourses,
  learningEnrollments,
  learningLearners,
  learningLessonCompletions,
  learningModules,
  learningQuestionOptions,
  learningQuestions,
  learningQuizAnswers,
  learningQuizAttempts,
} from "@/src/db/learning/schema";
import {
  MODULE_QUIZ_BANK_SIZE,
  MODULE_QUIZ_DRAW,
  MODULE_QUIZ_PASS_PERCENT,
  MODULE_QUIZ_POINTS_PER_QUESTION,
} from "@/src/learner/quiz-constants";
import { pickRandom, shuffleInPlace } from "@/src/learner/shuffle";

export type QuizOption = { id: string; label: string };
export type QuizQuestion = {
  id: string;
  prompt: string;
  options: QuizOption[];
  points: number;
  fallback?: boolean;
};

export type QuizPayload = {
  passPercent: number;
  drawCount: number;
  bankCount: number;
  questions: QuizQuestion[];
  alreadyPassed: boolean;
  lastPercentage: number | null;
};

export type StartedQuiz = {
  ok: true;
  attemptId: string | null;
  passPercent: number;
  questions: QuizQuestion[];
  fallback: boolean;
} | { ok: false; error: string };

type GradeResult =
  | {
      ok: true;
      passed: boolean;
      percentage: number;
      scorePoints: number;
      maxPoints: number;
    }
  | { ok: false; error: string };

type QuizContext =
  | { error: string }
  | {
      email: string;
      slug: string;
      course: { id: string; passPercent: number };
      module: {
        id: string;
        title: string;
        summary: string;
        keyConcepts: string[];
        keyTakeaways: string[];
      };
      learnerId: string;
      enrollmentId: string;
    };

async function sessionContext(courseSlug: string, moduleId: string): Promise<QuizContext> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!learnerSessionAllowed(session) || !session?.user?.email) {
    return { error: "Please sign in to take the quiz." };
  }
  const email = session.user.email.trim().toLowerCase();
  const slug = courseSlug.trim();
  if (!slug || !moduleId) return { error: "Invalid quiz request." };

  const courses = await learningDb
    .select({
      id: learningCourses.id,
      passPercent: learningCourses.passPercent,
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

  const modules = await learningDb
    .select({
      id: learningModules.id,
      title: learningModules.title,
      summary: learningModules.summary,
      keyConcepts: learningModules.keyConcepts,
      keyTakeaways: learningModules.keyTakeaways,
    })
    .from(learningModules)
    .where(
      and(
        eq(learningModules.id, moduleId),
        eq(learningModules.courseId, course.id),
        eq(learningModules.status, "published"),
      ),
    )
    .limit(1);
  const module = modules[0];
  if (!module) return { error: "Module not found." };

  const learners = await learningDb
    .select({ id: learningLearners.id })
    .from(learningLearners)
    .where(sql`lower(${learningLearners.email}) = ${email}`)
    .limit(1);
  if (!learners[0]) return { error: "Enroll in this course to take quizzes." };

  const enrollments = await learningDb
    .select({ id: learningEnrollments.id })
    .from(learningEnrollments)
    .where(and(eq(learningEnrollments.learnerId, learners[0].id), eq(learningEnrollments.courseId, course.id)))
    .limit(1);
  if (!enrollments[0]) return { error: "Enroll in this course to take quizzes." };

  return {
    email,
    slug,
    course: { id: course.id, passPercent: course.passPercent },
    module,
    learnerId: learners[0].id,
    enrollmentId: enrollments[0].id,
  };
}

function buildFallbackQuestions(module: {
  id: string;
  title: string;
  summary: string;
  keyConcepts: string[];
  keyTakeaways: string[];
}): Array<QuizQuestion & { correctOptionId: string }> {
  const pool = [...module.keyConcepts, ...module.keyTakeaways].map((item) => item.trim()).filter(Boolean);
  const unique = Array.from(new Set(pool)).slice(0, 8);
  while (unique.length < 4) {
    unique.push(`Review point ${unique.length + 1} from ${module.title}`);
  }

  return unique.slice(0, MODULE_QUIZ_DRAW).map((answer, index) => {
    const distractors = unique.filter((item) => item !== answer).slice(0, 3);
    while (distractors.length < 3) distractors.push(`Not a focus of this module (${distractors.length + 1})`);
    const correctOptionId = `fb-${module.id}-${index}-correct`;
    const options = shuffleInPlace([
      { id: correctOptionId, label: answer },
      ...distractors.map((label, optionIndex) => ({
        id: `fb-${module.id}-${index}-d${optionIndex}`,
        label,
      })),
    ]);
    return {
      id: `fallback:${module.id}:${index}`,
      prompt: `Which of these best matches this module (“${module.title}”)?`,
      options,
      points: MODULE_QUIZ_POINTS_PER_QUESTION,
      fallback: true,
      correctOptionId,
    };
  });
}

async function loadBankQuestions(moduleId: string) {
  return learningDb
    .select({
      id: learningQuestions.id,
      prompt: learningQuestions.prompt,
    })
    .from(learningQuestions)
    .where(and(eq(learningQuestions.moduleId, moduleId), eq(learningQuestions.bank, "lesson")))
    .orderBy(asc(learningQuestions.sortOrder))
    .limit(MODULE_QUIZ_BANK_SIZE);
}

async function optionsForQuestions(questionIds: string[]) {
  if (questionIds.length === 0) return new Map<string, QuizOption[]>();
  const options = await learningDb
    .select({
      id: learningQuestionOptions.id,
      questionId: learningQuestionOptions.questionId,
      label: learningQuestionOptions.label,
      sortOrder: learningQuestionOptions.sortOrder,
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
  for (const [questionId, list] of byQuestion) {
    byQuestion.set(questionId, shuffleInPlace([...list]));
  }
  return byQuestion;
}

export async function loadModuleQuiz(courseSlug: string, moduleId: string): Promise<QuizPayload | { error: string }> {
  const ctx = await sessionContext(courseSlug, moduleId);
  if ("error" in ctx) return ctx;

  const prior = await learningDb
    .select({
      passed: learningQuizAttempts.passed,
      percentage: learningQuizAttempts.percentage,
    })
    .from(learningQuizAttempts)
    .where(
      and(
        eq(learningQuizAttempts.enrollmentId, ctx.enrollmentId),
        eq(learningQuizAttempts.moduleId, moduleId),
      ),
    )
    .orderBy(desc(learningQuizAttempts.startedAt))
    .limit(20);

  const alreadyPassed = prior.some((row) => row.passed);
  const lastPercentage = prior[0]?.percentage ?? null;
  const bank = await loadBankQuestions(moduleId);

  return {
    passPercent: MODULE_QUIZ_PASS_PERCENT,
    drawCount: MODULE_QUIZ_DRAW,
    bankCount: bank.length,
    questions: [],
    alreadyPassed,
    lastPercentage,
  };
}

export async function startModuleQuiz(courseSlug: string, moduleId: string): Promise<StartedQuiz> {
  const ctx = await sessionContext(courseSlug, moduleId);
  if ("error" in ctx) return { ok: false, error: ctx.error };

  const bank = await loadBankQuestions(moduleId);
  const attemptRows = await learningDb
    .select({ value: sql<number>`coalesce(max(${learningQuizAttempts.attemptNumber}), 0)` })
    .from(learningQuizAttempts)
    .where(
      and(
        eq(learningQuizAttempts.enrollmentId, ctx.enrollmentId),
        eq(learningQuizAttempts.moduleId, moduleId),
      ),
    );
  const attemptNumber = Number(attemptRows[0]?.value ?? 0) + 1;

  if (bank.length === 0) {
    const fallback = buildFallbackQuestions(ctx.module);
    const inserted = await learningDb
      .insert(learningQuizAttempts)
      .values({
        enrollmentId: ctx.enrollmentId,
        learnerId: ctx.learnerId,
        moduleId,
        attemptNumber,
        questionIds: [],
        startedAt: new Date(),
      })
      .returning({ id: learningQuizAttempts.id });
    return {
      ok: true,
      attemptId: inserted[0]?.id ?? null,
      passPercent: MODULE_QUIZ_PASS_PERCENT,
      fallback: true,
      questions: fallback.map(({ correctOptionId: _c, ...question }) => question),
    };
  }

  const drawn = pickRandom(bank, MODULE_QUIZ_DRAW);
  const drawnIds = drawn.map((row) => row.id);
  const byQuestion = await optionsForQuestions(drawnIds);
  const questions: QuizQuestion[] = drawn.map((row) => ({
    id: row.id,
    prompt: row.prompt,
    points: MODULE_QUIZ_POINTS_PER_QUESTION,
    options: byQuestion.get(row.id) ?? [],
  }));

  const inserted = await learningDb
    .insert(learningQuizAttempts)
    .values({
      enrollmentId: ctx.enrollmentId,
      learnerId: ctx.learnerId,
      moduleId,
      attemptNumber,
      questionIds: drawnIds,
      startedAt: new Date(),
    })
    .returning({ id: learningQuizAttempts.id });

  return {
    ok: true,
    attemptId: inserted[0]?.id ?? null,
    passPercent: MODULE_QUIZ_PASS_PERCENT,
    fallback: false,
    questions,
  };
}

export async function submitModuleQuiz(input: {
  courseSlug: string;
  moduleId: string;
  attemptId: string | null;
  answers: Record<string, string>;
  fallback?: boolean;
}): Promise<GradeResult> {
  const ctx = await sessionContext(input.courseSlug, input.moduleId);
  if ("error" in ctx) return { ok: false, error: ctx.error };

  let scorePoints = 0;
  let maxPoints = 0;
  const graded: { questionId: string; selectedOptionIds: string[]; correct: boolean; pointsAwarded: number }[] = [];
  let attemptId = input.attemptId;

  if (input.fallback || !attemptId) {
    const fallback = buildFallbackQuestions(ctx.module);
    maxPoints = fallback.length * MODULE_QUIZ_POINTS_PER_QUESTION;
    for (const question of fallback) {
      const selected = input.answers[question.id];
      const correct = selected === question.correctOptionId;
      const awarded = correct ? MODULE_QUIZ_POINTS_PER_QUESTION : 0;
      scorePoints += awarded;
      graded.push({
        questionId: question.id,
        selectedOptionIds: selected ? [selected] : [],
        correct,
        pointsAwarded: awarded,
      });
    }
  } else {
    const attempts = await learningDb
      .select({
        id: learningQuizAttempts.id,
        questionIds: learningQuizAttempts.questionIds,
        submittedAt: learningQuizAttempts.submittedAt,
        enrollmentId: learningQuizAttempts.enrollmentId,
        moduleId: learningQuizAttempts.moduleId,
      })
      .from(learningQuizAttempts)
      .where(eq(learningQuizAttempts.id, attemptId))
      .limit(1);
    const attempt = attempts[0];
    if (
      !attempt ||
      attempt.enrollmentId !== ctx.enrollmentId ||
      attempt.moduleId !== input.moduleId
    ) {
      return { ok: false, error: "Quiz attempt not found." };
    }
    if (attempt.submittedAt) {
      return { ok: false, error: "This quiz attempt was already submitted." };
    }

    const questionIds = attempt.questionIds ?? [];
    if (questionIds.length === 0) {
      const fallback = buildFallbackQuestions(ctx.module);
      maxPoints = fallback.length * MODULE_QUIZ_POINTS_PER_QUESTION;
      for (const question of fallback) {
        const selected = input.answers[question.id];
        const correct = selected === question.correctOptionId;
        const awarded = correct ? MODULE_QUIZ_POINTS_PER_QUESTION : 0;
        scorePoints += awarded;
        graded.push({
          questionId: question.id,
          selectedOptionIds: selected ? [selected] : [],
          correct,
          pointsAwarded: awarded,
        });
      }
    } else {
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

      maxPoints = questionIds.length * MODULE_QUIZ_POINTS_PER_QUESTION;
      for (const questionId of questionIds) {
        const selected = input.answers[questionId];
        const correctIds = correctByQuestion.get(questionId) ?? [];
        const correct = Boolean(selected && correctIds.length === 1 && correctIds[0] === selected);
        const awarded = correct ? MODULE_QUIZ_POINTS_PER_QUESTION : 0;
        scorePoints += awarded;
        graded.push({
          questionId,
          selectedOptionIds: selected ? [selected] : [],
          correct,
          pointsAwarded: awarded,
        });
      }
    }
  }

  const percentage = maxPoints > 0 ? Math.round((scorePoints / maxPoints) * 100) : 0;
  const passed = percentage >= MODULE_QUIZ_PASS_PERCENT;

  if (attemptId) {
    const resolvedAttemptId = attemptId;
    await learningDb
      .update(learningQuizAttempts)
      .set({
        submittedAt: new Date(),
        scorePoints,
        maxPoints,
        percentage,
        passed,
      })
      .where(eq(learningQuizAttempts.id, resolvedAttemptId));

    const realAnswers = graded.filter((row) => !row.questionId.startsWith("fallback:"));
    if (realAnswers.length > 0) {
      await learningDb.insert(learningQuizAnswers).values(
        realAnswers.map((row) => ({
          attemptId: resolvedAttemptId,
          questionId: row.questionId,
          selectedOptionIds: row.selectedOptionIds,
          correct: row.correct,
          pointsAwarded: row.pointsAwarded,
        })),
      );
    }
  } else {
    const attemptRows = await learningDb
      .select({ value: sql<number>`coalesce(max(${learningQuizAttempts.attemptNumber}), 0)` })
      .from(learningQuizAttempts)
      .where(
        and(
          eq(learningQuizAttempts.enrollmentId, ctx.enrollmentId),
          eq(learningQuizAttempts.moduleId, input.moduleId),
        ),
      );
    const inserted = await learningDb
      .insert(learningQuizAttempts)
      .values({
        enrollmentId: ctx.enrollmentId,
        learnerId: ctx.learnerId,
        moduleId: input.moduleId,
        attemptNumber: Number(attemptRows[0]?.value ?? 0) + 1,
        questionIds: graded.filter((row) => !row.questionId.startsWith("fallback:")).map((row) => row.questionId),
        startedAt: new Date(),
        submittedAt: new Date(),
        scorePoints,
        maxPoints,
        percentage,
        passed,
      })
      .returning({ id: learningQuizAttempts.id });
    attemptId = inserted[0]?.id ?? null;
  }

  if (passed) {
    await learningDb
      .insert(learningLessonCompletions)
      .values({ enrollmentId: ctx.enrollmentId, moduleId: input.moduleId })
      .onConflictDoNothing({
        target: [learningLessonCompletions.enrollmentId, learningLessonCompletions.moduleId],
      });

    const publishedModules = await learningDb
      .select({ id: learningModules.id })
      .from(learningModules)
      .where(and(eq(learningModules.courseId, ctx.course.id), eq(learningModules.status, "published")));
    const doneRows = await learningDb
      .select({ moduleId: learningLessonCompletions.moduleId })
      .from(learningLessonCompletions)
      .where(eq(learningLessonCompletions.enrollmentId, ctx.enrollmentId));
    const doneSet = new Set(doneRows.map((row) => row.moduleId));
    const allDone = publishedModules.length > 0 && publishedModules.every((mod) => doneSet.has(mod.id));
    await learningDb
      .update(learningEnrollments)
      .set({ lastAccessedAt: new Date(), completedAt: allDone ? new Date() : null })
      .where(eq(learningEnrollments.id, ctx.enrollmentId));
  } else {
    await learningDb
      .update(learningEnrollments)
      .set({ lastAccessedAt: new Date() })
      .where(eq(learningEnrollments.id, ctx.enrollmentId));
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/courses/${ctx.slug}`);
  return { ok: true as const, passed, percentage, scorePoints, maxPoints };
}
