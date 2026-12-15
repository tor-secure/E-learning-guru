import Link from "next/link";
import { asc, eq, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CourseStudio } from "@/src/admin/course-studio";
import { requireSuperAdmin } from "@/src/admin/guard";
import type { StudioFlash, StudioModule, StudioQuestion } from "@/src/admin/studio-types";
import { SiteHeader } from "@/src/components/site-header";
import { learningDb } from "@/src/db/learning/client";
import {
  learningCourses,
  learningModules,
  learningQuestionOptions,
  learningQuestions,
} from "@/src/db/learning/schema";

export default function AdminCoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<p className="p-8 text-sm">Loading course studio…</p>}>
      <Editor params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Editor({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Auth is enforced by app/admin/layout.tsx (Super Admin grant only).
  await requireSuperAdmin();
  const { id } = await params;
  const query = await searchParams;
  const courses = await learningDb.select().from(learningCourses).where(eq(learningCourses.id, id)).limit(1);
  const course = courses[0];
  if (!course) notFound();

  const modules = await learningDb
    .select()
    .from(learningModules)
    .where(eq(learningModules.courseId, id))
    .orderBy(asc(learningModules.sortOrder));

  const questionRows = await learningDb
    .select()
    .from(learningQuestions)
    .where(eq(learningQuestions.courseId, id))
    .orderBy(asc(learningQuestions.sortOrder));

  const questionIds = questionRows.map((row) => row.id);
  const optionRows =
    questionIds.length === 0
      ? []
      : await learningDb
          .select()
          .from(learningQuestionOptions)
          .where(inArray(learningQuestionOptions.questionId, questionIds))
          .orderBy(asc(learningQuestionOptions.sortOrder));

  const optionsByQuestion = new Map<string, typeof optionRows>();
  for (const option of optionRows) {
    const list = optionsByQuestion.get(option.questionId) ?? [];
    list.push(option);
    optionsByQuestion.set(option.questionId, list);
  }

  const studioModules: StudioModule[] = modules.map((module) => ({
    id: module.id,
    moduleNumber: module.moduleNumber,
    slug: module.slug,
    title: module.title,
    summary: module.summary,
    lessonContent: module.lessonContent ?? "",
    learningObjectives: module.learningObjectives ?? [],
    keyConcepts: module.keyConcepts ?? [],
    practicalExample: module.practicalExample ?? "",
    caseStudy: module.caseStudy ?? "",
    keyTakeaways: module.keyTakeaways ?? [],
    prerequisites: module.prerequisites ?? "",
    glossary: module.glossary ?? "",
    cybersecurityAngle: module.cybersecurityAngle ?? "",
    dosAndDonts: module.dosAndDonts ?? "",
    practicalChecklist: module.practicalChecklist ?? [],
    organisationAction: module.organisationAction ?? "",
    moduleSummary: module.moduleSummary ?? "",
    estimatedMinutes: module.estimatedMinutes,
    status: module.status,
    sortOrder: module.sortOrder,
    videoProvider: module.videoProvider,
    videoUrl: module.videoUrl,
    videoScript: module.videoScript ?? "",
  }));

  const studioQuestions: StudioQuestion[] = questionRows.map((question) => ({
    id: question.id,
    moduleId: question.moduleId,
    questionType: question.questionType,
    prompt: question.prompt,
    explanation: question.explanation,
    points: question.points,
    difficulty: question.difficulty,
    sortOrder: question.sortOrder,
    options: (optionsByQuestion.get(question.id) ?? []).map((option) => ({
      id: option.id,
      label: option.label,
      isCorrect: option.isCorrect,
      sortOrder: option.sortOrder,
    })),
  }));

  const flash: StudioFlash = {
    saved: String(query.saved ?? "") === "1",
    error: typeof query.error === "string" ? query.error : undefined,
    errorDetail: typeof query.detail === "string" ? query.detail : undefined,
    initialModuleId: typeof query.module === "string" ? query.module : null,
    initialTab:
      query.tab === "quiz" || query.tab === "module" || query.tab === "course"
        ? query.tab
        : typeof query.module === "string"
          ? "module"
          : "course",
  };

  return (
    <div className="min-h-dvh bg-[#f7fffe] text-[#10253f]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1200px] px-4 py-8">
        <Link href="/admin" className="text-sm font-semibold text-[#0e9b8d]">
          Back to courses
        </Link>
        <h1 className="mt-3 text-3xl font-extrabold">Course Content Studio</h1>
        <p className="mt-1 text-sm text-[#5c6f80]">
          Edit course details, the 15 module sections, and the knowledge-check question bank. Drag modules to reorder them.
        </p>
        <p className="mt-1 text-base font-semibold text-[#16324f]">{course.title}</p>
        <div className="mt-8">
          <CourseStudio
            course={{
              id: course.id,
              title: course.title,
              slug: course.slug,
              description: course.description,
              disclaimer: course.disclaimer,
              instructor: course.instructor,
              difficulty: course.difficulty,
              category: course.category ?? "",
              thumbnailUrl: course.thumbnailUrl ?? "",
              outcomes: course.outcomes ?? [],
              prerequisites: course.prerequisites ?? "",
              status: course.status,
              displayOrder: course.displayOrder,
              estimatedMinutes: course.estimatedMinutes,
            }}
            modules={studioModules}
            questions={studioQuestions}
            flash={flash}
          />
        </div>
      </main>
    </div>
  );
}
