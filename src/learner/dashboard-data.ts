import "server-only";

import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";

import { courseProgress, sessionScope, type DashboardCourse } from "@/src/learner/progress";
import { learningDb } from "@/src/db/learning/client";
import {
  appUsers,
  learningCertificates,
  learningCourses,
  learningEnrollments,
  learningLearners,
  learningLessonCompletions,
  learningModules,
  learningQuizAttempts,
} from "@/src/db/learning/schema";

export type ContinueTarget = {
  slug: string;
  courseTitle: string;
  lessonTitle: string;
  lessonNumber: number;
  thumbnailUrl: string | null;
};

export type ActivityItem = {
  id: string;
  kind: "lesson" | "quiz";
  title: string;
  courseTitle: string;
  at: string;
  detail: string;
};

export type LearnerProfile = {
  name: string;
  email: string;
  phone: string | null;
  organization: string | null;
  jobTitle: string | null;
  city: string | null;
};

export type WeekBucket = {
  week: string;
  count: number;
};

export type DashboardData = {
  courses: DashboardCourse[];
  suggested: { slug: string; title: string; description: string; thumbnailUrl: string | null }[];
  continueSlug: string | null;
  continueLesson: ContinueTarget | null;
  activity: ActivityItem[];
  minutesStudied: number;
  weekMinutes: number[];
  streakDays: number;
  profile: LearnerProfile | null;
  completionOverTime: WeekBucket[];
};

/**
 * Production-oriented dashboard loader: minimize Neon round-trips.
 * Typical path is 2 waits (identity + enrollments, then parallel aggregates).
 */
export async function loadLearnerDashboard(
  sessionEmail: string,
  requestedLearnerId?: string,
): Promise<DashboardData> {
  const scope = sessionScope(sessionEmail, requestedLearnerId);

  // Wait 1: identity + enrollments in one join, profile in parallel
  const [enrollmentRows, profile] = await Promise.all([
    learningDb
      .select({
        learnerId: learningLearners.id,
        enrollmentId: learningEnrollments.id,
        lastAccessedAt: learningEnrollments.lastAccessedAt,
        completedAt: learningEnrollments.completedAt,
        courseId: learningCourses.id,
        slug: learningCourses.slug,
        title: learningCourses.title,
        description: learningCourses.description,
        thumbnailUrl: learningCourses.thumbnailUrl,
        status: learningCourses.status,
        published: learningCourses.published,
      })
      .from(learningLearners)
      .leftJoin(learningEnrollments, eq(learningEnrollments.learnerId, learningLearners.id))
      .leftJoin(learningCourses, eq(learningCourses.id, learningEnrollments.courseId))
      .where(sql`lower(${learningLearners.email}) = ${scope.email}`),
    loadProfile(scope.email),
  ]);

  const learnerId = enrollmentRows[0]?.learnerId;
  if (!learnerId) {
    return {
      courses: [],
      suggested: await getCachedSuggested(),
      continueSlug: null,
      continueLesson: null,
      activity: [],
      minutesStudied: 0,
      weekMinutes: [0, 0, 0, 0, 0, 0, 0],
      streakDays: 0,
      profile,
      completionOverTime: emptyWeekBuckets(),
    };
  }

  const visible = enrollmentRows.filter(
    (row) =>
      row.enrollmentId &&
      row.courseId &&
      row.published &&
      row.status !== "draft" &&
      row.status !== "archived",
  ) as Array<{
    learnerId: string;
    enrollmentId: string;
    lastAccessedAt: Date;
    completedAt: Date | null;
    courseId: string;
    slug: string;
    title: string;
    description: string;
    thumbnailUrl: string | null;
    status: string;
    published: boolean;
  }>;

  const courseIds = [...new Set(visible.map((row) => row.courseId))];
  const enrollmentIds = visible.map((row) => row.enrollmentId);

  // Wait 2: aggregates + catalog in parallel (Neon pool runs these together)
  const [totals, done, quizzes, certificates, suggested, completionRows] = await Promise.all([
    publishedCounts(courseIds),
    completionCounts(enrollmentIds),
    latestQuizzes(enrollmentIds),
    certificateCodes(enrollmentIds),
    getCachedSuggested(),
    lessonCompletionStats(enrollmentIds),
  ]);

  const courses = visible.map((row) => {
    const progress = courseProgress({
      completedPublished: done.get(row.enrollmentId) ?? 0,
      totalPublished: totals.get(row.courseId) ?? 0,
      courseCompletedAt: row.completedAt,
    });
    return {
      enrollmentId: row.enrollmentId,
      slug: row.slug,
      title: row.title,
      description: row.description,
      thumbnailUrl: row.thumbnailUrl,
      lastAccessedAt: row.lastAccessedAt.toISOString(),
      quizPercent: quizzes.get(row.enrollmentId) ?? null,
      certificateCode: certificates.get(row.enrollmentId) ?? null,
      ...progress,
    };
  });
  courses.sort((a, b) => b.lastAccessedAt.localeCompare(a.lastAccessedAt));

  const active =
    courses.find((c) => c.state === "in_progress") ?? courses.find((c) => c.state !== "completed");
  const activeRow = active ? visible.find((row) => row.enrollmentId === active.enrollmentId) : undefined;

  // Wait 3 (optional): only the continue-learning target for the active course
  const continueTarget =
    active && activeRow ? await nextLesson(active, activeRow.courseId) : null;

  const rhythm = computeWeekAndStreak(completionRows);
  const enrolledSlugs = new Set(visible.map((row) => row.slug));

  return {
    courses,
    suggested: suggested.filter((item) => !enrolledSlugs.has(item.slug)),
    continueSlug: continueTarget ? continueTarget.slug : (active?.slug ?? null),
    continueLesson: continueTarget,
    activity: [],
    minutesStudied: completionRows
      .filter((row) => row.published)
      .reduce((sum, row) => sum + row.minutes, 0),
    weekMinutes: rhythm.week,
    streakDays: rhythm.streak,
    profile,
    completionOverTime: computeCompletionOverTime(completionRows),
  };
}

