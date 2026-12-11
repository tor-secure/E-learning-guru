import "server-only";

import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";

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

export async function loadLearnerDashboard(
  sessionEmail: string,
  requestedLearnerId?: string,
): Promise<DashboardData> {
  const scope = sessionScope(sessionEmail, requestedLearnerId);
  const learners = await learningDb
    .select({ id: learningLearners.id })
    .from(learningLearners)
    .where(sql`lower(${learningLearners.email}) = ${scope.email}`)
    .limit(1);
  const learner = learners[0];
  const profile = await loadProfile(scope.email);

  if (!learner) {
    return {
      courses: [],
      suggested: await suggestedCourses(),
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

  const rows = await learningDb
    .select({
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
    .from(learningEnrollments)
    .innerJoin(learningCourses, eq(learningCourses.id, learningEnrollments.courseId))
    .where(eq(learningEnrollments.learnerId, learner.id));

  const visible = rows.filter(
    (row) => row.published && row.status !== "draft" && row.status !== "archived",
  );
  const courseIds = visible.map((row) => row.courseId);
  const enrollmentIds = visible.map((row) => row.enrollmentId);

  const totals = await publishedCounts(courseIds);
  const done = await completionCounts(enrollmentIds);
  const quizzes = await latestQuizzes(enrollmentIds);
  const certificates = await certificateCodes(enrollmentIds);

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
  const continueLesson =
    active && activeRow ? await nextLesson(active, activeRow.courseId) : null;

  const activity = await recentActivity(enrollmentIds);
  const rhythm = await weekAndStreak(enrollmentIds);
  const completionOverTime = await buildCompletionOverTime(enrollmentIds);

  return {
    courses,
    suggested: await suggestedCourses(),
    continueSlug: continueLesson ? continueLesson.slug : (active?.slug ?? null),
    continueLesson,
    activity,
    minutesStudied: await studiedMinutes(enrollmentIds),
    weekMinutes: rhythm.week,
    streakDays: rhythm.streak,
    profile,
    completionOverTime,
  };
}

// ─── helpers ────────────────────────────────────────────────────────────────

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
      submittedAt: learningQuizAttempts.submittedAt,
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
  const modules = await learningDb
    .select({
      id: learningModules.id,
      title: learningModules.title,
      moduleNumber: learningModules.moduleNumber,
    })
    .from(learningModules)
    .where(
      and(eq(learningModules.courseId, courseId), eq(learningModules.status, "published")),
    )
    .orderBy(learningModules.sortOrder, learningModules.moduleNumber);
  const done = await learningDb
    .select({ moduleId: learningLessonCompletions.moduleId })
    .from(learningLessonCompletions)
    .where(eq(learningLessonCompletions.enrollmentId, course.enrollmentId));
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

async function recentActivity(enrollmentIds: string[]): Promise<ActivityItem[]> {
  if (enrollmentIds.length === 0) return [];
  const lessons = await learningDb
    .select({
      id: learningLessonCompletions.id,
      title: learningModules.title,
      courseTitle: learningCourses.title,
      at: learningLessonCompletions.completedAt,
    })
    .from(learningLessonCompletions)
    .innerJoin(learningModules, eq(learningModules.id, learningLessonCompletions.moduleId))
    .innerJoin(
      learningEnrollments,
      eq(learningEnrollments.id, learningLessonCompletions.enrollmentId),
    )
    .innerJoin(learningCourses, eq(learningCourses.id, learningEnrollments.courseId))
    .where(inArray(learningLessonCompletions.enrollmentId, enrollmentIds))
    .orderBy(desc(learningLessonCompletions.completedAt))
    .limit(6);
  const quizRows = await learningDb
    .select({
      id: learningQuizAttempts.id,
      title: learningModules.title,
      courseTitle: learningCourses.title,
      at: learningQuizAttempts.submittedAt,
      percentage: learningQuizAttempts.percentage,
      passed: learningQuizAttempts.passed,
    })
    .from(learningQuizAttempts)
    .innerJoin(learningModules, eq(learningModules.id, learningQuizAttempts.moduleId))
    .innerJoin(learningCourses, eq(learningCourses.id, learningModules.courseId))
    .where(inArray(learningQuizAttempts.enrollmentId, enrollmentIds))
    .orderBy(desc(learningQuizAttempts.submittedAt))
    .limit(6);
  const items: ActivityItem[] = [
    ...lessons.map((row) => ({
      id: row.id,
      kind: "lesson" as const,
      title: row.title,
      courseTitle: row.courseTitle,
      at: row.at.toISOString(),
      detail: "Lesson completed",
    })),
    ...quizRows
      .filter((row) => row.at)
      .map((row) => ({
        id: row.id,
        kind: "quiz" as const,
        title: row.title,
        courseTitle: row.courseTitle,
        at: row.at!.toISOString(),
        detail:
          row.percentage == null
            ? "Quiz submitted"
            : `${row.percentage}%${row.passed ? " · passed" : ""}`,
      })),
  ];
  return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
}

async function weekAndStreak(enrollmentIds: string[]) {
  const week = [0, 0, 0, 0, 0, 0, 0];
  if (enrollmentIds.length === 0) return { week, streak: 0 };
  const rows = await learningDb
    .select({
      at: learningLessonCompletions.completedAt,
      minutes: learningModules.estimatedMinutes,
    })
    .from(learningLessonCompletions)
    .innerJoin(learningModules, eq(learningModules.id, learningLessonCompletions.moduleId))
    .where(inArray(learningLessonCompletions.enrollmentId, enrollmentIds));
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

async function studiedMinutes(enrollmentIds: string[]) {
  if (enrollmentIds.length === 0) return 0;
  const rows = await learningDb
    .select({
      value: sql<number>`coalesce(sum(${learningModules.estimatedMinutes}), 0)::int`,
    })
    .from(learningLessonCompletions)
    .innerJoin(learningModules, eq(learningModules.id, learningLessonCompletions.moduleId))
    .where(
      and(
        inArray(learningLessonCompletions.enrollmentId, enrollmentIds),
        eq(learningModules.status, "published"),
      ),
    );
  return Number(rows[0]?.value ?? 0);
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
      status: learningCourses.status,
      published: learningCourses.published,
    })
    .from(learningCourses)
    .where(eq(learningCourses.published, true))
    .limit(12);
  return rows
    .filter((row) => row.status !== "draft" && row.status !== "archived")
    .slice(0, 6)
    .map((row) => ({
      slug: row.slug,
      title: row.title,
      description: row.description,
      thumbnailUrl: row.thumbnailUrl,
    }));
}

function emptyWeekBuckets(): WeekBucket[] {
  const result: WeekBucket[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dayOfWeek = today.getDay();
  const monday = new Date(today);
  monday.setDate(monday.getDate() - ((dayOfWeek + 6) % 7));
  for (let i = 7; i >= 0; i--) {
    const weekStart = new Date(monday);
    weekStart.setDate(weekStart.getDate() - i * 7);
    result.push({ week: `W${8 - i}`, count: 0 });
  }
  return result;
}

async function buildCompletionOverTime(enrollmentIds: string[]): Promise<WeekBucket[]> {
  if (enrollmentIds.length === 0) return emptyWeekBuckets();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 56);
  cutoff.setHours(0, 0, 0, 0);
  const rows = await learningDb
    .select({ at: learningLessonCompletions.completedAt })
    .from(learningLessonCompletions)
    .where(
      and(
        inArray(learningLessonCompletions.enrollmentId, enrollmentIds),
        gte(learningLessonCompletions.completedAt, cutoff),
      ),
    );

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
    const count = rows.filter((r) => r.at >= weekStart && r.at < weekEnd).length;
    buckets.push({ week: `W${8 - i}`, count });
  }
  return buckets;
}
