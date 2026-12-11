"use client";

import { useState } from "react";

export function ModuleDropdowns({
  modules,
}: {
  modules: { id: string; moduleNumber: number; title: string; summary: string; estimatedMinutes: number }[];
}) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-2">
      {modules.map((module) => {
        const open = openId === module.id;
        return (
          <div
            key={module.id}
            className={`border border-[#e4eef3] bg-white transition-shadow duration-300 ${open ? "shadow-[0_8px_20px_rgba(16,50,70,0.06)]" : ""}`}
          >
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpenId(open ? null : module.id)}
              className="flex w-full cursor-pointer items-center justify-between gap-4 px-4 py-3 text-left font-semibold"
            >
              <span>
                <span className="mr-2 text-xs font-bold text-[#0e9b8d]">{module.moduleNumber}</span>
                {module.title}
              </span>
              <span className={`text-[#5c6f80] transition-transform duration-300 ${open ? "rotate-180" : ""}`} aria-hidden>
                ▾
              </span>
            </button>
            <div
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
            >
              <div className="overflow-hidden">
                <div className="border-t border-[#e4eef3] px-4 py-3">
                  <p className="text-sm leading-6 text-[#5c6f80]">{module.summary}</p>
                  <p className="mt-2 text-xs font-semibold text-[#3e5870]">{module.estimatedMinutes} minutes</p>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
