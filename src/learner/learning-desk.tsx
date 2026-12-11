"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { enrollInCourse } from "@/src/learner/enroll";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CertificateIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  MenuIcon,
  ShieldIcon,
} from "@/src/learner/icons";
import type { DeskModule, DeskPart } from "@/src/learner/desk-types";
import { FinalExamPanel } from "@/src/learner/final-exam-panel";
import { EXAM_QUESTIONS_PER_MODULE } from "@/src/learner/exam-constants";
import { ModuleReader } from "@/src/learner/module-reader";

export type { DeskModule, DeskPart };

export function LearningDesk({
  courseSlug,
  courseTitle,
  description,
  instructor,
  difficulty,
  estimatedMinutes,
  enrolled,
  image,
  parts,
  done,
  total,
  percent,
  examStatus,
  examDetail,
  certificateStatus,
  certificateCode,
}: {
  courseSlug: string;
  courseTitle: string;
  description: string;
  instructor: string;
  difficulty: string;
  estimatedMinutes: number;
  enrolled: boolean;
  image: string;
  parts: DeskPart[];
  done: number;
  total: number;
  percent: number;
  examStatus: string;
  examDetail: string;
  certificateStatus: string;
  certificateCode: string | null;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "remaining" | "done">("all");
  const [openPart, setOpenPart] = useState(parts[0]?.number ?? 1);
  const [activeModuleId, setActiveModuleId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [actionError, setActionError] = useState("");
  const [passedOverrides, setPassedOverrides] = useState<Record<string, number>>({});
  const router = useRouter();

  const allModules = useMemo(
    () =>
      parts.flatMap((part) =>
        part.modules.map((mod) => {
          const override = passedOverrides[mod.id];
          if (override == null) return mod;
          return { ...mod, quizPassed: true, completed: true, quizPercent: override };
        }),
      ),
    [parts, passedOverrides],
  );
  const nextModule = useMemo(
    () => allModules.find((mod) => !mod.quizPassed) ?? allModules[0] ?? null,
    [allModules],
  );
  const activeModule = useMemo(
    () => allModules.find((mod) => mod.id === activeModuleId) ?? null,
    [allModules, activeModuleId],
  );
  const activeIndex = activeModule ? allModules.findIndex((mod) => mod.id === activeModule.id) : -1;

  function isModuleUnlocked(index: number) {
    if (index <= 0) return true;
    return Boolean(allModules[index - 1]?.quizPassed);
  }

  function openModule(moduleId: string) {
    const index = allModules.findIndex((mod) => mod.id === moduleId);
    if (index < 0) return;
    if (!isModuleUnlocked(index)) {
      setActionError("Pass the previous module quiz before opening this module.");
      return;
    }
    setActionError("");
    setActiveModuleId(moduleId);
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveModuleId(null);
        setMobileNavOpen(false);
        setSidebarOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filtered = useMemo(
    () =>
      parts
        .map((part) => ({
          ...part,
          modules: part.modules.filter((module) => {
            const needle = query.trim().toLowerCase();
            const matches =
              !needle || `${module.title} ${module.summary}`.toLowerCase().includes(needle);
            if (!matches) return false;
            if (filter === "done") return module.completed;
            if (filter === "remaining") return !module.completed;
            return true;
          }),
        }))
        .filter((part) => part.modules.length > 0),
    [parts, query, filter],
  );

  const sidebarInner = (isMobile: boolean) => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-[#eef3f4] pb-4">
        <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5" aria-label="E-Learning Guru home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="E-Learning Guru" className="h-14 w-auto" />
        </Link>
        <button
          type="button"
          onClick={() => (isMobile ? setMobileNavOpen(false) : setSidebarOpen(false))}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[#5c6f80] hover:bg-[#f4fbfa]"
          aria-label="Close sidebar"
        >
          <CloseIcon size={17} />
        </button>
      </div>

      <div className="mt-3 shrink-0 rounded-xl bg-[#f4fbfa] px-2.5 py-2 ring-1 ring-[#e4eeea]">
        <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
          <span className="text-[#16324f]">
            {done}/{total} lessons
          </span>
          <span className="tabular-nums text-[#0e9b8d]">{percent}%</span>
        </div>
        <div
          className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#e7eef2]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label="Course completion"
        >
          <div className="h-1 rounded-full bg-[#14c4b0] transition-all duration-500" style={{ width: `${percent}%` }} />
        </div>
        <a
          href="#exam"
          onClick={() => isMobile && setMobileNavOpen(false)}
          className="mt-1.5 block text-center text-[10px] font-bold text-[#0e9b8d] hover:underline"
        >
          {percent >= 100 ? "Final exam ready" : "Finish modules first"}
        </a>
      </div>

      <p className="mt-3 shrink-0 text-[11px] font-bold tracking-[0.16em] text-[#8aa0b0]">CURRICULUM</p>
      <div className="curriculum-scroll mt-1.5 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
        {parts.map((part) => {
          const partDone = part.modules.filter((module) => module.completed).length;
          const partTotal = part.modules.length || 1;
          const partPercent = Math.round((partDone / partTotal) * 100);
          const complete = partDone === part.modules.length && part.modules.length > 0;
          return (
            <a
              key={part.number}
              href={`#part-${part.number}`}
              onClick={() => {
                setOpenPart(part.number);
                if (isMobile) setMobileNavOpen(false);
              }}
              className={`block rounded-xl border px-2.5 py-2 transition ${
                complete
                  ? "border-[#c7ede6] bg-[#f4fbfa] hover:border-[#12c4a8]"
                  : "border-[#eef3f4] bg-white hover:border-[#12c4a8] hover:bg-[#f8fcfc]"
              }`}
            >
              <span className="flex items-start gap-2">
                <span
                  className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md text-[10px] font-extrabold ${
                    complete ? "bg-[#12c4a8] text-white" : "bg-[#eef6f7] text-[#5c6f80]"
                  }`}
                >
                  {complete ? <CheckIcon size={11} /> : part.number}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="line-clamp-2 text-xs font-bold leading-snug text-[#16324f]">{part.title}</span>
                    <span className={`shrink-0 text-[10px] font-bold tabular-nums ${complete ? "text-[#0e9b8d]" : "text-[#8aa0b0]"}`}>
                      {partDone}/{part.modules.length}
                    </span>
                  </span>
                  <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-[#e7eef2]">
                    <span
                      className={`block h-1 rounded-full transition-all duration-500 ${complete ? "bg-[#12c4a8]" : "bg-[#5ed9c8]"}`}
                      style={{ width: `${partPercent}%` }}
                    />
                  </span>
                </span>
              </span>
            </a>
          );
        })}
      </div>

      <p className="mt-3 shrink-0 text-[11px] font-bold tracking-[0.16em] text-[#8aa0b0]">FINISH</p>
      <nav className="mt-1 shrink-0 space-y-0.5 text-sm font-semibold">
        <a
          href="#exam"
          onClick={() => isMobile && setMobileNavOpen(false)}
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#3e5870] hover:bg-[#f4fbfa]"
        >
          <ShieldIcon size={16} />
          <span>Final exam</span>
        </a>
        <a
          href="#certificate"
          onClick={() => isMobile && setMobileNavOpen(false)}
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#3e5870] hover:bg-[#f4fbfa]"
        >
          <CertificateIcon size={16} />
          <span>Certificate</span>
        </a>
      </nav>

      <Link
        href="/dashboard"
        className="mt-3 inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-[#dce8ee] px-3 py-2 text-center text-xs font-semibold text-[#16324f] transition hover:border-[#12c4a8] hover:text-[#0e9b8d]"
      >
        <ArrowLeftIcon size={14} />
        <span>Back to dashboard</span>
      </Link>
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-[#f3f7f6] text-[#16324f] lg:flex-row">
      {/* Desktop Left Sidebar */}
      <div
        className={`sidebar-rail hidden shrink-0 border-r border-[#e4eeea] bg-white lg:sticky lg:top-0 lg:block lg:h-dvh ${
          sidebarOpen ? "is-open" : ""
        }`}
        aria-hidden={!sidebarOpen}
      >
        <aside className="sidebar-rail-inner overflow-y-auto px-4 py-5">{sidebarInner(false)}</aside>
      </div>

      {/* Mobile Drawer */}
      <div
        className={`fixed inset-0 z-40 lg:hidden ${mobileNavOpen ? "" : "pointer-events-none"}`}
        role="dialog"
        aria-modal={mobileNavOpen}
        aria-label="Course navigation"
        aria-hidden={!mobileNavOpen}
      >
        <button
          type="button"
          className={`mobile-sidebar-scrim absolute inset-0 bg-[#10253f]/50 ${mobileNavOpen ? "is-open" : ""}`}
          aria-label="Close course navigation"
          onClick={() => setMobileNavOpen(false)}
          tabIndex={mobileNavOpen ? 0 : -1}
        />
        <aside
          className={`mobile-sidebar-panel relative z-10 h-full w-[270px] overflow-y-auto bg-white px-4 py-5 shadow-2xl ${
            mobileNavOpen ? "is-open" : ""
          }`}
        >
          {sidebarInner(true)}
        </aside>
      </div>

      <main id="desk" className="min-w-0 flex-1 px-4 py-5 sm:px-6">
        <div
          className={`mb-4 flex items-center justify-between gap-3 transition-opacity duration-300 ${
            sidebarOpen ? "lg:pointer-events-none lg:h-0 lg:overflow-hidden lg:opacity-0" : "opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth >= 1024) setSidebarOpen(true);
              else setMobileNavOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#16324f] shadow-sm ring-1 ring-[#e4eeea]"
          >
            <MenuIcon size={15} />
            <span>Open sidebar</span>
          </button>
          <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0e9b8d] hover:underline lg:hidden">
            <ArrowLeftIcon size={13} />
            <span>Dashboard</span>
          </Link>
        </div>

        <section className="rounded-[28px] bg-[linear-gradient(180deg,#f7fffe,#e7f6f3)] p-6 ring-1 ring-[#e4eeea]">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-[#0e9b8d]">
            <span>YOUR LEARNING DESK</span>
            <span className="text-[#9cb1c0]">·</span>
            <span className="uppercase text-[#5c6f80]">{difficulty}</span>
            <span className="text-[#9cb1c0]">·</span>
            <span className="text-[#5c6f80]">{estimatedMinutes} MIN TOTAL</span>
          </div>
          <div className="mt-3 grid items-center gap-5 lg:grid-cols-[1fr_200px]">
            <div>
              <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{courseTitle}</h1>
              <p className="mt-2.5 max-w-xl text-sm leading-6 text-[#5c6f80]">{description}</p>
              <p className="mt-2 text-xs font-semibold text-[#6b7f91]">Instructor: {instructor}</p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                {enrolled ? (
                  nextModule ? (
                    <button
                      type="button"
                      onClick={() => openModule(nextModule.id)}
                      className="inline-flex items-center gap-2 rounded-full bg-[#12c4a8] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0e9b8d]"
                    >
                      {done > 0 ? `Continue Module ${nextModule.moduleNumber}` : `Start Module ${nextModule.moduleNumber}`}
                    </button>
                  ) : null
                ) : (
                  <form action={enrollInCourse}>
                    <input type="hidden" name="slug" value={courseSlug} />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-full bg-[#12c4a8] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0e9b8d]"
                    >
                      Enroll to track progress
                    </button>
                  </form>
                )}
                <a
                  href="#exam"
                  className="inline-flex rounded-full bg-[#16324f] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0c2340]"
                >
                  Final exam
                </a>
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt={courseTitle} className="h-36 w-full rounded-2xl object-cover shadow-sm ring-1 ring-white" />
          </div>
        </section>

        <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Modules done", `${done}/${total}`],
            ["Course progress", `${percent}%`],
            ["Final exam", examStatus],
            ["Certificate", certificateStatus],
          ].map(([label, value]) => (
            <li key={label} className="rounded-2xl bg-white px-4 py-3.5 ring-1 ring-[#e4eeea]">
              <p className="text-[11px] font-bold tracking-[0.12em] text-[#8aa0b0]">{label.toUpperCase()}</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-[#16324f]">{value}</p>
            </li>
          ))}
        </ul>

        {actionError ? (
          <p className="mt-4 rounded-2xl border border-[#f5c2c0] bg-[#fff5f5] px-4 py-2.5 text-xs font-semibold text-[#b42318]">
            {actionError}
          </p>
        ) : null}

        <section id="modules" className="mt-6 scroll-mt-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold tracking-[0.16em] text-[#8aa0b0]">CURRICULUM</p>
              <h2 className="text-2xl font-extrabold">Modules</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search modules…"
                className="h-10 rounded-full border border-[#d7e4ec] bg-white px-4 text-sm outline-none focus:border-[#12c4a8]"
              />
              {(
                [
                  ["all", "All"],
                  ["remaining", "Remaining"],
                  ["done", "Done"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                    filter === key
                      ? "bg-[#16324f] text-white"
                      : "bg-white text-[#5c6f80] ring-1 ring-[#d7e4ec] hover:text-[#16324f]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div key={`filter-${filter}-${query.trim()}`} className="mt-4 space-y-3 filter-fade-in">
            {filtered.map((part, partIndex) => {
              const partDone = part.modules.filter((module) => module.completed).length;
              const open = openPart === part.number || Boolean(query.trim()) || filter !== "all";
              return (
                <article
                  key={part.number}
                  id={`part-${part.number}`}
                  className="filter-item-in rounded-3xl bg-white p-4 ring-1 ring-[#e4eeea]"
                  style={{ animationDelay: `${partIndex * 0.05}s` }}
                >
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenPart(open ? 0 : part.number)}
                    className="flex w-full items-center justify-between gap-3 text-left"
                  >
                    <span>
                      <span className="text-[11px] font-bold tracking-[0.14em] text-[#8aa0b0]">PART {part.number}</span>
                      <span className="mt-0.5 block text-lg font-extrabold text-[#16324f]">{part.title}</span>
                      <span className="text-xs text-[#6b7f91]">{part.modules.length} modules</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#e8fbf7] px-3 py-1 text-xs font-semibold text-[#0e9b8d]">
                      <span>
                        {partDone}/{part.modules.length} completed
                      </span>
                      <ChevronDownIcon
                        size={14}
                        className={`transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${open ? "rotate-180" : ""}`}
                      />
                    </span>
                  </button>
                  <div className={`smooth-dropdown ${open ? "is-open" : ""}`}>
                    <div className="smooth-dropdown-panel">
                      <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {part.modules.map((rawModule, moduleIndexInPart) => {
                          const module = allModules.find((item) => item.id === rawModule.id) ?? rawModule;
                          const moduleIndex = allModules.findIndex((item) => item.id === module.id);
                          const unlocked = isModuleUnlocked(moduleIndex);
                          return (
                          <li
                            key={module.id}
                            className={`filter-item-in flex flex-col justify-between rounded-2xl p-4 ring-1 transition ${
                              module.quizPassed
                                ? "bg-[#f4fbfa] ring-[#c7ede6]"
                                : unlocked
                                  ? "bg-white ring-[#e4eeea] hover:ring-[#12c4a8]"
                                  : "bg-[#f7f9fa] ring-[#e8eef1] opacity-80"
                            }`}
                            style={{ animationDelay: `${0.06 + partIndex * 0.04 + moduleIndexInPart * 0.035}s` }}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="rounded-full bg-[#e8fbf7] px-2.5 py-0.5 text-[11px] font-bold text-[#0e9b8d]">
                                  Module {module.moduleNumber}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                                    module.quizPassed ? "text-[#0d7a4f]" : unlocked ? "text-[#7b8fa0]" : "text-[#9aa8b5]"
                                  }`}
                                >
                                  {module.quizPassed ? (
                                    <>
                                      <CheckIcon size={12} />
                                      <span>Quiz passed{module.quizPercent != null ? ` ${module.quizPercent}%` : ""}</span>
                                    </>
                                  ) : unlocked ? (
                                    `${module.estimatedMinutes} min`
                                  ) : (
                                    "Locked"
                                  )}
                                </span>
                              </div>
                              <h3 className="mt-2.5 text-sm font-extrabold leading-snug text-[#16324f]">
                                {module.title}
                              </h3>
                              <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-[#5c6f80]">
                                {module.summary}
                              </p>
                            </div>

                            <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#eef4f6] pt-3">
                              <button
                                type="button"
                                disabled={!unlocked}
                                onClick={() => openModule(module.id)}
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#0e9b8d] hover:underline disabled:cursor-not-allowed disabled:text-[#9aa8b5] disabled:no-underline"
                              >
                                <span>{unlocked ? "Open lesson" : "Pass previous quiz"}</span>
                                <ArrowRightIcon size={13} />
                              </button>
                              {enrolled ? (
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                    module.quizPassed
                                      ? "bg-[#e6f9f0] text-[#0d7a4f]"
                                      : "bg-[#fff3e0] text-[#b45309]"
                                  }`}
                                >
                                  {module.quizPassed ? "Unlocked next" : "Quiz required"}
                                </span>
                              ) : null}
                            </div>
                          </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </article>
              );
            })}
            {filtered.length === 0 ? (
              <div className="rounded-3xl bg-white p-6 text-center ring-1 ring-[#e4eeea]">
                <p className="text-sm font-semibold text-[#16324f]">No modules match that search or filter.</p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                  }}
                  className="mt-3 rounded-full bg-[#e8fbf7] px-4 py-1.5 text-xs font-semibold text-[#0e9b8d]"
                >
                  Show all modules
                </button>
              </div>
            ) : null}
          </div>
        </section>
      </main>

      <aside className="w-full space-y-4 px-4 py-5 lg:sticky lg:top-0 lg:h-dvh lg:w-[300px] lg:shrink-0 lg:overflow-auto">
        <FinalExamPanel
          courseSlug={courseSlug}
          ready={enrolled && percent >= 100}
          examStatus={examStatus}
          examDetail={examDetail}
          expectedQuestions={Math.max(total, 0) * EXAM_QUESTIONS_PER_MODULE || 60}
        />
        <section id="certificate" className="scroll-mt-6 rounded-3xl bg-[#f8f1dc] p-5 ring-1 ring-[#efe2ba]">
          <p className="text-[11px] font-bold tracking-[0.14em] text-[#8a7040]">COMPLETION SEAL</p>
          <h2 className="mt-2 text-xl font-extrabold text-[#16324f]">Certificate</h2>
          <p className="mt-2 text-sm leading-6 text-[#5c5644]">
            {certificateCode
              ? `Issued certificate code: ${certificateCode}`
              : "Awarded automatically once you complete the modules and pass the final exam."}
          </p>
          <p className="mt-3 inline-flex rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-[#8a7040]">
            {certificateStatus}
          </p>
        </section>
      </aside>

      {activeModule ? (
        <ModuleReader
          courseSlug={courseSlug}
          module={activeModule}
          totalModules={allModules.length}
          prevModule={activeIndex > 0 ? allModules[activeIndex - 1] : null}
          nextModule={activeIndex >= 0 && activeIndex < allModules.length - 1 ? allModules[activeIndex + 1] : null}
          enrolled={enrolled}
          onClose={() => setActiveModuleId(null)}
          onSelectModule={(id) => openModule(id)}
          onQuizPassed={(moduleId, percentage) => {
            setPassedOverrides((current) => ({ ...current, [moduleId]: percentage }));
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}
