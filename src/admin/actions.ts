"use server";

import { and, asc, count, eq, ilike, ne, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { requireSuperAdmin, writeAudit } from "@/src/admin/guard";
import {
  courseInput,
  moduleInput,
  normalizeVideo,
  questionInput,
  questionIsValid,
  sameCourse,
} from "@/src/admin/validation";
import { learningDb } from "@/src/db/learning/client";
import { sanitizeStudioHtml } from "@/src/learner/sanitize-html";
import {
  learningCourses,
  learningModules,
  learningQuestionOptions,
  learningQuestions,
} from "@/src/db/learning/schema";

function lines(value: FormDataEntryValue | null) {
  return String(value ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/** Strip HTML tags so rich-text module summary can still feed list-based fallbacks. */
function plainLines(value: FormDataEntryValue | null) {
  return String(value ?? "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/\u00a0/g, " ")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .slice(0, 40);
}

function studioPath(courseId: string, query = "saved=1") {
  return `/admin/courses/${courseId}?${query}`;
}

function rich(value: FormDataEntryValue | null) {
  return sanitizeStudioHtml(String(value ?? ""));
}

async function revalidateLearnerCourse(courseId: string) {
  const rows = await learningDb
    .select({ slug: learningCourses.slug })
    .from(learningCourses)
    .where(eq(learningCourses.id, courseId))
    .limit(1);
  const slug = rows[0]?.slug;
  if (!slug) return;
  revalidatePath(`/dashboard/courses/${slug}`);
  revalidatePath(`/courses/${slug}`);
}

/** Park numbers in a negative range first so the unique (course, module_number) index does not collide. */
async function writeModuleOrder(
  tx: Pick<typeof learningDb, "update">,
  courseId: string,
  orderedIds: string[],
) {
  const now = new Date();
  for (let index = 0; index < orderedIds.length; index += 1) {
    await tx
      .update(learningModules)
      .set({ moduleNumber: -(index + 1), sortOrder: -(index + 1), updatedAt: now })
      .where(and(eq(learningModules.id, orderedIds[index]), eq(learningModules.courseId, courseId)));
  }
  for (let index = 0; index < orderedIds.length; index += 1) {
    await tx
      .update(learningModules)
      .set({ moduleNumber: index + 1, sortOrder: index + 1, updatedAt: now })
      .where(and(eq(learningModules.id, orderedIds[index]), eq(learningModules.courseId, courseId)));
  }
}

export type StudioSaveResult =
  | { ok: true; message: string; moduleId?: string }
  | { ok: false; error: string };

function isClientSave(formData: FormData) {
  return String(formData.get("clientMode") || "") === "1";
}

export async function saveCourse(formData: FormData): Promise<void | StudioSaveResult> {
  const clientMode = isClientSave(formData);
  const actor = await requireSuperAdmin();
  if (!actor) {
    if (clientMode) return { ok: false, error: "You do not have access to save." };
    redirect("/admin?error=denied");
  }
  const parsed = courseInput.safeParse({
    title: formData.get("title"),
    slug: formData.get("slug"),
    description: rich(formData.get("description")),
    disclaimer: rich(formData.get("disclaimer")),
    instructor: formData.get("instructor"),
    difficulty: formData.get("difficulty"),
    category: formData.get("category") || "",
    thumbnailUrl: formData.get("thumbnailUrl") || "",
    outcomes: lines(formData.get("outcomes")),
    prerequisites: formData.get("prerequisites") || "",
    status: formData.get("status"),
    displayOrder: Number(formData.get("displayOrder") || 0),
    estimatedMinutes: Number(formData.get("estimatedMinutes") || 1),
  });
  const returnToStudio = String(formData.get("returnToStudio") || "") === "1";
  const id = String(formData.get("id") || "");
  if (!parsed.success) {
    if (clientMode) {
      return { ok: false, error: `Check the form fields (${parsed.error.issues[0]?.path.join(".") || "invalid"}).` };
    }
    redirect(returnToStudio && id ? studioPath(id, "error=form") : "/admin?error=form");
  }
  const data = parsed.data;
  const values = {
    ...data,
    thumbnailUrl: data.thumbnailUrl || null,
    published: data.status === "published",
    contentVersion: "admin",
    lastReviewedOn: new Date().toISOString().slice(0, 10),
    passPercent: 50,
    examQuestionCount: 60,
    examPassPercent: 50,
    updatedAt: new Date(),
  };
  let savedId = id;
  try {
    if (id) {
      const publishedModules = await learningDb
        .select({ value: sql<number>`count(*)` })
        .from(learningModules)
        .where(and(eq(learningModules.courseId, id), eq(learningModules.status, "published")));
      const moduleCount = Number(publishedModules[0]?.value ?? 0);
      values.examQuestionCount = moduleCount > 0 ? moduleCount * 2 : 60;
      await learningDb.update(learningCourses).set(values).where(eq(learningCourses.id, id));
      await writeAudit(actor.id, "course.update", "course", id, id);
    } else {
      const inserted = await learningDb.insert(learningCourses).values(values).returning({ id: learningCourses.id });
      savedId = inserted[0].id;
      await writeAudit(actor.id, "course.create", "course", savedId, savedId);
    }
  } catch {
    if (clientMode) return { ok: false, error: "Could not save the course. Try again." };
    redirect(returnToStudio && id ? studioPath(id, "error=save") : "/admin?error=save");
  }
  revalidatePath("/admin");
  revalidatePath(`/admin/courses/${savedId}`);
  if (data.slug) {
    revalidatePath(`/dashboard/courses/${data.slug}`);
    revalidatePath(`/courses/${data.slug}`);
  }
  if (clientMode) return { ok: true, message: "Course details saved successfully." };
  redirect(returnToStudio || !id ? studioPath(savedId) : "/admin?saved=1");
}

export async function archiveCourse(formData: FormData) {
  const actor = await requireSuperAdmin();
  if (!actor) return;
  const id = String(formData.get("id") || "");
  const existing = await learningDb
    .select({ id: learningCourses.id, slug: learningCourses.slug })
    .from(learningCourses)
    .where(eq(learningCourses.id, id))
    .limit(1);
  if (!existing[0]) redirect("/admin?error=denied");
  await learningDb
    .update(learningCourses)
    .set({ status: "archived", published: false, updatedAt: new Date() })
    .where(eq(learningCourses.id, id));
  await writeAudit(actor.id, "course.archive", "course", id, id);
  revalidatePath("/admin");
  revalidatePath(`/dashboard/courses/${existing[0].slug}`);
  revalidatePath(`/courses/${existing[0].slug}`);
  redirect("/admin?saved=1");
}

export async function deleteCourse(formData: FormData) {
  const actor = await requireSuperAdmin();
  if (!actor) redirect("/admin?error=denied");
  const id = String(formData.get("id") || "");
  const existing = await learningDb
    .select({ id: learningCourses.id, title: learningCourses.title, slug: learningCourses.slug })
    .from(learningCourses)
    .where(eq(learningCourses.id, id))
    .limit(1);
  if (!existing[0]) redirect("/admin?error=denied");
  await learningDb.delete(learningCourses).where(eq(learningCourses.id, id));
  await writeAudit(actor.id, "course.delete", "course", id, id);
  revalidatePath("/admin");
  revalidatePath(`/dashboard/courses/${existing[0].slug}`);
  revalidatePath(`/courses/${existing[0].slug}`);
  redirect("/admin?saved=1");
}

export async function saveModule(formData: FormData): Promise<void | StudioSaveResult> {
  const clientMode = isClientSave(formData);
  const actor = await requireSuperAdmin();
  if (!actor) {
    if (clientMode) return { ok: false, error: "You do not have access to save." };
    redirect("/admin?error=denied");
  }
  const courseId = String(formData.get("courseId") || "");
  const parsed = moduleInput.safeParse({
    courseId,
    title: formData.get("title"),
    slug: formData.get("slug"),
    summary: rich(formData.get("summary")),
    lessonContent: rich(formData.get("lessonContent")),
    learningObjectives: lines(formData.get("learningObjectives")),
    keyConcepts: lines(formData.get("keyConcepts")),
    practicalExample: rich(formData.get("practicalExample")),
    caseStudy: rich(formData.get("caseStudy")),
    keyTakeaways: plainLines(rich(formData.get("moduleSummary")) || String(formData.get("keyTakeaways") || "")),
    prerequisites: rich(formData.get("prerequisites")),
    glossary: rich(formData.get("glossary")),
    cybersecurityAngle: rich(formData.get("cybersecurityAngle")),
    dosAndDonts: rich(formData.get("dosAndDonts")),
    practicalChecklist: lines(formData.get("practicalChecklist")),
    organisationAction: rich(formData.get("organisationAction")),
    moduleSummary: rich(formData.get("moduleSummary")),
    estimatedMinutes: Number(formData.get("estimatedMinutes") || 1),
    status: formData.get("status"),
    videoProvider: formData.get("videoProvider") || "none",
    videoRef: formData.get("videoRef") || "",
    videoScript: formData.get("videoScript") || "",
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const detail = issue?.path?.join(".") || "fields";
    const message = issue?.message ? `${detail}: ${issue.message}` : `Could not save module. Check ${detail}.`;
    if (clientMode) return { ok: false, error: message };
    redirect(studioPath(courseId, `error=form&detail=${encodeURIComponent(detail)}`));
  }
  const video = normalizeVideo(parsed.data.videoProvider, parsed.data.videoRef);
  if ("error" in video) {
    if (clientMode) return { ok: false, error: video.error || "Video link is invalid." };
    redirect(studioPath(parsed.data.courseId, "error=video"));
  }
  const course = await learningDb
    .select({ id: learningCourses.id })
    .from(learningCourses)
    .where(eq(learningCourses.id, parsed.data.courseId))
    .limit(1);
  if (!course[0] || !sameCourse(course[0].id, parsed.data.courseId)) {
    if (clientMode) return { ok: false, error: "You do not have access to this course." };
    redirect("/admin?error=denied");
  }
  const id = String(formData.get("id") || "");
  const maxRow = await learningDb
    .select({ value: sql<number>`coalesce(max(${learningModules.sortOrder}), 0)` })
    .from(learningModules)
    .where(eq(learningModules.courseId, parsed.data.courseId));
  const nextOrder = Number(maxRow[0]?.value ?? 0) + 1;
  const numberRow = await learningDb
    .select({ value: sql<number>`coalesce(max(${learningModules.moduleNumber}), 0)` })
    .from(learningModules)
    .where(eq(learningModules.courseId, parsed.data.courseId));

  let existingPublishedAt: Date | null = null;
  if (id) {
    const existing = await learningDb
      .select({ courseId: learningModules.courseId, publishedAt: learningModules.publishedAt })
      .from(learningModules)
      .where(eq(learningModules.id, id))
      .limit(1);
    if (!existing[0] || !sameCourse(existing[0].courseId, parsed.data.courseId)) {
      if (clientMode) return { ok: false, error: "Module not found for this course." };
      redirect("/admin?error=denied");
    }
    existingPublishedAt = existing[0].publishedAt;
  }

  const values = {
    courseId: parsed.data.courseId,
    title: parsed.data.title,
    slug: parsed.data.slug,
    summary: parsed.data.summary,
    lessonContent: parsed.data.lessonContent,
    learningObjectives: parsed.data.learningObjectives,
    estimatedMinutes: parsed.data.estimatedMinutes,
    status: parsed.data.status,
    videoUrl: video.videoUrl,
    videoProvider: video.videoProvider,
    videoScript: parsed.data.videoScript,
    keyConcepts: parsed.data.keyConcepts,
    practicalExample: parsed.data.practicalExample,
    caseStudy: parsed.data.caseStudy,
    keyTakeaways: parsed.data.keyTakeaways,
    prerequisites: parsed.data.prerequisites,
    glossary: parsed.data.glossary,
    cybersecurityAngle: parsed.data.cybersecurityAngle,
    dosAndDonts: parsed.data.dosAndDonts,
    practicalChecklist: parsed.data.practicalChecklist,
    organisationAction: parsed.data.organisationAction,
    moduleSummary: parsed.data.moduleSummary,
    updatedAt: new Date(),
    publishedAt:
      parsed.data.status === "published" ? existingPublishedAt ?? new Date() : null,
  };
  let savedModuleId = id;
  try {
    if (id) {
      await learningDb
        .update(learningModules)
        .set(values)
        .where(and(eq(learningModules.id, id), eq(learningModules.courseId, parsed.data.courseId)));
      await writeAudit(actor.id, "module.update", "module", id, parsed.data.courseId);
    } else {
      const inserted = await learningDb
        .insert(learningModules)
        .values({ ...values, moduleNumber: Number(numberRow[0]?.value ?? 0) + 1, sortOrder: nextOrder })
        .returning({ id: learningModules.id });
      savedModuleId = inserted[0].id;
      await writeAudit(actor.id, "module.create", "module", savedModuleId, parsed.data.courseId);
    }
  } catch (error) {
    console.error("saveModule failed", error);
    if (clientMode) return { ok: false, error: "Could not save the module. Try again." };
    redirect(studioPath(parsed.data.courseId, "error=save"));
  }
  const publishedModules = await learningDb
    .select({ value: sql<number>`count(*)` })
    .from(learningModules)
    .where(and(eq(learningModules.courseId, parsed.data.courseId), eq(learningModules.status, "published")));
  const moduleCount = Number(publishedModules[0]?.value ?? 0);
  await learningDb
    .update(learningCourses)
    .set({
      examQuestionCount: moduleCount > 0 ? moduleCount * 2 : 60,
      examPassPercent: 50,
      passPercent: 50,
      updatedAt: new Date(),
    })
    .where(eq(learningCourses.id, parsed.data.courseId));
  revalidatePath(`/admin/courses/${parsed.data.courseId}`);
  revalidatePath("/admin");
  await revalidateLearnerCourse(parsed.data.courseId);
  if (clientMode) {
    return {
      ok: true,
      message: id ? "Module saved successfully." : "Module created successfully.",
      moduleId: savedModuleId,
    };
  }
  redirect(studioPath(parsed.data.courseId, `saved=1&module=${savedModuleId}`));
}

export async function reorderModules(courseId: string, orderedIds: string[]) {
  const actor = await requireSuperAdmin();
  if (!actor) return { ok: false as const, error: "Denied" };
  if (!courseId || orderedIds.length === 0) return { ok: false as const, error: "Invalid order" };
  const rows = await learningDb
    .select({ id: learningModules.id, courseId: learningModules.courseId })
    .from(learningModules)
    .where(eq(learningModules.courseId, courseId));
  if (rows.length !== orderedIds.length || rows.some((row) => !orderedIds.includes(row.id))) {
    return { ok: false as const, error: "Module list mismatch" };
  }
  try {
    await learningDb.transaction(async (tx) => {
      await writeModuleOrder(tx, courseId, orderedIds);
    });
  } catch {
    return { ok: false as const, error: "Could not save module order." };
  }
  await writeAudit(actor.id, "module.reorder", "course", courseId, courseId);
  revalidatePath(`/admin/courses/${courseId}`);
  await revalidateLearnerCourse(courseId);
  return { ok: true as const };
}

export async function moveModule(formData: FormData) {
  const actor = await requireSuperAdmin();
  if (!actor) return;
  const id = String(formData.get("id") || "");
  const courseId = String(formData.get("courseId") || "");
  const direction = formData.get("direction") === "up" ? -1 : 1;
  const rows = await learningDb
    .select({ id: learningModules.id, sortOrder: learningModules.sortOrder, courseId: learningModules.courseId })
    .from(learningModules)
    .where(eq(learningModules.courseId, courseId))
    .orderBy(asc(learningModules.sortOrder));
  const index = rows.findIndex((row) => row.id === id);
  const swap = rows[index + direction];
  if (index < 0 || !swap || !sameCourse(rows[index].courseId, courseId)) return;
  const ordered = rows.map((row) => row.id);
  const next = [...ordered];
  const target = index + direction;
  [next[index], next[target]] = [next[target], next[index]];
  await reorderModules(courseId, next);
}

export async function unpublishModule(formData: FormData) {
  const actor = await requireSuperAdmin();
  if (!actor) return;
  const id = String(formData.get("id") || "");
  const courseId = String(formData.get("courseId") || "");
  const existing = await learningDb
    .select({ id: learningModules.id, courseId: learningModules.courseId })
    .from(learningModules)
    .where(and(eq(learningModules.id, id), eq(learningModules.courseId, courseId)))
    .limit(1);
  if (!existing[0] || !sameCourse(existing[0].courseId, courseId)) redirect("/admin?error=denied");
  await learningDb
    .update(learningModules)
    .set({ status: "draft", updatedAt: new Date() })
    .where(and(eq(learningModules.id, id), eq(learningModules.courseId, courseId)));
  await writeAudit(actor.id, "module.unpublish", "module", id, courseId);
  revalidatePath(`/admin/courses/${courseId}`);
  await revalidateLearnerCourse(courseId);
  redirect(studioPath(courseId, `saved=1&module=${id}&tab=module`));
}

export async function deleteModule(formData: FormData) {
  const actor = await requireSuperAdmin();
  if (!actor) redirect("/admin?error=denied");
  const id = String(formData.get("id") || "");
  const courseId = String(formData.get("courseId") || "");
  const existing = await learningDb
    .select({ id: learningModules.id, courseId: learningModules.courseId })
    .from(learningModules)
    .where(and(eq(learningModules.id, id), eq(learningModules.courseId, courseId)))
    .limit(1);
  if (!existing[0] || !sameCourse(existing[0].courseId, courseId)) redirect("/admin?error=denied");

  await learningDb.transaction(async (tx) => {
    await tx.delete(learningModules).where(and(eq(learningModules.id, id), eq(learningModules.courseId, courseId)));
    const remaining = await tx
      .select({ id: learningModules.id })
      .from(learningModules)
      .where(eq(learningModules.courseId, courseId))
      .orderBy(asc(learningModules.sortOrder), asc(learningModules.moduleNumber));
    await writeModuleOrder(
      tx,
      courseId,
      remaining.map((row) => row.id),
    );
  });

  await writeAudit(actor.id, "module.delete", "module", id, courseId);
  revalidatePath(`/admin/courses/${courseId}`);
  await revalidateLearnerCourse(courseId);
  redirect(studioPath(courseId, "saved=1&tab=module"));
}

export async function saveQuestion(formData: FormData): Promise<void | StudioSaveResult> {
  const clientMode = isClientSave(formData);
  const actor = await requireSuperAdmin();
  if (!actor) {
    if (clientMode) return { ok: false, error: "You do not have access to save." };
    redirect("/admin?error=denied");
  }
  const courseId = String(formData.get("courseId") || "");
  const labels = formData.getAll("choice").map(String);
  const correct = new Set(formData.getAll("correct").map(String));
  const parsed = questionInput.safeParse({
    courseId,
    moduleId: formData.get("moduleId"),
    questionType: formData.get("questionType"),
    prompt: formData.get("prompt"),
    explanation: formData.get("explanation") || "",
    points: 1,
    difficulty: formData.get("difficulty") || "core",
    choices: labels.filter(Boolean).map((label, index) => ({ label, correct: correct.has(String(index)) })),
  });
  if (!parsed.success) {
    if (clientMode) return { ok: false, error: "Check the question form fields." };
    redirect(studioPath(courseId, "error=form"));
  }
  if (!questionIsValid(parsed.data)) {
    if (clientMode) return { ok: false, error: "Mark the correct choice(s) for this question type." };
    redirect(studioPath(courseId, "error=question"));
  }
  const parentModule = await learningDb
    .select({ courseId: learningModules.courseId })
    .from(learningModules)
    .where(eq(learningModules.id, parsed.data.moduleId))
    .limit(1);
  if (!parentModule[0] || !sameCourse(parentModule[0].courseId, parsed.data.courseId)) {
    if (clientMode) return { ok: false, error: "Module not found for this course." };
    redirect("/admin?error=denied");
  }
  const id = String(formData.get("id") || "");
  if (!id) {
    const countRows = await learningDb
      .select({ value: count() })
      .from(learningQuestions)
      .where(
        and(
          eq(learningQuestions.moduleId, parsed.data.moduleId),
          eq(learningQuestions.bank, "lesson"),
        ),
      );
    if (Number(countRows[0]?.value ?? 0) >= 15) {
      if (clientMode) return { ok: false, error: "Module quiz bank is limited to 15 questions." };
      redirect(studioPath(courseId, `error=form&detail=${encodeURIComponent("module bank max 15")}&module=${parsed.data.moduleId}&tab=quiz`));
    }
  }
  if (id) {
    const existing = await learningDb
      .select({ courseId: learningQuestions.courseId, moduleId: learningQuestions.moduleId })
      .from(learningQuestions)
      .where(eq(learningQuestions.id, id))
      .limit(1);
    if (!existing[0] || !sameCourse(existing[0].courseId, parsed.data.courseId)) {
      if (clientMode) return { ok: false, error: "Question not found for this course." };
      redirect("/admin?error=denied");
    }
  }
  let savedQuestionId = id;
  try {
    savedQuestionId = await learningDb.transaction(async (tx) => {
      if (id) {
        await tx
          .update(learningQuestions)
          .set({
            moduleId: parsed.data.moduleId,
            questionType: parsed.data.questionType,
            prompt: parsed.data.prompt,
            explanation: parsed.data.explanation,
            points: parsed.data.points,
            difficulty: parsed.data.difficulty,
            updatedAt: new Date(),
          })
          .where(eq(learningQuestions.id, id));
        await tx.delete(learningQuestionOptions).where(eq(learningQuestionOptions.questionId, id));
        await tx.insert(learningQuestionOptions).values(
          parsed.data.choices.map((choice, index) => ({
            questionId: id,
            label: choice.label,
            isCorrect: choice.correct,
            sortOrder: index + 1,
          })),
        );
        return id;
      }
      const key = `q-${Date.now().toString(36)}`;
      const orderRow = await tx
        .select({ value: sql<number>`coalesce(max(${learningQuestions.sortOrder}), 0)` })
        .from(learningQuestions)
        .where(eq(learningQuestions.moduleId, parsed.data.moduleId));
      const inserted = await tx
        .insert(learningQuestions)
        .values({
          courseId: parsed.data.courseId,
          moduleId: parsed.data.moduleId,
          questionKey: key,
          bank: "lesson",
          questionType: parsed.data.questionType,
          prompt: parsed.data.prompt,
          explanation: parsed.data.explanation,
          points: parsed.data.points,
          difficulty: parsed.data.difficulty,
          sortOrder: Number(orderRow[0]?.value ?? 0) + 1,
        })
        .returning({ id: learningQuestions.id });
      await tx.insert(learningQuestionOptions).values(
        parsed.data.choices.map((choice, index) => ({
          questionId: inserted[0].id,
          label: choice.label,
          isCorrect: choice.correct,
          sortOrder: index + 1,
        })),
      );
      return inserted[0].id;
    });
    await writeAudit(actor.id, id ? "question.update" : "question.create", "question", savedQuestionId, parsed.data.courseId);
  } catch {
    if (clientMode) return { ok: false, error: "Could not save the question. Try again." };
    redirect(studioPath(courseId, "error=save"));
  }
  revalidatePath(`/admin/courses/${parsed.data.courseId}`);
  await revalidateLearnerCourse(parsed.data.courseId);
  if (clientMode) {
    return {
      ok: true,
      message: id ? "Question updated successfully." : "Question added successfully.",
      moduleId: parsed.data.moduleId,
    };
  }
  redirect(studioPath(parsed.data.courseId, `saved=1&module=${parsed.data.moduleId}&tab=quiz`));
}

export async function deleteQuestion(formData: FormData) {
  const actor = await requireSuperAdmin();
  if (!actor) redirect("/admin?error=denied");
  const id = String(formData.get("id") || "");
  const courseId = String(formData.get("courseId") || "");
  const moduleId = String(formData.get("moduleId") || "");
  const existing = await learningDb
    .select({ courseId: learningQuestions.courseId })
    .from(learningQuestions)
    .where(eq(learningQuestions.id, id))
    .limit(1);
  if (!existing[0] || !sameCourse(existing[0].courseId, courseId)) redirect("/admin?error=denied");
  await learningDb.delete(learningQuestions).where(eq(learningQuestions.id, id));
  await writeAudit(actor.id, "question.delete", "question", id, courseId);
  revalidatePath(`/admin/courses/${courseId}`);
  await revalidateLearnerCourse(courseId);
  redirect(studioPath(courseId, `saved=1&module=${moduleId}&tab=quiz`));
}

export async function reorderQuestions(courseId: string, moduleId: string, orderedIds: string[]) {
  const actor = await requireSuperAdmin();
  if (!actor) return { ok: false as const, error: "Denied" };
  const moduleRow = await learningDb
    .select({ courseId: learningModules.courseId })
    .from(learningModules)
    .where(eq(learningModules.id, moduleId))
    .limit(1);
  if (!moduleRow[0] || !sameCourse(moduleRow[0].courseId, courseId)) return { ok: false as const, error: "Denied" };
  const rows = await learningDb
    .select({ id: learningQuestions.id })
    .from(learningQuestions)
    .where(and(eq(learningQuestions.moduleId, moduleId), eq(learningQuestions.courseId, courseId)));
  if (rows.length !== orderedIds.length || rows.some((row) => !orderedIds.includes(row.id))) {
    return { ok: false as const, error: "Question list mismatch" };
  }
  await learningDb.transaction(async (tx) => {
    for (let index = 0; index < orderedIds.length; index += 1) {
      await tx
        .update(learningQuestions)
        .set({ sortOrder: index + 1, updatedAt: new Date() })
        .where(and(eq(learningQuestions.id, orderedIds[index]), eq(learningQuestions.moduleId, moduleId)));
    }
  });
  await writeAudit(actor.id, "question.reorder", "module", moduleId, courseId);
  revalidatePath(`/admin/courses/${courseId}`);
  await revalidateLearnerCourse(courseId);
  return { ok: true as const };
}

export async function listAdminCourses(query: string, status: string) {
  const actor = await requireSuperAdmin();
  if (!actor) return [];
  const filters = [];
  if (query) filters.push(ilike(learningCourses.title, `%${query.replace(/[%_]/g, "")}%`));
  if (status === "draft" || status === "published" || status === "archived") filters.push(eq(learningCourses.status, status));
  return learningDb
    .select({
      id: learningCourses.id,
      title: learningCourses.title,
      slug: learningCourses.slug,
      status: learningCourses.status,
      displayOrder: learningCourses.displayOrder,
    })
    .from(learningCourses)
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(asc(learningCourses.displayOrder), asc(learningCourses.title));
}

export async function adminCounts() {
  const actor = await requireSuperAdmin();
  if (!actor) return null;
  const [courses, modules, questions, published, draft] = await Promise.all([
    learningDb.select({ value: count() }).from(learningCourses),
    learningDb.select({ value: count() }).from(learningModules),
    learningDb.select({ value: count() }).from(learningQuestions),
    learningDb.select({ value: count() }).from(learningCourses).where(eq(learningCourses.status, "published")),
    learningDb.select({ value: count() }).from(learningCourses).where(ne(learningCourses.status, "published")),
  ]);
  return {
    courses: Number(courses[0]?.value ?? 0),
    modules: Number(modules[0]?.value ?? 0),
    questions: Number(questions[0]?.value ?? 0),
    published: Number(published[0]?.value ?? 0),
    draft: Number(draft[0]?.value ?? 0),
  };
}
