"use server";

import { and, eq, sql } from "drizzle-orm";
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
} from "@/src/db/learning/schema";

export async function toggleLessonCompletion(input: {
  courseSlug: string;
  moduleId: string;
  completed: boolean;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!learnerSessionAllowed(session) || !session?.user?.email) {
    return { ok: false, error: "Please sign in to save your progress." };
  }

  const email = session.user.email.trim().toLowerCase();
  const slug = input.courseSlug.trim();
  if (!slug || !input.moduleId) {
    return { ok: false, error: "Invalid lesson request." };
  }

  const courses = await learningDb
    .select({ id: learningCourses.id, published: learningCourses.published, status: learningCourses.status })
    .from(learningCourses)
    .where(eq(learningCourses.slug, slug))
    .limit(1);
  const course = courses[0];
  if (!course || !course.published || course.status === "draft" || course.status === "archived") {
    return { ok: false, error: "Course not found." };
  }

  const modules = await learningDb
    .select({ id: learningModules.id })
    .from(learningModules)
    .where(
      and(
        eq(learningModules.id, input.moduleId),
        eq(learningModules.courseId, course.id),
        eq(learningModules.status, "published"),
      ),
    )
    .limit(1);
  if (!modules[0]) {
    return { ok: false, error: "Module not found." };
  }

  const learners = await learningDb
    .select({ id: learningLearners.id })
    .from(learningLearners)
    .where(sql`lower(${learningLearners.email}) = ${email}`)
    .limit(1);
  if (!learners[0]) {
    return { ok: false, error: "Enroll in this course to track progress." };
  }

  const enrollments = await learningDb
    .select({ id: learningEnrollments.id })
    .from(learningEnrollments)
    .where(and(eq(learningEnrollments.learnerId, learners[0].id), eq(learningEnrollments.courseId, course.id)))
    .limit(1);
  const enrollment = enrollments[0];
  if (!enrollment) {
    return { ok: false, error: "Enroll in this course to track progress." };
  }

  if (input.completed) {
    await learningDb
      .insert(learningLessonCompletions)
      .values({ enrollmentId: enrollment.id, moduleId: input.moduleId })
      .onConflictDoNothing({ target: [learningLessonCompletions.enrollmentId, learningLessonCompletions.moduleId] });
  } else {
    await learningDb
      .delete(learningLessonCompletions)
      .where(
        and(
          eq(learningLessonCompletions.enrollmentId, enrollment.id),
          eq(learningLessonCompletions.moduleId, input.moduleId),
        ),
      );
  }

  const publishedModules = await learningDb
    .select({ id: learningModules.id })
    .from(learningModules)
    .where(and(eq(learningModules.courseId, course.id), eq(learningModules.status, "published")));

  const doneRows = await learningDb
    .select({ moduleId: learningLessonCompletions.moduleId })
    .from(learningLessonCompletions)
    .where(eq(learningLessonCompletions.enrollmentId, enrollment.id));

  const doneSet = new Set(doneRows.map((row) => row.moduleId));
  const allDone = publishedModules.length > 0 && publishedModules.every((mod) => doneSet.has(mod.id));

  await learningDb
    .update(learningEnrollments)
    .set({
      lastAccessedAt: new Date(),
      completedAt: allDone ? new Date() : null,
    })
    .where(eq(learningEnrollments.id, enrollment.id));

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/courses/${slug}`);
  return { ok: true as const };
}
