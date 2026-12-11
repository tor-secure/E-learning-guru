import "server-only";

import { and, asc, eq } from "drizzle-orm";

import { learningDb } from "@/src/db/learning/client";
import { learningCourses, learningModules } from "@/src/db/learning/schema";

/** Published course list. Does not include learner progress. */
export async function listPublishedCourses() {
  return learningDb
    .select({
      id: learningCourses.id,
      slug: learningCourses.slug,
      title: learningCourses.title,
      description: learningCourses.description,
      instructor: learningCourses.instructor,
      difficulty: learningCourses.difficulty,
      estimatedMinutes: learningCourses.estimatedMinutes,
    })
    .from(learningCourses)
    .where(eq(learningCourses.published, true))
    .orderBy(asc(learningCourses.title));
}

/** Published modules for one course slug. Lesson body is omitted. */
export async function listPublishedModules(courseSlug: string) {
  const slug = courseSlug.trim();
  if (!slug || slug.length > 80) {
    throw new Error("Invalid course slug.");
  }
  return learningDb
    .select({
      id: learningModules.id,
      moduleNumber: learningModules.moduleNumber,
      slug: learningModules.slug,
      title: learningModules.title,
      summary: learningModules.summary,
      estimatedMinutes: learningModules.estimatedMinutes,
    })
    .from(learningModules)
    .innerJoin(learningCourses, eq(learningModules.courseId, learningCourses.id))
    .where(
      and(
        eq(learningCourses.slug, slug),
        eq(learningCourses.published, true),
        eq(learningModules.status, "published"),
      ),
    )
    .orderBy(asc(learningModules.sortOrder));
}
