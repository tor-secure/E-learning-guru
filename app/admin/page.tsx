import Link from "next/link";
import { Suspense } from "react";

import { adminCounts, listAdminCourses, saveCourse } from "@/src/admin/actions";
import { CourseDangerActions } from "@/src/admin/course-danger-actions";
import { requireSuperAdmin } from "@/src/admin/guard";
import { SiteHeader } from "@/src/components/site-header";

export default function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; error?: string }>;
}) {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-[#5c6f80]">Loading admin…</p>}>
      <AdminHome searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminHome({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; error?: string }> }) {
  // Auth is enforced by app/admin/layout.tsx (Super Admin grant only).
  await requireSuperAdmin();
  const { q = "", status = "", error = "" } = await searchParams;
  let counts = null;
  let courses: Awaited<ReturnType<typeof listAdminCourses>> = [];
  let setup = "";
  try {
    [counts, courses] = await Promise.all([adminCounts(), listAdminCourses(q, status)]);
  } catch {
    setup = "Admin tables are not available yet. Review and apply drizzle/0004_admin.sql before using this panel.";
  }
  return (
    <div className="min-h-dvh bg-[#f7fffe] text-[#10253f]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1100px] px-4 py-8">
        <h1 className="text-3xl font-extrabold">Super Admin</h1>
        {error ? <p className="mt-4 text-sm text-[#b42318]" role="alert">That change was not saved. Check the fields and try again.</p> : null}
        {setup ? <p className="mt-6 text-sm text-[#b42318]" role="alert">{setup}</p> : null}
        {counts ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Stat label="Courses" value={counts.courses} />
            <Stat label="Lessons" value={counts.modules} />
            <Stat label="Questions" value={counts.questions} />
            <Stat label="Published" value={counts.published} />
            <Stat label="Draft or archived" value={counts.draft} />
          </div>
        ) : null}
        <form className="mt-6 flex flex-wrap gap-2" action="/admin">
          <label className="text-sm font-semibold">
            Search
            <input name="q" defaultValue={q} className="mt-1 block h-10 border border-[#d7e4ec] px-3" />
          </label>
          <label className="text-sm font-semibold">
            Status
            <select name="status" defaultValue={status} className="mt-1 block h-10 border border-[#d7e4ec] px-3">
              <option value="">All</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </label>
          <button className="mt-6 h-10 bg-[#14c4b0] px-4 text-sm font-semibold text-white" type="submit">Filter</button>
        </form>
        <ul className="mt-6 flex flex-col gap-2">
          {courses.length === 0 ? <li className="text-sm text-[#5c6f80]">No courses match.</li> : null}
          {courses.map((course) => (
            <li key={course.id} className="flex flex-wrap items-center justify-between gap-3 border border-[#e4eef3] bg-white px-4 py-3">
              <div>
                <Link href={`/admin/courses/${course.id}`} className="font-extrabold hover:text-[#0e9b8d]">{course.title}</Link>
                <p className="text-xs text-[#5c6f80]">{course.slug} · {course.status}</p>
              </div>
              <CourseDangerActions id={course.id} title={course.title} />
            </li>
          ))}
        </ul>
        <CourseForm />
      </main>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="border border-[#e4eef3] bg-white p-4">
      <p className="text-xs font-bold text-[#0e9b8d]">{label}</p>
      <p className="mt-1 text-2xl font-extrabold">{value}</p>
    </div>
  );
}

function CourseForm() {
  return (
    <form action={saveCourse as (formData: FormData) => Promise<void>} className="mt-10 grid gap-3 border border-[#e4eef3] bg-white p-4">
      <h2 className="text-xl font-extrabold">New course</h2>
      <Field name="title" label="Title" />
      <Field name="slug" label="Slug" />
      <Field name="description" label="Description" />
      <Field name="instructor" label="Instructor" />
      <Field name="difficulty" label="Difficulty" />
      <Field name="category" label="Category" />
      <Field name="thumbnailUrl" label="Thumbnail URL" />
      <Field name="outcomes" label="Outcomes (one per line)" />
      <Field name="prerequisites" label="Prerequisites" />
      <Field name="estimatedMinutes" label="Estimated minutes" type="number" />
      <Field name="displayOrder" label="Display order" type="number" />
      <label className="text-sm font-semibold">Status
        <select name="status" className="mt-1 block h-10 w-full border border-[#d7e4ec] px-3" defaultValue="draft">
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </label>
      <button className="h-10 bg-[#10253f] text-sm font-semibold text-white" type="submit">Create course</button>
    </form>
  );
}

function Field({ name, label, type = "text" }: { name: string; label: string; type?: string }) {
  const multiline = name === "description" || name === "outcomes" || name === "prerequisites";
  return (
    <label className="text-sm font-semibold">
      {label}
      {multiline ? (
        <textarea name={name} className="mt-1 block w-full border border-[#d7e4ec] px-3 py-2" rows={3} />
      ) : (
        <input name={name} type={type} className="mt-1 block h-10 w-full border border-[#d7e4ec] px-3" />
      )}
    </label>
  );
}
