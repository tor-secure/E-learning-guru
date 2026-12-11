import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { learnerSessionAllowed } from "@/src/auth/access";
import { auth } from "@/src/auth/auth";
import { loadLearnerDashboard, type DashboardData } from "@/src/learner/dashboard-data";
import { HomeDesk } from "@/src/learner/home-desk";

const empty: DashboardData = {
  courses: [],
  suggested: [],
  continueSlug: null,
  continueLesson: null,
  activity: [],
  minutesStudied: 0,
  weekMinutes: [0, 0, 0, 0, 0, 0, 0],
  streakDays: 0,
  profile: null,
  completionOverTime: [],
};

export default function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex h-dvh overflow-hidden bg-[#f0f7f6]">
      {/* sidebar skeleton */}
      <div className="hidden w-64 shrink-0 bg-[#0c2340] lg:block" />
      {/* content skeleton */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="h-16 shrink-0 border-b border-[#e2edf0] bg-white" />
        <div className="flex-1 overflow-y-auto px-7 py-6">
          <div className="mx-auto max-w-[1400px] space-y-5">
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-[20px] bg-white ring-1 ring-[#eef3f4]" />
              ))}
            </div>
            <div className="grid gap-4 xl:grid-cols-3">
              <div className="col-span-2 h-52 animate-pulse rounded-[22px] bg-[#0c2340]/10" />
              <div className="h-52 animate-pulse rounded-[22px] bg-white ring-1 ring-[#eef3f4]" />
            </div>
            <div className="h-32 animate-pulse rounded-[22px] bg-white ring-1 ring-[#eef3f4]" />
          </div>
        </div>
      </div>
    </div>
  );
}

async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const [session, query] = await Promise.all([
    auth.api.getSession({ headers: await headers() }),
    searchParams,
  ]);
  if (!learnerSessionAllowed(session) || !session?.user?.email) redirect("/sign-in");

  const user = session.user;
  const first = user.name.split(" ")[0] || "there";

  let data = empty;
  let failed = false;
  try {
    data = await loadLearnerDashboard(user.email);
  } catch {
    failed = true;
  }

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const profile = data.profile;
  const errorNotice =
    query.error === "image"
      ? "Use a JPG, PNG, or WebP under 1.2 MB."
      : query.error
        ? "Check the details and try again."
        : undefined;
  const notice = query.saved ? "Profile saved." : errorNotice;
  const noticeTone: "success" | "error" = query.error ? "error" : "success";

  return (
    <HomeDesk
      first={first}
      greeting={greeting}
      name={profile?.name || user.name}
      image={user.image ?? null}
      courses={data.courses}
      continueLesson={data.continueLesson}
      minutesStudied={data.minutesStudied}
      weekMinutes={data.weekMinutes}
      streakDays={data.streakDays}
      completedCount={data.courses.filter((c) => c.state === "completed").length}
      notice={notice}
      noticeTone={noticeTone}
      profile={{
        email: user.email,
        phone: profile?.phone || "",
        organization: profile?.organization || "",
        jobTitle: profile?.jobTitle || "",
        city: profile?.city || "",
      }}
      failed={failed}
      completionOverTime={data.completionOverTime}
      suggested={data.suggested}
    />
  );
}
