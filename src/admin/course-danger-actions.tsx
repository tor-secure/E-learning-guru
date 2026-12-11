"use client";

import { archiveCourse, deleteCourse } from "@/src/admin/actions";

export function CourseDangerActions({ id, title }: { id: string; title: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <form action={archiveCourse}>
        <input type="hidden" name="id" value={id} />
        <button className="text-xs font-semibold text-[#8a4b48]" type="submit">
          Archive
        </button>
      </form>
      <form
        action={deleteCourse}
        onSubmit={(event) => {
          if (!window.confirm(`Delete “${title}”? This removes modules, quizzes, and enrollments. This cannot be undone.`)) {
            event.preventDefault();
          }
        }}
      >
        <input type="hidden" name="id" value={id} />
        <button className="text-xs font-semibold text-[#b42318]" type="submit">
          Delete
        </button>
      </form>
    </div>
  );
}
