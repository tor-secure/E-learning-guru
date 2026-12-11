import Link from "next/link";
import { Suspense } from "react";

import { signOut } from "@/src/auth/actions";
import { SiteHeader } from "@/src/components/site-header";

export default function AdminAccessDeniedPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  return (
    <Suspense fallback={<p className="p-8 text-sm">Checking access…</p>}>
      <Denied searchParams={searchParams} />
    </Suspense>
  );
}

async function Denied({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  return (
    <div className="min-h-dvh bg-[#f7fffe] text-[#10253f]">
      <SiteHeader />
      <main className="mx-auto mt-16 w-full max-w-lg px-4">
        <h1 className="text-2xl font-extrabold">Admin access required</h1>
        <p className="mt-3 text-sm leading-6 text-[#5c6f80]">
          {email ? (
            <>
              Signed in as <span className="font-semibold text-[#16324f]">{email}</span>, but this account does not have
              Super Admin credentials. Any normal logged-in email cannot open <code className="font-mono">/admin</code>.
            </>
          ) : (
            <>Only accounts with Super Admin credentials can open the admin panel.</>
          )}
        </p>
        <p className="mt-3 text-sm leading-6 text-[#5c6f80]">
          Sign in with the Super Admin account (seeded via <code className="font-mono">npm run seed:admin</code>), or
          another email that already has a grant in <code className="font-mono">app_admin_grants</code>.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/sign-in?next=%2Fadmin"
            className="rounded-xl bg-[#16324f] px-4 py-2.5 text-sm font-semibold text-white"
          >
            Sign in with admin account
          </Link>
          <Link
            href="/dashboard"
            className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#16324f] ring-1 ring-[#d7e4ea]"
          >
            Back to dashboard
          </Link>
          <form action={signOut}>
            <button type="submit" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#b42318]">
              Sign out
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
