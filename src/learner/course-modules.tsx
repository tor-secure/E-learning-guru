"use client";

import { useState } from "react";

export type CourseModuleView = {
  id: string;
  moduleNumber: number;
  title: string;
  summary: string;
  estimatedMinutes: number;
  objectives: string[];
  lessonContent: string;
  takeaways: string[];
  completed: boolean;
};

export function CourseModules({ modules }: { modules: CourseModuleView[] }) {
  const [openId, setOpenId] = useState<string | null>(modules[0]?.id ?? null);

  return (
    <div className="flex flex-col gap-2">
      {modules.map((module) => {
        const open = openId === module.id;
        return (
          <article key={module.id} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#e4eef3]">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpenId(open ? null : module.id)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <span className="min-w-0">
                <span className="mr-2 text-xs font-bold text-[#0e9b8d]">{module.moduleNumber}</span>
                <span className="font-extrabold">{module.title}</span>
                <span className="mt-1 block text-xs text-[#5c6f80]">
                  {module.estimatedMinutes} min · {module.completed ? "Completed" : "Not completed"}
                </span>
              </span>
              <span
                className={`text-[#5c6f80] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${open ? "rotate-180" : ""}`}
                aria-hidden
              >
                ▾
              </span>
            </button>
            <div className={`smooth-dropdown ${open ? "is-open" : ""}`}>
              <div className="smooth-dropdown-panel">
                <div className="space-y-3 border-t border-[#e4eef3] px-4 py-4 text-sm leading-6 text-[#3e5870]">
                  <p>{module.summary}</p>
                  {module.objectives.length > 0 ? (
                    <div>
                      <p className="text-xs font-bold tracking-[0.12em] text-[#14b8a6]">OBJECTIVES</p>
                      <ul className="mt-1 list-disc pl-5">
                        {module.objectives.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {module.lessonContent ? <p className="whitespace-pre-wrap">{module.lessonContent}</p> : null}
                  {module.takeaways.length > 0 ? (
                    <div>
                      <p className="text-xs font-bold tracking-[0.12em] text-[#14b8a6]">TAKEAWAYS</p>
                      <ul className="mt-1 list-disc pl-5">
                        {module.takeaways.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
