/** Progress uses published modules only. Draft modules are excluded. */
export type CourseState = "not_started" | "in_progress" | "completed" | "unavailable";

export type DashboardCourse = {
  enrollmentId: string;
  slug: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  lastAccessedAt: string;
  state: CourseState;
  percent: number;
  completed: number;
  remaining: number;
  total: number;
  quizPercent: number | null;
  certificateCode: string | null;
};

export function courseProgress(input: {
  completedPublished: number;
  totalPublished: number;
  courseCompletedAt: Date | null;
}) {
  if (input.totalPublished <= 0) {
    return { percent: 0, state: "unavailable" as CourseState, remaining: 0, completed: 0, total: 0 };
  }
  const completed = Math.max(0, Math.min(input.completedPublished, input.totalPublished));
  const percent = Math.round((completed / input.totalPublished) * 100);
  const finished = Boolean(input.courseCompletedAt) || percent >= 100;
  const state: CourseState = finished ? "completed" : completed === 0 ? "not_started" : "in_progress";
  return {
    percent: finished ? 100 : percent,
    state,
    remaining: finished ? 0 : input.totalPublished - completed,
    completed: finished ? input.totalPublished : completed,
    total: input.totalPublished,
  };
}

/** The browser cannot choose whose rows are loaded. */
export function sessionScope(sessionEmail: string, requestedLearnerId?: string) {
  return {
    email: sessionEmail.trim().toLowerCase(),
    ignoredForeignId: Boolean(requestedLearnerId && requestedLearnerId !== sessionEmail),
  };
}
