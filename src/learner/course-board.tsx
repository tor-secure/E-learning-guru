import Link from "next/link";

import type { DashboardCourse } from "@/src/learner/progress";

const labels: Record<DashboardCourse["state"], string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
  unavailable: "Lessons unavailable",
};

export function CourseBoard({ courses, covers = {} }: { courses: DashboardCourse[]; covers?: Record<string, string> }) {
  return (
    <ul className="mt-5 grid gap-5 md:grid-cols-2">
      {courses.map((course) => (
        <li key={course.enrollmentId}>
          <Link
            href={`/dashboard/courses/${course.slug}`}
            className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-[0_16px_40px_rgba(16,37,63,0.08)] ring-1 ring-[#e4eef3] transition hover:-translate-y-0.5 hover:shadow-[0_22px_48px_rgba(16,37,63,0.12)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e9b8d]"
          >
            <div className="relative bg-[#eef8f8]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={course.thumbnailUrl || covers[course.slug] || "/courses/dpdp-act.jpg"} alt="" className="h-44 w-full object-cover" />
              <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[#0b3d3a] shadow-sm">
                {labels[course.state]}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <h3 className="text-lg font-extrabold leading-snug">{course.title}</h3>
              <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#5c6f80]">{course.description}</p>
              <div className="mt-4 flex items-center justify-between text-xs font-semibold text-[#3e5870]">
                <span>
                  {course.completed} of {course.total} lessons
                </span>
                <span className="text-[#0e9b8d]">{course.percent}%</span>
              </div>
              <div
                className="mt-2 h-2 overflow-hidden rounded-full bg-[#e7eef2]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={course.percent}
                aria-label={`${course.title} progress`}
              >
                <div className="h-2 rounded-full bg-[linear-gradient(90deg,#14c4b0,#0e9b8d)]" style={{ width: `${course.percent}%` }} />
              </div>
              <p className="mt-4 text-sm font-semibold text-[#0e9b8d] group-hover:underline">Open modules</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
