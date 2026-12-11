"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { signOut } from "@/src/auth/actions";
import { AnalyticsStudio } from "@/src/learner/analytics-studio";
import {
  ArrowRightIcon,
  BookOpenIcon,
  CapIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  FlameIcon,
  MenuIcon,
  PlayIcon,
  SearchIcon,
  SignOutIcon,
  SparkleIcon,
} from "@/src/learner/icons";
import type { SVGProps } from "react";
import { saveProfileDetails } from "@/src/learner/profile-actions";
import type { DashboardCourse } from "@/src/learner/progress";
import type { WeekBucket } from "@/src/learner/dashboard-data";

const covers: Record<string, string> = {
  "dpdp-act-2023": "/courses/dpdp-act.jpg",
  "certified-dpo": "/courses/dpdp-for-dpo.jpg",
};

type CourseFilter = "all" | "in_progress" | "completed";

// ─── main component ──────────────────────────────────────────────────────────
export function HomeDesk({
  first,
  greeting,
  name,
  image,
  courses,
  continueLesson,
  minutesStudied,
  weekMinutes,
  streakDays,
  completedCount,
  notice,
  noticeTone = "success",
  profile,
  failed,
  completionOverTime,
  suggested,
}: {
  first: string;
  greeting: string;
  name: string;
  image: string | null;
  courses: DashboardCourse[];
  continueLesson: {
    slug: string;
    courseTitle: string;
    lessonTitle: string;
    lessonNumber: number;
    thumbnailUrl: string | null;
  } | null;
  minutesStudied: number;
  weekMinutes: number[];
  streakDays: number;
  completedCount: number;
  notice?: string;
  noticeTone?: "success" | "error";
  profile: { email: string; phone: string; organization: string; jobTitle: string; city: string };
  failed: boolean;
  completionOverTime: WeekBucket[];
  suggested: { slug: string; title: string; description: string; thumbnailUrl: string | null }[];
}) {
  const [query, setQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState<CourseFilter>("all");
  const [activeSection, setActiveSection] = useState("analytics");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [displayName, setDisplayName] = useState(name);
  const [displayImage, setDisplayImage] = useState(image);
  const [profileDetails, setProfileDetails] = useState(profile);
  const router = useRouter();

  useEffect(() => {
    setDisplayName(name);
    setDisplayImage(image);
    setProfileDetails(profile);
  }, [name, image, profile]);

  // auto-refresh every 15s when profile modal is closed
  useEffect(() => {
    if (profileOpen) return;
    const timer = window.setInterval(() => router.refresh(), 15000);
    return () => window.clearInterval(timer);
  }, [router, profileOpen]);

  // close modals on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProfileOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // scroll-spy via IntersectionObserver
  const sectionIds = ["analytics", "overview", "courses"];
  useEffect(() => {
    const els = sectionIds.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (els.length === 0) return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        }
      },
      { threshold: 0.3 },
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  const needle = query.trim().toLowerCase();
  const visibleCourses = useMemo(
    () =>
      courses.filter((c) => {
        const matchQ =
          !needle ||
          c.title.toLowerCase().includes(needle) ||
          c.description.toLowerCase().includes(needle);
        const matchF =
          courseFilter === "all"
            ? true
            : courseFilter === "completed"
              ? c.state === "completed"
              : c.state !== "completed";
        return matchQ && matchF;
      }),
    [courses, needle, courseFilter],
  );

  const current = continueLesson
    ? courses.find((c) => c.slug === continueLesson.slug)
    : courses[0];
  const hoursValue = minutesStudied / 60;
  const hours = Number.isInteger(hoursValue) ? String(hoursValue) : hoursValue.toFixed(1);
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const weeklyTotal = weekMinutes.reduce((s, v) => s + v, 0);
  const averagePercent =
    courses.length > 0
      ? Math.round(courses.reduce((s, c) => s + c.percent, 0) / courses.length)
      : 0;
  const totalLessonsDone = courses.reduce((s, c) => s + c.completed, 0);
  const totalLessonsAll = courses.reduce((s, c) => s + c.total, 0);
  const quizCourses = courses.filter((c) => c.quizPercent != null);
  const avgQuiz =
    quizCourses.length > 0
      ? Math.round(
          quizCourses.reduce((s, c) => s + (c.quizPercent ?? 0), 0) / quizCourses.length,
        )
      : null;
  const enrolledSlugs = new Set(courses.map((c) => c.slug));
  const filteredSuggested = suggested.filter((s) => !enrolledSlugs.has(s.slug)).slice(0, 4);

  const kpiCards = [
    { label: "Enrolled Courses", value: String(courses.length), icon: "cap", color: "#3b82f6" },
    { label: "Learning Hours", value: `${hours}h`, icon: "clock", color: "#8b5cf6" },
    { label: "Completed", value: String(completedCount), icon: "check", color: "#10b981" },
    {
      label: "Avg Quiz Score",
      value: avgQuiz != null ? `${avgQuiz}%` : "—",
      icon: "sparkle",
      color: "#f59e0b",
    },
  ];

  const navItems = [
    { id: "analytics", label: "Analytics", icon: "bar" },
    { id: "overview", label: "Overview", icon: "dashboard" },
    { id: "courses", label: "My Courses", icon: "book" },
  ];

  function scrollTo(id: string) {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setMobileOpen(false);
  }

  const sidebarNav = (
    <>
      {/* logo */}
      <div className="flex items-center gap-3 px-5 py-5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#12c4a8]/20 text-[#5ed9c8] ring-1 ring-white/15">
          <CapIcon size={18} />
        </span>
        <Link
          href="/"
          className="text-[15px] font-extrabold tracking-tight text-white"
        >
          E-Learning Guru
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="ml-auto hidden h-7 w-7 place-items-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white lg:grid"
          aria-label="Collapse sidebar"
        >
          <CloseIcon size={15} />
        </button>
      </div>

      {/* nav */}
      <nav className="mt-2 flex flex-col gap-0.5 px-3" aria-label="Dashboard sections">
        {navItems.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollTo(item.id)}
              className={`relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                active
                  ? "bg-[#12c4a8]/15 text-[#12c4a8]"
                  : "text-white/65 hover:bg-white/8 hover:text-white"
              }`}
            >
              {active && (
                <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-[#12c4a8]" />
              )}
              <SidebarIcon name={item.icon} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* wave decoration */}
      <svg
        className="pointer-events-none absolute inset-x-0 bottom-24 h-32 w-full text-[#12365f]"
        viewBox="0 0 240 128"
        aria-hidden
      >
        <path fill="currentColor" d="M0 64c40 24 70 8 110 16s70 32 130 8v40H0Z" opacity="0.5" />
        <path fill="#14c4b0" d="M0 96c50 16 80-8 130 0s70 24 110 6v26H0Z" opacity="0.25" />
      </svg>

      {/* user footer */}
      <div className="mt-auto border-t border-white/10 px-3 py-3">
        <button
          type="button"
          onClick={() => setProfileOpen(true)}
          className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-white/10"
        >
          <AvatarCircle image={displayImage} name={displayName} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{displayName}</p>
            <p className="truncate text-[11px] text-white/55">
              {profileDetails.jobTitle || profileDetails.organization || profileDetails.email}
            </p>
          </div>
        </button>
        <form action={signOut} className="mt-1">
          <button
            type="submit"
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <SignOutIcon size={14} />
            Sign out
          </button>
        </form>
      </div>
    </>
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-[#f0f7f6]">
      {/* ── desktop sidebar ── */}
      <aside
        className={`relative hidden shrink-0 flex-col overflow-hidden bg-[#0c2340] text-white transition-[width] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] lg:flex ${
          sidebarOpen ? "w-64" : "w-0"
        }`}
        aria-hidden={!sidebarOpen}
      >
        <div className="flex h-full w-64 flex-col overflow-y-auto">{sidebarNav}</div>
      </aside>

      {/* ── mobile drawer ── */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${mobileOpen ? "" : "pointer-events-none"}`}
        role="dialog"
        aria-modal={mobileOpen}
        aria-label="Navigation"
        aria-hidden={!mobileOpen}
      >
        <button
          type="button"
          className={`mobile-sidebar-scrim absolute inset-0 bg-black/40 backdrop-blur-sm ${mobileOpen ? "is-open" : ""}`}
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          tabIndex={mobileOpen ? 0 : -1}
        />
        <aside
          className={`mobile-sidebar-panel relative z-10 flex h-full w-64 flex-col overflow-y-auto bg-[#0c2340] shadow-2xl ${
            mobileOpen ? "is-open" : ""
          }`}
        >
          {sidebarNav}
        </aside>
      </div>

      {/* ── right column: header + scrollable content ── */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* ── top header bar ── */}
        <header className="flex h-16 shrink-0 items-center gap-4 border-b border-[#e2edf0] bg-white px-5 shadow-sm">
          {/* hamburger / expand */}
          <button
            type="button"
            onClick={() => (window.innerWidth >= 1024 ? setSidebarOpen(true) : setMobileOpen(true))}
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[#5c6f80] transition hover:bg-[#f0f7f6] hover:text-[#16324f] lg:${sidebarOpen ? "hidden" : "grid"}`}
            aria-label="Open sidebar"
          >
            <MenuIcon size={18} />
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[#5c6f80] transition hover:bg-[#f0f7f6] hover:text-[#16324f] lg:hidden"
            aria-label="Open menu"
          >
            <MenuIcon size={18} />
          </button>

          <div className="hidden min-w-0 flex-1 sm:block">
            <h1 className="truncate text-base font-extrabold text-[#12263a]">
              {greeting}, {displayName.split(" ")[0] || first}
            </h1>
            <p className="text-xs text-[#7b8fa0]">
              {courses.length > 0
                ? `${courses.length} course${courses.length !== 1 ? "s" : ""} · ${averagePercent}% avg progress`
                : "Welcome to your learning dashboard"}
            </p>
          </div>

          {/* search */}
          <label className="relative flex-1 sm:max-w-xs">
            <span className="sr-only">Search courses</span>
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8aa0b0]">
              <SearchIcon size={15} />
            </span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search courses…"
              className="h-9 w-full rounded-full border border-[#dce8ee] bg-[#f8fcfc] pl-9 pr-8 text-sm text-[#16324f] outline-none transition focus:border-[#12c4a8] focus:ring-2 focus:ring-[#12c4a8]/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8aa0b0] hover:text-[#16324f]"
              >
                <CloseIcon size={12} />
              </button>
            )}
          </label>

          {/* avatar */}
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            aria-label="Open profile"
            className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full ring-2 ring-[#12c4a8]/40 transition hover:ring-[#12c4a8]"
          >
            <AvatarCircle image={displayImage} name={displayName} size="sm" />
          </button>
        </header>

        {/* ── scrollable main content ── */}
        <main className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">
          <div className="mx-auto max-w-[1400px] space-y-6">
            {/* notices */}
            {failed && (
              <p className="rounded-2xl border border-[#f5c2c0] bg-[#fff5f5] px-4 py-3 text-sm font-medium text-[#b42318]">
                Your courses could not be loaded. Refresh to try again.
              </p>
            )}
            {notice && (
              <p
                className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${
                  noticeTone === "error"
                    ? "border-[#f5c2c0] bg-[#fff5f5] text-[#b42318]"
                    : "border-[#bceee5] bg-[#ecfcf9] text-[#0e9b8d]"
                }`}
              >
                {notice}
              </p>
            )}

            {/* ── section: analytics (top) ── */}
            <section id="analytics" className="load-in scroll-mt-6" style={{ animationDelay: "0.05s" }}>
              <AnalyticsStudio
                courses={visibleCourses}
                weekMinutes={weekMinutes}
                days={days}
                averagePercent={averagePercent}
                completionOverTime={completionOverTime}
              />
            </section>

            {/* ── section: overview ── */}
            <section id="overview" className="scroll-mt-6 space-y-5">
              {/* KPI cards */}
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                {kpiCards.map((card, index) => (
                  <div
                    key={card.label}
                    className="load-in flex items-center gap-4 overflow-hidden rounded-[20px] bg-white px-5 py-4 shadow-[0_4px_20px_rgba(16,37,63,0.06)] ring-1 ring-[#eef3f4] transition hover:-translate-y-0.5 hover:shadow-[0_8px_28px_rgba(16,37,63,0.09)]"
                    style={{ animationDelay: `${0.2 + index * 0.08}s` }}
                  >
                    <span
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white"
                      style={{ background: card.color + "22" }}
                    >
                      <KpiIcon name={card.icon} color={card.color} />
                    </span>
                    <span>
                      <span className="block text-xs font-medium text-[#7b8fa0]">{card.label}</span>
                      <span
                        className="mt-0.5 block text-2xl font-extrabold tabular-nums leading-none"
                        style={{ color: card.color }}
                      >
                        {card.value}
                      </span>
                    </span>
                  </div>
                ))}
              </div>

              {/* hero row: continue learning + streak/mastery */}
              <div className="grid gap-4 xl:grid-cols-3">
                {/* continue learning — dark gradient card */}
                <div className="load-in col-span-2 overflow-hidden rounded-[22px] shadow-[0_8px_28px_rgba(12,35,64,0.18)]" style={{ animationDelay: "0.45s" }}>
                  <div className="relative bg-gradient-to-r from-[#0c2340] to-[#1a4a7a] p-6 text-white">
                    {/* background pattern */}
                    <svg
                      className="pointer-events-none absolute right-0 top-0 h-full opacity-10"
                      viewBox="0 0 300 160"
                      aria-hidden
                    >
                      <circle cx="260" cy="20" r="80" fill="#12c4a8" />
                      <circle cx="300" cy="140" r="60" fill="#3b82f6" />
                    </svg>
                    <p className="relative text-[11px] font-bold tracking-widest text-[#12c4a8]">
                      CONTINUE LEARNING
                    </p>
                    {continueLesson && current ? (
                      <>
                        <h2 className="relative mt-2 text-xl font-extrabold leading-snug">
                          {continueLesson.courseTitle}
                        </h2>
                        <p className="relative mt-1 text-sm text-white/70">
                          Up next: Module {continueLesson.lessonNumber} —{" "}
                          {continueLesson.lessonTitle}
                        </p>
                        <div className="relative mt-4 flex items-center gap-3 text-xs text-white/60">
                          <span>
                            Module {continueLesson.lessonNumber} of {current.total}
                          </span>
                          <span className="ml-auto font-bold text-white">{current.percent}%</span>
                        </div>
                        <div
                          className="relative mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/20"
                          role="progressbar"
                          aria-valuenow={current.percent}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${continueLesson.courseTitle} progress`}
                        >
                          <div
                            className="progress-fill-in h-full rounded-full bg-gradient-to-r from-[#5ed9c8] to-[#12c4a8]"
                            style={{ width: `${current.percent}%`, animationDelay: "0.65s" }}
                          />
                        </div>
                        <div className="relative mt-5 flex flex-wrap gap-2.5">
                          <Link
                            href={`/dashboard/courses/${continueLesson.slug}`}
                            className="inline-flex items-center gap-2 rounded-xl bg-[#12c4a8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0e9b8d]"
                          >
                            <PlayIcon size={14} />
                            {current.percent > 0 ? "Resume course" : "Start course"}
                          </Link>
                        </div>
                      </>
                    ) : courses.length > 0 ? (
                      <>
                        <h2 className="relative mt-2 text-xl font-extrabold leading-snug">
                          All courses complete
                        </h2>
                        <p className="relative mt-1 text-sm text-white/70">
                          Great work finishing your curriculum.
                        </p>
                        <a
                          href="#courses"
                          onClick={() => scrollTo("courses")}
                          className="relative mt-5 inline-flex items-center gap-2 rounded-xl bg-[#12c4a8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0e9b8d]"
                        >
                          Review my courses
                        </a>
                      </>
                    ) : (
                      <>
                        <h2 className="relative mt-2 text-xl font-extrabold leading-snug">
                          Start your learning path
                        </h2>
                        <p className="relative mt-1 text-sm text-white/70">
                          Enroll in a course to begin tracking your progress.
                        </p>
                        <Link
                          href="/#courses"
                          className="relative mt-5 inline-flex items-center gap-2 rounded-xl bg-[#12c4a8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0e9b8d]"
                        >
                          Browse courses
                        </Link>
                      </>
                    )}
                  </div>
                </div>

                {/* streak + mastery stack */}
                <div className="load-in flex flex-col gap-4" style={{ animationDelay: "0.52s" }}>
                  {/* streak */}
                  <div className="flex items-center gap-4 rounded-[20px] bg-white px-5 py-4 shadow-[0_4px_20px_rgba(16,37,63,0.06)] ring-1 ring-[#eef3f4]">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#fff3e0] text-orange-500">
                      <FlameIcon size={24} />
                    </span>
                    <div>
                      <p className="text-xs font-medium text-[#7b8fa0]">Study streak</p>
                      <p className="text-2xl font-extrabold tabular-nums text-[#16324f]">
                        {streakDays}{" "}
                        <span className="text-sm font-semibold text-[#7b8fa0]">
                          {streakDays === 1 ? "day" : "days"}
                        </span>
                      </p>
                    </div>
                  </div>
                  {/* mastery */}
                  <div className="flex-1 rounded-[20px] bg-white p-5 shadow-[0_4px_20px_rgba(16,37,63,0.06)] ring-1 ring-[#eef3f4]">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#5c6f80]">
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpenIcon size={13} className="text-[#0e9b8d]" />
                        Lesson mastery
                      </span>
                      <span className="font-bold text-[#0e9b8d]">
                        {totalLessonsDone}/{totalLessonsAll}
                      </span>
                    </div>
                    <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#e7f0ef]">
                      <div
                        className="progress-fill-in h-2 rounded-full bg-[#12c4a8]"
                        style={{ width: `${averagePercent}%`, animationDelay: "0.7s" }}
                      />
                    </div>
                    <p className="mt-2 text-[11px] text-[#7b8fa0]">
                      {weeklyTotal > 0
                        ? `${weeklyTotal} min studied this week`
                        : "Complete a module to build your streak"}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* ── section: courses ── */}
            <section id="courses" className="load-in scroll-mt-6" style={{ animationDelay: "0.44s" }}>
              {/* header + filter row */}
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <div className="flex-1">
                  <h2 className="text-lg font-extrabold text-[#16324f]">My courses</h2>
                  <p className="text-xs text-[#7b8fa0]">Live from your enrollments</p>
                </div>
                <div className="flex flex-wrap gap-1 rounded-full bg-white p-1 shadow-sm ring-1 ring-[#e4eef3]">
                  {(
                    [
                      ["all", "All"],
                      ["in_progress", "In progress"],
                      ["completed", "Completed"],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCourseFilter(key)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        courseFilter === key
                          ? "bg-[#0c2340] text-white"
                          : "text-[#5c6f80] hover:text-[#16324f]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {courses.length === 0 ? (
                <EmptyState
                  message="You are not enrolled in any courses yet."
                  action={<Link href="/#courses" className="mt-3 inline-flex rounded-full bg-[#e8fbf7] px-4 py-1.5 text-xs font-semibold text-[#0e9b8d] hover:bg-[#d7f5ef]">Explore courses</Link>}
                />
              ) : visibleCourses.length === 0 ? (
                <EmptyState
                  message="No courses match your search or filter."
                  action={
                    <button
                      type="button"
                      onClick={() => { setQuery(""); setCourseFilter("all"); }}
                      className="mt-3 rounded-full bg-[#e8fbf7] px-4 py-1.5 text-xs font-semibold text-[#0e9b8d] hover:bg-[#d7f5ef]"
                    >
                      Reset filters
                    </button>
                  }
                />
              ) : (
                <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {visibleCourses.map((course, index) => (
                    <CourseCard key={course.enrollmentId} course={course} delay={0.5 + index * 0.06} />
                  ))}
                </ul>
              )}
            </section>

            {/* ── suggested courses ── */}
            {filteredSuggested.length > 0 && (
              <section className="load-in scroll-mt-6" style={{ animationDelay: "0.52s" }}>
                <div className="mb-4">
                  <h2 className="text-lg font-extrabold text-[#16324f]">Suggested for you</h2>
                  <p className="text-xs text-[#7b8fa0]">Courses you haven't enrolled in yet</p>
                </div>
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {filteredSuggested.map((s, index) => (
                    <li key={s.slug} className="load-in" style={{ animationDelay: `${0.58 + index * 0.06}s` }}>
                      <Link
                        href={`/courses/${s.slug}`}
                        className="group flex h-full flex-col overflow-hidden rounded-none border border-[#e4eef3] bg-white shadow-[0_4px_20px_rgba(16,37,63,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_8px_28px_rgba(16,37,63,0.1)]"
                      >
                        <div className="aspect-video w-full overflow-hidden bg-[#eef8f8]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={s.thumbnailUrl || "/courses/dpdp-act.jpg"}
                            alt={s.title}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div className="flex flex-1 flex-col p-3.5">
                          <p className="text-sm font-extrabold leading-snug text-[#16324f] group-hover:text-[#0e9b8d]">
                            {s.title}
                          </p>
                          <p className="mt-1 line-clamp-2 flex-1 text-[11px] leading-5 text-[#6b7f91]">
                            {s.description}
                          </p>
                          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#12c4a8]">
                            Enroll <ArrowRightIcon size={11} />
                          </span>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* bottom spacer */}
            <div className="h-6" />
          </div>
        </main>
      </div>

      {/* profile modal */}
      {profileOpen && (
        <ProfileModal
          name={displayName}
          image={displayImage}
          profile={profileDetails}
          notice={notice}
          onClose={() => setProfileOpen(false)}
          onSaved={(next) => {
            setDisplayName(next.name);
            setProfileDetails({
              email: profileDetails.email,
              phone: next.phone,
              organization: next.organization,
              jobTitle: next.jobTitle,
              city: next.city,
            });
            if (next.image) setDisplayImage(next.image);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

// ─── course card ──────────────────────────────────────────────────────────────
function CourseCard({ course, delay = 0 }: { course: DashboardCourse; delay?: number }) {
  const badge =
    course.state === "completed"
      ? { text: "Completed", cls: "bg-[#e6f9f0] text-[#0d7a4f]", done: true }
      : course.state === "not_started"
        ? { text: "Not started", cls: "bg-[#eef3f6] text-[#516779]", done: false }
        : { text: "In progress", cls: "bg-[#e8fbf7] text-[#0e9b8d]", done: false };
  return (
    <li className="load-in" style={{ animationDelay: `${delay}s` }}>
      <Link
        href={`/dashboard/courses/${course.slug}`}
        className="group flex h-full flex-col overflow-hidden rounded-none border border-[#e4eef3] bg-white shadow-[0_4px_20px_rgba(16,37,63,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_8px_28px_rgba(16,37,63,0.09)]"
      >
        <div className="relative aspect-video w-full overflow-hidden bg-[#eef8f8]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={course.thumbnailUrl || covers[course.slug] || "/courses/dpdp-act.jpg"}
            alt={course.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
          <span
            className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm ${badge.cls}`}
          >
            {badge.done && <CheckIcon size={11} />}
            {badge.text}
          </span>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <h3 className="text-sm font-extrabold leading-snug text-[#16324f] group-hover:text-[#0e9b8d]">
            {course.title}
          </h3>
          <p className="mt-1 line-clamp-2 flex-1 text-xs leading-5 text-[#6b7f91]">
            {course.description}
          </p>
          <div className="mt-3 flex items-center justify-between text-xs text-[#6b7f91]">
            <span>
              {course.completed}/{course.total} lessons
            </span>
            <span className="font-bold tabular-nums text-[#16324f]">{course.percent}%</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#e7eef2]">
            <div
              className="h-full rounded-full bg-[#12c4a8]"
              style={{ width: `${course.percent}%` }}
            />
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-[#f0f5f7] pt-3 text-xs font-semibold">
            <span className="inline-flex items-center gap-1 text-[#0e9b8d] group-hover:underline">
              {course.state === "completed" ? "Review course" : "Open learning desk"}
              <ArrowRightIcon size={11} />
            </span>
            {course.quizPercent != null && (
              <span className="text-[#6b7f91]">Quiz: {course.quizPercent}%</span>
            )}
          </div>
        </div>
      </Link>
    </li>
  );
}

// ─── empty state ──────────────────────────────────────────────────────────────
function EmptyState({ message, action }: { message: string; action: React.ReactNode }) {
  return (
    <div className="rounded-[18px] border border-[#e4eef3] bg-white p-8 text-center shadow-sm">
      <p className="text-sm font-semibold text-[#16324f]">{message}</p>
      {action}
    </div>
  );
}

// ─── avatar ───────────────────────────────────────────────────────────────────
function AvatarCircle({
  image,
  name,
  size = "sm",
}: {
  image: string | null;
  name: string;
  size?: "sm" | "md" | "lg";
}) {
  const dim = size === "lg" ? "h-10 w-10" : "h-8 w-8";
  const initial = name.trim().charAt(0).toUpperCase() || "L";
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" className={`${dim} rounded-full object-cover`} />;
  }
  return (
    <span
      className={`grid ${dim} place-items-center rounded-full bg-[#14c4b0] text-xs font-extrabold text-[#07312e]`}
    >
      {initial}
    </span>
  );
}

// ─── icons ────────────────────────────────────────────────────────────────────
function KpiIcon({ name, color }: { name: string; color: string }) {
  const style: SVGProps<SVGSVGElement>["style"] = { color };
  if (name === "cap") return <CapIcon size={20} style={style} />;
  if (name === "clock") return <ClockIcon size={20} style={style} />;
  if (name === "check") return <CheckCircleIcon size={20} style={style} />;
  return <SparkleIcon size={20} style={style} />;
}

function SidebarIcon({ name }: { name: string }) {
  if (name === "bar") return <BarIcon />;
  if (name === "book") return <BookOpenIcon size={16} />;
  return <DashboardGridIcon />;
}

function DashboardGridIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
    </svg>
  );
}

function BarIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  );
}

// ─── profile modal (preserved from original) ─────────────────────────────────
function ProfileModal({
  name,
  image,
  profile,
  notice,
  onClose,
  onSaved,
}: {
  name: string;
  image: string | null;
  profile: { email: string; phone: string; organization: string; jobTitle: string; city: string };
  notice?: string;
  onClose: () => void;
  onSaved: (next: {
    name: string;
    phone: string;
    organization: string;
    jobTitle: string;
    city: string;
    image: string | null;
  }) => void;
}) {
  const [form, setForm] = useState({
    name,
    phone: profile.phone,
    organization: profile.organization,
    jobTitle: profile.jobTitle,
    city: profile.city,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localNotice, setLocalNotice] = useState(notice);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [preview, setPreview] = useState(image);
  const fileRef = useRef<HTMLInputElement>(null);

  const savedSummary = [
    form.jobTitle && { label: "Role", value: form.jobTitle },
    form.organization && { label: "Organization", value: form.organization },
    form.phone && { label: "Phone", value: form.phone },
    form.city && { label: "City", value: form.city },
  ].filter(Boolean) as { label: string; value: string }[];

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.set("name", form.name);
      fd.set("phone", form.phone);
      fd.set("organization", form.organization);
      fd.set("jobTitle", form.jobTitle);
      fd.set("city", form.city);
      if (photoFile) fd.set("image", photoFile);
      const result = await saveProfileDetails(fd);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setLocalNotice("Profile saved.");
      onSaved({
        name: form.name.trim(),
        phone: form.phone.trim(),
        organization: form.organization.trim(),
        jobTitle: form.jobTitle.trim(),
        city: form.city.trim(),
        image: preview,
      });
    } catch {
      setError("Failed to save. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Profile"
    >
      <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[24px] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#eef3f4] px-6 py-4">
          <h2 className="text-base font-extrabold text-[#16324f]">My profile</h2>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-xl text-[#7b8fa0] hover:bg-[#f4fbfa] hover:text-[#16324f]"
            aria-label="Close"
          >
            <CloseIcon size={16} />
          </button>
        </div>
        <div className="space-y-4 p-6">
          {localNotice && !error ? (
            <p className="rounded-xl border border-[#bceee5] bg-[#ecfcf9] px-3 py-2 text-xs font-semibold text-[#0e9b8d]">
              {localNotice}
            </p>
          ) : null}
          {error ? (
            <p className="rounded-xl border border-[#f5c2c0] bg-[#fff5f5] px-3 py-2 text-xs font-semibold text-[#b42318]">
              {error}
            </p>
          ) : null}

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="group relative"
              aria-label="Change photo"
            >
              <AvatarCircle image={preview} name={form.name || name} size="lg" />
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-[10px] font-bold text-white opacity-0 transition group-hover:opacity-100">
                Change
              </span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setPhotoFile(file);
                if (file) setPreview(URL.createObjectURL(file));
              }}
            />
            <div>
              <p className="font-extrabold text-[#16324f]">{form.name || name}</p>
              <p className="text-xs text-[#7b8fa0]">{profile.email}</p>
            </div>
          </div>

          {savedSummary.length > 0 ? (
            <div className="rounded-2xl bg-[#f4fbfa] p-4 ring-1 ring-[#e4eeea]">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#7b8fa0]">Saved details</p>
              <dl className="mt-2 grid gap-2 sm:grid-cols-2">
                {savedSummary.map((item) => (
                  <div key={item.label}>
                    <dt className="text-[11px] font-semibold text-[#8aa0b0]">{item.label}</dt>
                    <dd className="text-sm font-bold text-[#16324f]">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#5c6f80]">Full name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="h-10 w-full rounded-xl border border-[#dce8ee] bg-[#f8fcfc] px-3 text-sm text-[#16324f] outline-none transition focus:border-[#12c4a8] focus:ring-2 focus:ring-[#12c4a8]/20"
            />
          </div>
          {(
            [
              ["phone", "Phone", "tel"],
              ["organization", "Organization", "text"],
              ["jobTitle", "Job title", "text"],
              ["city", "City", "text"],
            ] as const
          ).map(([key, label, type]) => (
            <div key={key}>
              <label className="mb-1 block text-xs font-semibold text-[#5c6f80]">{label}</label>
              <input
                type={type}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className="h-10 w-full rounded-xl border border-[#dce8ee] bg-[#f8fcfc] px-3 text-sm text-[#16324f] outline-none transition focus:border-[#12c4a8] focus:ring-2 focus:ring-[#12c4a8]/20"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="w-full rounded-xl bg-[#12c4a8] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0e9b8d] disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save profile"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── shield art (preserved) ───────────────────────────────────────────────────
function ShieldArt() {
  return (
    <svg width="96" height="112" viewBox="0 0 96 112" fill="none" aria-hidden>
      <path
        d="M48 4L8 20v32c0 24 17.3 46.4 40 52 22.7-5.6 40-28 40-52V20L48 4Z"
        fill="url(#sg)"
        stroke="#fff"
        strokeWidth="2"
      />
      <path d="M34 56l10 10 18-20" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <defs>
        <linearGradient id="sg" x1="8" y1="4" x2="88" y2="112" gradientUnits="userSpaceOnUse">
          <stop stopColor="#12c4a8" />
          <stop offset="1" stopColor="#0c2340" />
        </linearGradient>
      </defs>
    </svg>
  );
}
