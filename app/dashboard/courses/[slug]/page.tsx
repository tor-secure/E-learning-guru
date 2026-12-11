import { and, asc, desc, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { learnerSessionAllowed } from "@/src/auth/access";
import { auth } from "@/src/auth/auth";
import { learningDb } from "@/src/db/learning/client";
import {
  learningCertificates,
  learningCourses,
  learningEnrollments,
  learningExamAttempts,
  learningLearners,
  learningLessonCompletions,
  learningModules,
  learningQuizAttempts,
} from "@/src/db/learning/schema";
import { LearningDesk, type DeskPart } from "@/src/learner/learning-desk";
import { courseProgress } from "@/src/learner/progress";

const covers: Record<string, string> = {
  "dpdp-act-2023": "/courses/dpdp-act.jpg",
  "certified-dpo": "/courses/dpdp-for-dpo.jpg",
};

export default function CourseDashboardPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<CourseDeskSkeleton />}>
      <CourseDashboard params={params} />
    </Suspense>
  );
}

function CourseDeskSkeleton() {
  return (
    <div className="min-h-dvh bg-[#f3f7f6] lg:grid lg:grid-cols-[260px_1fr_300px]">
      <div className="hidden border-r border-[#e4eeea] bg-white lg:block" />
      <main className="space-y-4 px-4 py-6 sm:px-6">
        <div className="h-52 animate-pulse rounded-[28px] bg-white ring-1 ring-[#e4eeea]" />
        <div className="grid gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="h-20 animate-pulse rounded-2xl bg-white ring-1 ring-[#e4eeea]" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-3xl bg-white ring-1 ring-[#e4eeea]" />
      </main>
      <div className="hidden space-y-4 px-4 py-6 lg:block">
        <div className="h-44 animate-pulse rounded-3xl bg-[#16324f]/15" />
        <div className="h-36 animate-pulse rounded-3xl bg-[#f8f1dc]" />
      </div>
    </div>
  );
}

async function CourseDashboard({ params }: { params: Promise<{ slug: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!learnerSessionAllowed(session) || !session?.user?.email) redirect("/sign-in");
  const { slug } = await params;
  const email = session.user.email.trim().toLowerCase();

  const courses = await learningDb
    .select({
      id: learningCourses.id,
      slug: learningCourses.slug,
      title: learningCourses.title,
      description: learningCourses.description,
      instructor: learningCourses.instructor,
      difficulty: learningCourses.difficulty,
      estimatedMinutes: learningCourses.estimatedMinutes,
      thumbnailUrl: learningCourses.thumbnailUrl,
      outcomes: learningCourses.outcomes,
      examQuestionCount: learningCourses.examQuestionCount,
      examPassPercent: learningCourses.examPassPercent,
      published: learningCourses.published,
      status: learningCourses.status,
    })
    .from(learningCourses)
    .where(eq(learningCourses.slug, slug))
    .limit(1);
  const course = courses[0];
  if (!course || !course.published || course.status === "draft" || course.status === "archived") notFound();

  const modules = await learningDb
    .select({
      id: learningModules.id,
      moduleNumber: learningModules.moduleNumber,
      title: learningModules.title,
      summary: learningModules.summary,
      estimatedMinutes: learningModules.estimatedMinutes,
      objectives: learningModules.learningObjectives,
      lessonContent: learningModules.lessonContent,
      keyConcepts: learningModules.keyConcepts,
      practicalExample: learningModules.practicalExample,
      caseStudy: learningModules.caseStudy,
      takeaways: learningModules.keyTakeaways,
      prerequisites: learningModules.prerequisites,
      glossary: learningModules.glossary,
      cybersecurityAngle: learningModules.cybersecurityAngle,
      dosAndDonts: learningModules.dosAndDonts,
      practicalChecklist: learningModules.practicalChecklist,
      organisationAction: learningModules.organisationAction,
      moduleSummary: learningModules.moduleSummary,
      videoUrl: learningModules.videoUrl,
      videoProvider: learningModules.videoProvider,
      videoScript: learningModules.videoScript,
    })
    .from(learningModules)
    .where(and(eq(learningModules.courseId, course.id), eq(learningModules.status, "published")))
    .orderBy(asc(learningModules.sortOrder), asc(learningModules.moduleNumber));

  const learners = await learningDb
    .select({ id: learningLearners.id })
    .from(learningLearners)
    .where(sql`lower(${learningLearners.email}) = ${email}`)
    .limit(1);
  const enrollment = learners[0]
    ? (
        await learningDb
          .select({ id: learningEnrollments.id, completedAt: learningEnrollments.completedAt })
          .from(learningEnrollments)
          .where(and(eq(learningEnrollments.learnerId, learners[0].id), eq(learningEnrollments.courseId, course.id)))
          .limit(1)
      )[0]
    : undefined;
  const doneIds = new Set<string>();
  const quizPassedIds = new Set<string>();
  const quizPercentByModule = new Map<string, number>();
  if (enrollment) {
    const rows = await learningDb
      .select({ moduleId: learningLessonCompletions.moduleId })
      .from(learningLessonCompletions)
      .where(eq(learningLessonCompletions.enrollmentId, enrollment.id));
    for (const row of rows) doneIds.add(row.moduleId);

    const quizRows = await learningDb
      .select({
        moduleId: learningQuizAttempts.moduleId,
        passed: learningQuizAttempts.passed,
        percentage: learningQuizAttempts.percentage,
        startedAt: learningQuizAttempts.startedAt,
      })
      .from(learningQuizAttempts)
      .where(eq(learningQuizAttempts.enrollmentId, enrollment.id))
      .orderBy(desc(learningQuizAttempts.startedAt));
    for (const row of quizRows) {
      if (!quizPercentByModule.has(row.moduleId) && row.percentage != null) {
        quizPercentByModule.set(row.moduleId, row.percentage);
      }
      if (row.passed) quizPassedIds.add(row.moduleId);
    }
  }
  const progress = courseProgress({
    completedPublished: modules.filter((module) => doneIds.has(module.id)).length,
    totalPublished: modules.length,
    courseCompletedAt: enrollment?.completedAt ?? null,
  });
  let examStatus = progress.percent >= 100 ? "Ready" : "Locked";
  let certificateStatus = "Locked";
  let certificateCode: string | null = null;
  if (enrollment) {
    const exams = await learningDb
      .select({ percentage: learningExamAttempts.percentage, passed: learningExamAttempts.passed })
      .from(learningExamAttempts)
      .where(eq(learningExamAttempts.enrollmentId, enrollment.id))
      .orderBy(desc(learningExamAttempts.startedAt))
      .limit(1);
    if (exams[0]?.passed) examStatus = "Passed";
    else if (exams[0]) examStatus = exams[0].percentage == null ? "In progress" : `${exams[0].percentage}%`;
    const certificates = await learningDb
      .select({ code: learningCertificates.certificateCode })
      .from(learningCertificates)
      .where(eq(learningCertificates.enrollmentId, enrollment.id))
      .limit(1);
    if (certificates[0]) {
      certificateStatus = "Issued";
      certificateCode = certificates[0].code;
    }
  }
  const parts: DeskPart[] = [];
  for (let index = 0; index < modules.length; index += 3) {
    const slice = modules.slice(index, index + 3);
    parts.push({
      number: parts.length + 1,
      title: slice[0]?.title ?? `Part ${parts.length + 1}`,
      modules: slice.map((module) => ({
        id: module.id,
        moduleNumber: module.moduleNumber,
        title: module.title,
        summary: module.summary,
        estimatedMinutes: module.estimatedMinutes,
        objectives: module.objectives ?? [],
        lessonContent: module.lessonContent ?? "",
        keyConcepts: module.keyConcepts ?? [],
        practicalExample: module.practicalExample ?? "",
        caseStudy: module.caseStudy ?? "",
        takeaways: module.takeaways ?? [],
        prerequisites: module.prerequisites ?? "",
        glossary: module.glossary ?? "",
        cybersecurityAngle: module.cybersecurityAngle ?? "",
        dosAndDonts: module.dosAndDonts ?? "",
        practicalChecklist: module.practicalChecklist ?? [],
        organisationAction: module.organisationAction ?? "",
        moduleSummary: module.moduleSummary ?? "",
        videoUrl: module.videoUrl ?? null,
        videoProvider: module.videoProvider ?? "placeholder",
        videoScript: module.videoScript ?? "",
        completed: doneIds.has(module.id) || quizPassedIds.has(module.id),
        quizPassed: quizPassedIds.has(module.id),
        quizPercent: quizPercentByModule.get(module.id) ?? null,
      })),
    });
  }
  const image = course.thumbnailUrl || covers[course.slug] || "/courses/dpdp-act.jpg";

  return (
    <LearningDesk
      courseSlug={course.slug}
      courseTitle={course.title}
      description={course.description}
      instructor={course.instructor}
      difficulty={course.difficulty}
      estimatedMinutes={course.estimatedMinutes}
      enrolled={Boolean(enrollment)}
      image={image}
      parts={parts}
      done={progress.completed}
      total={progress.total}
      percent={progress.percent}
      examStatus={examStatus}
      examDetail={`${modules.length * 2} questions (2 random from each module) · pass mark 50%. Complete all modules to unlock.`}
      certificateStatus={certificateStatus}
      certificateCode={certificateCode}
    />
  );
}
