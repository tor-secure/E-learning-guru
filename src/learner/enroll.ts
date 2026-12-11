"use server";

import { and, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { auth } from "@/src/auth/auth";
import { learningDb } from "@/src/db/learning/client";
import { learningCourses, learningEnrollments, learningLearners } from "@/src/db/learning/schema";

export async function isEnrolled(slug: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.email) return false;
  const email = session.user.email.trim().toLowerCase();
  const rows = await learningDb
    .select({ id: learningEnrollments.id })
    .from(learningEnrollments)
    .innerJoin(learningLearners, eq(learningLearners.id, learningEnrollments.learnerId))
    .innerJoin(learningCourses, eq(learningCourses.id, learningEnrollments.courseId))
    .where(and(sql`lower(${learningLearners.email}) = ${email}`, eq(learningCourses.slug, slug)))
    .limit(1);
  return rows.length > 0;
}

export async function enrollInCourse(formData: FormData) {
  const slug = String(formData.get("slug") || "").trim();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id || !session.user.email) redirect("/sign-in");
  const email = session.user.email.trim().toLowerCase();
  const courses = await learningDb
    .select({ id: learningCourses.id })
    .from(learningCourses)
    .where(and(eq(learningCourses.slug, slug), eq(learningCourses.published, true)))
    .limit(1);
  const course = courses[0];
  if (!course) redirect("/dashboard");

  const existing = await learningDb
    .select({ id: learningLearners.id })
    .from(learningLearners)
    .where(sql`lower(${learningLearners.email}) = ${email}`)
    .limit(1);
  let learnerId = existing[0]?.id;
  if (!learnerId) {
    const inserted = await learningDb
      .insert(learningLearners)
      .values({
        clerkUserId: session.user.id,
        email: session.user.email,
        name: session.user.name || email,
      })
      .returning({ id: learningLearners.id });
    learnerId = inserted[0].id;
  }
  await learningDb
    .insert(learningEnrollments)
    .values({ learnerId, courseId: course.id })
    .onConflictDoNothing({ target: [learningEnrollments.learnerId, learningEnrollments.courseId] });
  revalidatePath("/dashboard");
  redirect("/dashboard");
}