async function publishedCounts(courseIds: string[]) {
  const map = new Map<string, number>();
  if (courseIds.length === 0) return map;
  const rows = await learningDb
    .select({ courseId: learningModules.courseId, value: sql<number>`count(*)::int` })
    .from(learningModules)
    .where(
      and(inArray(learningModules.courseId, courseIds), eq(learningModules.status, "published")),
    )
    .groupBy(learningModules.courseId);
  for (const row of rows) map.set(row.courseId, Number(row.value));
  return map;
}

async function completionCounts(enrollmentIds: string[]) {
  const map = new Map<string, number>();
  if (enrollmentIds.length === 0) return map;
  const rows = await learningDb
    .select({
      enrollmentId: learningLessonCompletions.enrollmentId,
      value: sql<number>`count(*)::int`,
    })
    .from(learningLessonCompletions)
    .innerJoin(learningModules, eq(learningModules.id, learningLessonCompletions.moduleId))
    .where(
      and(
        inArray(learningLessonCompletions.enrollmentId, enrollmentIds),
        eq(learningModules.status, "published"),
      ),
    )
    .groupBy(learningLessonCompletions.enrollmentId);
  for (const row of rows) map.set(row.enrollmentId, Number(row.value));
  return map;
}

async function latestQuizzes(enrollmentIds: string[]) {
  const map = new Map<string, number>();
  if (enrollmentIds.length === 0) return map;
  const rows = await learningDb
    .select({
      enrollmentId: learningQuizAttempts.enrollmentId,
      percentage: learningQuizAttempts.percentage,
    })
    .from(learningQuizAttempts)
    .where(inArray(learningQuizAttempts.enrollmentId, enrollmentIds))
    .orderBy(desc(learningQuizAttempts.submittedAt));
  for (const row of rows) {
    if (row.percentage == null || map.has(row.enrollmentId)) continue;
    map.set(row.enrollmentId, row.percentage);
  }
  return map;
}

async function certificateCodes(enrollmentIds: string[]) {
  const map = new Map<string, string>();
  if (enrollmentIds.length === 0) return map;
  const rows = await learningDb
    .select({
      enrollmentId: learningCertificates.enrollmentId,
      code: learningCertificates.certificateCode,
    })
    .from(learningCertificates)
    .where(inArray(learningCertificates.enrollmentId, enrollmentIds));
  for (const row of rows) map.set(row.enrollmentId, row.code);
  return map;
}

