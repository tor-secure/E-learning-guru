import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { listPublishedCourses, listPublishedModules } from "@/src/db/learning/catalog";
import { ModuleDropdowns } from "@/src/components/module-dropdowns";
import { SiteHeader } from "@/src/components/site-header";
import { enrollInCourse, isEnrolled } from "@/src/learner/enroll";

const learningOutcomes: Record<string, string[]> = {
  act: [
    "Who the Digital Personal Data Protection Act 2023 applies to",
    "Consent, notice, and the purpose for which data is used",
    "Duties of a data fiduciary and a data processor",
    "Rights a person can exercise over their personal data",
    "Penalties and the role of the Data Protection Board",
  ],
  rules: [
    "How the 2025 rules put the Act into day-to-day practice",
    "What a notice must tell a data principal",
    "How consent is asked for, recorded, and withdrawn",
    "How to handle a request for access, correction, or erasure",
    "Security safeguards and what to do if data is breached",
  ],
  dpo: [
    "What a data protection officer is responsible for",
    "How to set up privacy governance in an organisation",
    "Consent, data principal rights, and vendor duties",
    "How to assess risk and respond to a breach",
    "How to run a practical compliance programme",
  ],
};

const covers: Record<string, string> = {
  act: "/courses/dpdp-act.jpg",
  dpo: "/courses/dpdp-for-dpo.jpg",
  rules: "/courses/dpdp-rules-2025.jpg",
};

export default function CoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ cover?: string }>;
}) {
  return (
    <Suspense fallback={<CourseFallback />}>
      <CourseOutline params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function CourseFallback() {
  return (
    <div className="min-h-full bg-[linear-gradient(180deg,#f7fffe_0%,#eef8f8_100%)] text-[#10253f]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1180px] px-6 py-10 text-sm text-[#5c6f80]">Loading the course…</main>
    </div>
  );
}

async function CourseOutline({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ cover?: string }>;
}) {
  const { slug } = await params;
  const { cover } = await searchParams;
  const courses = await listPublishedCourses();
  const course = courses.find((item) => item.slug === slug);
  if (!course) notFound();
  const modules = await listPublishedModules(slug);
  const image = covers[cover || ""] || (slug === "certified-dpo" ? covers.dpo : covers.act);
  const outcomes = learningOutcomes[cover || ""] || (slug === "certified-dpo" ? learningOutcomes.dpo : learningOutcomes.act);
  const enrolled = await isEnrolled(course.slug);

  return (
    <div className="min-h-full bg-[linear-gradient(180deg,#f7fffe_0%,#eef8f8_100%)] text-[#10253f]">
      <SiteHeader />
      <main className="mx-auto grid w-full max-w-[1180px] items-start gap-8 px-6 py-10 lg:grid-cols-2">
        <aside className="lg:sticky lg:top-24">
          <Image src={image} alt={course.title} width={1024} height={576} className="h-auto w-full border border-[#e4eef3]" />
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight">{course.title}</h1>
          {enrolled ? (
            <p className="mt-4 text-sm font-semibold text-[#0e9b8d]">Enrolled</p>
          ) : (
            <form action={enrollInCourse} className="mt-4">
              <input type="hidden" name="slug" value={course.slug} />
              <button type="submit" className="rounded-full bg-[#14c4b0] px-5 py-2.5 text-sm font-semibold text-white">Enroll</button>
            </form>
          )}
          <h2 className="mt-5 text-sm font-bold tracking-[0.14em] text-[#14b8a6]">WHAT YOU'LL LEARN</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {outcomes.map((item) => (
              <li key={item} className="flex gap-2 text-sm leading-6 text-[#3e5870]">
                <span className="text-[#0e9b8d]" aria-hidden>✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </aside>
        <ModuleDropdowns modules={modules} />
      </main>
    </div>
  );
}
