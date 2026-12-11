"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { signIn, signUp } from "@/src/auth/actions";
import { authClient } from "@/src/auth/client";
import { AuthForm } from "@/src/auth/auth-form";

const googleErrors: Record<string, string> = {
  google: "Google sign-in did not finish. Try again.",
  "google-config": "Google sign-in is not configured yet.",
};

export function AuthScreen({
  initialMode = "sign-in",
  errorCode,
  nextPath,
}: {
  initialMode?: "sign-in" | "sign-up";
  errorCode?: string;
  nextPath?: string;
}) {
  const [googleError, setGoogleError] = useState("");
  const [mode, setMode] = useState(initialMode);
  const signingUp = mode === "sign-up";
  const afterAuthPath = nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/dashboard";

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_0.95fr]">
      <aside className="relative hidden overflow-hidden bg-[radial-gradient(ellipse_at_20%_0%,#7ee8dc_0%,transparent_42%),linear-gradient(165deg,#073049_0%,#0b4a62_48%,#0e7c74_100%)] px-12 py-10 text-white lg:flex lg:flex-col">
        <Link href="/" aria-label="E-Learning Guru home" className="relative z-10 w-fit">
          <Image src="/logo-white.png" alt="E-Learning Guru" width={1024} height={341} priority className="h-20 w-auto" style={{ width: "auto" }} />
        </Link>
        <div className="fade-in relative z-10 mt-16 max-w-md">
          <p className="text-xs font-bold tracking-[0.2em] text-[#9ff3e8]">LEARN WITH CONFIDENCE</p>
          <h2 className="mt-4 text-[42px] font-extrabold leading-[1.08] tracking-tight">
            Build your knowledge.
            <span className="mt-1 block text-[#7ee8dc]">Protect what matters.</span>
          </h2>
          <p className="mt-5 text-[16px] leading-7 text-[#d5ebe8]">
            Practical lessons in data privacy, DPDP compliance, and responsible digital practices — at your own pace.
          </p>
        </div>
        <ul className="relative z-10 mt-10 flex max-w-md flex-col gap-3">
          {points.map((point) => (
            <li
              key={point}
              className="fade-in flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold backdrop-blur-sm"
              style={{ animationDelay: `${0.15 + points.indexOf(point) * 0.1}s` }}
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#14c4b0] text-xs">✓</span>
              {point}
            </li>
          ))}
        </ul>
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-[#14c4b0]/30 blur-2xl" />
        <div className="pointer-events-none absolute -right-10 top-24 h-48 w-48 rounded-full bg-white/10" />
      </aside>

      <main className="flex h-dvh flex-col overflow-hidden bg-white px-6 py-4 sm:px-10">
        <div className="mb-3 flex shrink-0 items-center justify-between lg:justify-end">
          <Link href="/" className="lg:hidden" aria-label="E-Learning Guru home">
            <Image src="/logo.png" alt="E-Learning Guru" width={1024} height={341} className="h-10 w-auto" style={{ width: "auto" }} />
          </Link>
          <Link href="/" className="text-sm font-semibold text-[#5c6f80] hover:text-[#0e9b8d]">
            Back home
          </Link>
        </div>
        <div className={`mx-auto flex w-full max-w-[440px] flex-1 flex-col ${signingUp ? "justify-start" : "justify-center"}`}>
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 gap-1 rounded-full bg-[#eef6f6] p-1 text-sm font-semibold"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!signingUp}
              onClick={() => setMode("sign-in")}
              className={!signingUp ? tabActive : tabIdle}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={signingUp}
              onClick={() => setMode("sign-up")}
              className={signingUp ? tabActive : tabIdle}
            >
              Sign up
            </button>
          </div>

          <div className="mt-5">
            <p className="text-xs font-bold tracking-[0.16em] text-[#14b8a6]">WELCOME</p>
            <h1 className={`${signingUp ? "mt-1 text-xl" : "mt-1 text-2xl"} font-extrabold tracking-tight text-[#10253f]`}>
              {signingUp ? "Create your account" : "Sign in to continue"}
            </h1>
            <p className={`${signingUp ? "mt-1 text-xs leading-4" : "mt-2 text-sm leading-6"} text-[#5c6f80]`}>
              {signingUp
                ? "Start learning data privacy and DPDP compliance."
                : "Pick up your courses right where you left off."}
            </p>
            <div className="mt-4">
              <button
                type="button"
                onClick={async () => {
                  setGoogleError("");
                  try {
                    const result = await authClient.signIn.social({
                      provider: "google",
                      callbackURL: afterAuthPath,
                    });
                    const url = result?.data?.url;
                    if (result?.error || !url) {
                      setGoogleError(
                        result?.error?.message ||
                          "Google sign-in did not start. Confirm BETTER_AUTH_URL and the Google redirect URI for this domain.",
                      );
                      return;
                    }
                    window.location.assign(url);
                  } catch {
                    setGoogleError("Google sign-in failed. Check production BETTER_AUTH_URL and Google OAuth settings.");
                  }
                }}
                className="flex h-10 w-full items-center justify-center gap-3 rounded-full border border-[#d7e4ec] bg-white text-sm font-semibold text-[#16324a] transition hover:-translate-y-0.5 hover:border-[#14c4b0]"
              >
                <GoogleMark />
                {signingUp ? "Sign up with Google" : "Continue with Google"}
              </button>
              {googleError ? (
                <p className="mt-3 text-sm font-medium text-[#b42318]" role="alert">{googleError}</p>
              ) : null}
              <div className="my-4 flex items-center gap-3 text-xs font-semibold tracking-wide text-[#93a4b3]">
                <span className="h-px flex-1 bg-[#e4eef3]" />
                OR EMAIL
                <span className="h-px flex-1 bg-[#e4eef3]" />
              </div>
              {errorCode && googleErrors[errorCode] ? (
                <p className="mb-4 rounded-xl bg-[#fff1f1] px-3 py-2 text-sm font-medium text-[#b42318]">
                  {googleErrors[errorCode]}
                </p>
              ) : null}
              {signingUp ? (
                <div key="sign-up" className="auth-swap-in">
                  <AuthForm action={signUp} submitLabel="Create account" mode="sign-up" nextPath={afterAuthPath} />
                </div>
              ) : (
                <div key="sign-in" className="auth-swap-in">
                  <AuthForm action={signIn} submitLabel="Sign in" mode="sign-in" nextPath={afterAuthPath} />
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

const points = ["Short, practical lessons", "Track progress as you learn", "Earn a certificate when you finish"];

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.5Z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.2-6.9-5.1H1.3v3c2 4 6.1 6.7 10.7 6.7Z" />
      <path fill="#FBBC05" d="M5.1 14.3A7.2 7.2 0 0 1 4.7 12c0-.8.1-1.6.4-2.3V6.7H1.3A12 12 0 0 0 0 12c0 1.9.5 3.8 1.3 5.3l3.8-3Z" />
      <path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4C17.9 1.1 15.2 0 12 0 7.4 0 3.3 2.7 1.3 6.7l3.8 3C6.1 7 8.8 4.8 12 4.8Z" />
    </svg>
  );
}

const tabActive = "rounded-full bg-white py-2.5 text-center text-[#0e9b8d] shadow-sm";
const tabIdle = "rounded-full py-2.5 text-center text-[#5c6f80] hover:text-[#0e9b8d]";