async function nextLesson(
  course: DashboardCourse,
  courseId: string,
): Promise<ContinueTarget | null> {
  const [modules, done] = await Promise.all([
    learningDb
      .select({
        id: learningModules.id,
        title: learningModules.title,
        moduleNumber: learningModules.moduleNumber,
      })
      .from(learningModules)
      .where(
        and(eq(learningModules.courseId, courseId), eq(learningModules.status, "published")),
      )
      .orderBy(learningModules.sortOrder, learningModules.moduleNumber),
    learningDb
      .select({ moduleId: learningLessonCompletions.moduleId })
      .from(learningLessonCompletions)
      .where(eq(learningLessonCompletions.enrollmentId, course.enrollmentId)),
  ]);
  const finished = new Set(done.map((row) => row.moduleId));
  const next = modules.find((m) => !finished.has(m.id)) ?? modules[0];
  if (!next) return null;
  return {
    slug: course.slug,
    courseTitle: course.title,
    lessonTitle: next.title,
    lessonNumber: next.moduleNumber,
    thumbnailUrl: course.thumbnailUrl,
  };
}

type CompletionStatRow = {
  at: Date;
  minutes: number;
  published: boolean;
};

async function lessonCompletionStats(enrollmentIds: string[]): Promise<CompletionStatRow[]> {
  if (enrollmentIds.length === 0) return [];
  const rows = await learningDb
    .select({
      at: learningLessonCompletions.completedAt,
      minutes: learningModules.estimatedMinutes,
      status: learningModules.status,
    })
    .from(learningLessonCompletions)
    .innerJoin(learningModules, eq(learningModules.id, learningLessonCompletions.moduleId))
    .where(inArray(learningLessonCompletions.enrollmentId, enrollmentIds));
  return rows.map((row) => ({
    at: row.at,
    minutes: row.minutes,
    published: row.status === "published",
  }));
}

function computeWeekAndStreak(rows: CompletionStatRow[]) {
  const week = [0, 0, 0, 0, 0, 0, 0];
  const days = new Set<string>();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 6);
  for (const row of rows) {
    const key = row.at.toISOString().slice(0, 10);
    days.add(key);
    if (row.at >= start) {
      const day = row.at.getDay();
      week[day === 0 ? 6 : day - 1] += row.minutes;
    }
  }
  let streak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  while (days.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { week, streak };
}

async function loadProfile(email: string): Promise<LearnerProfile | null> {
  const rows = await learningDb
    .select({
      name: appUsers.name,
      email: appUsers.email,
      phone: appUsers.phone,
      organization: appUsers.organization,
      jobTitle: appUsers.jobTitle,
      city: appUsers.city,
    })
    .from(appUsers)
    .where(sql`lower(${appUsers.email}) = ${email}`)
    .limit(1);
  return rows[0] ?? null;
}

async function suggestedCourses() {
  const rows = await learningDb
    .select({
      slug: learningCourses.slug,
      title: learningCourses.title,
      description: learningCourses.description,
      thumbnailUrl: learningCourses.thumbnailUrl,
    })
    .from(learningCourses)
    .where(and(eq(learningCourses.published, true), eq(learningCourses.status, "published")))
    .orderBy(learningCourses.displayOrder, learningCourses.title)
    .limit(6);
  return rows;
}

const getCachedSuggested = unstable_cache(suggestedCourses, ["dashboard-suggested-courses-v1"], {
  revalidate: 300,
  tags: ["courses"],
});

function emptyWeekBuckets(): WeekBucket[] {
  const result: WeekBucket[] = [];
  for (let i = 7; i >= 0; i--) {
    result.push({ week: `W${8 - i}`, count: 0 });
  }
  return result;
}

function computeCompletionOverTime(rows: CompletionStatRow[]): WeekBucket[] {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 56);
  cutoff.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dayOfWeek = today.getDay();
  const monday = new Date(today);
  monday.setDate(monday.getDate() - ((dayOfWeek + 6) % 7));

  const buckets: WeekBucket[] = [];
  for (let i = 7; i >= 0; i--) {
    const weekStart = new Date(monday);
    weekStart.setDate(weekStart.getDate() - i * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);
    const count = rows.filter((r) => r.at >= weekStart && r.at < weekEnd && r.at >= cutoff).length;
    buckets.push({ week: `W${8 - i}`, count });
  }
  return buckets;
}
