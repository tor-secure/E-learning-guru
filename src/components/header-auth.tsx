"use client";

import Link from "next/link";

import { authClient } from "@/src/auth/client";

export function HeaderAuth() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return (
      <div className="h-10 w-28 animate-pulse rounded-full bg-[#e7f0f3]" aria-hidden />
    );
  }

  if (session?.user) {
    return (
      <Link
        href="/dashboard"
        className="rounded-full bg-[#14c4b0] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_18px_rgba(20,196,176,0.35)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#0e9b8d] hover:shadow-[0_12px_22px_rgba(14,155,141,0.4)]"
      >
        Dashboard
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href="/sign-in"
        className="rounded-full border border-[#14c4b0] px-5 py-2.5 text-sm font-semibold text-[#0e9b8d] transition duration-200 hover:-translate-y-0.5 hover:bg-[#e7f8f6]"
      >
        Login
      </Link>
      <Link
        href="/sign-in"
        className="rounded-full bg-[#14c4b0] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_18px_rgba(20,196,176,0.35)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#0e9b8d] hover:shadow-[0_12px_22px_rgba(14,155,141,0.4)]"
      >
        Sign in
      </Link>
    </div>
  );
}
