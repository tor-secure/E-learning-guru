"use client";

import { useActionState, useState, type FormEvent, type ReactNode } from "react";

import { resendSignup, verifySignup } from "@/src/auth/actions";
import type { AuthState } from "@/src/auth/validation";
import { authClient } from "@/src/auth/client";

export function AuthForm({
  action,
  title,
  submitLabel,
  mode,
  nextPath,
}: {
  action: (state: AuthState, formData: FormData) => Promise<AuthState>;
  title?: string;
  submitLabel: string;
  mode: "sign-in" | "sign-up";
  nextPath?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const signingUp = mode === "sign-up";

  if (state.otp && state.email) {
    return (
      <div className="auth-swap-in flex w-full flex-col gap-3">
        <p className="text-sm leading-6 text-[#5c6f80]">
          Enter the 6-digit code sent to <span className="font-semibold text-[#10253f]">{state.email}</span>.
        </p>
        {state.error ? (
          <p className="rounded-xl bg-[#fff1f1] px-3 py-2 text-sm font-medium text-[#b42318]" role="alert">
            {state.error}
          </p>
        ) : null}
        <OtpEntry email={state.email} mode={mode} notice={state.notice} nextPath={nextPath} />
      </div>
    );
  }

  return (
    <form action={formAction} className="flex w-full flex-col gap-3.5">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
      {title ? <h1 className="text-2xl font-semibold tracking-tight">{title}</h1> : null}
      {signingUp ? (
        <>
          <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2">
            <Field label="Full name" delay={0.05} compact>
              <input name="name" required autoComplete="name" placeholder="Priya Sharma" className={compactInputClass} />
            </Field>
            <Field label="Phone" delay={0.1} compact>
              <input name="phone" required autoComplete="tel" placeholder="+91 98765 43210" className={compactInputClass} />
            </Field>
          </div>
          <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2">
            <Field label="Organization" delay={0.15} compact>
              <input name="organization" required autoComplete="organization" placeholder="Company or college" className={compactInputClass} />
            </Field>
            <Field label="Role" delay={0.2} compact>
              <input name="jobTitle" required autoComplete="organization-title" placeholder="Privacy officer" className={compactInputClass} />
            </Field>
          </div>
          <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2">
            <Field label="City" delay={0.25} compact>
              <input name="city" required autoComplete="address-level2" placeholder="Bengaluru" className={compactInputClass} />
            </Field>
            <Field label="Email" delay={0.3} compact>
              <input name="email" type="email" required autoComplete="email" placeholder="you@company.com" className={compactInputClass} />
            </Field>
          </div>
        </>
      ) : (
        <Field label="Email" delay={0.05}>
          <input name="email" type="email" required autoComplete="email" placeholder="you@company.com" className={inputClass} />
        </Field>
      )}
      {signingUp ? (
        <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2">
          <Field label="Password" delay={0.35} compact>
            <PasswordInput name="password" autoComplete="new-password" placeholder="At least 8 characters" compact />
          </Field>
          <Field label="Confirm password" delay={0.4} compact>
            <PasswordInput name="confirmPassword" autoComplete="new-password" placeholder="Repeat password" compact />
          </Field>
        </div>
      ) : (
        <Field label="Password" delay={0.1}>
          <PasswordInput name="password" autoComplete="current-password" placeholder="Your password" />
        </Field>
      )}
      {signingUp ? null : (
        <div className="-mt-1 text-right">
          <a href="/forgot-password" className="text-xs font-semibold text-[#0e9b8d] hover:underline">
            Forgot password?
          </a>
        </div>
      )}
      {state.error ? (
        <p className="rounded-xl bg-[#fff1f1] px-3 py-2 text-sm font-medium text-[#b42318]" role="alert">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="mt-1 h-10 rounded-full bg-[#14c4b0] text-sm font-semibold text-white shadow-[0_8px_16px_rgba(20,196,176,0.28)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#0e9b8d] disabled:translate-y-0 disabled:opacity-60"
      >
        {pending ? "Please wait…" : submitLabel}
      </button>
    </form>
  );
}

function OtpEntry({
  email,
  mode,
  notice,
  nextPath,
}: {
  email: string;
  mode: "sign-in" | "sign-up";
  notice?: string;
  nextPath?: string;
}) {
  const [otp, setOtp] = useState("");
  const [status, setStatus] = useState(notice ?? "");
  const [verifyState, verifyAction, verifying] = useActionState(verifySignup, {});
  const [resendState, resendAction, resending] = useActionState(resendSignup, {});
  const afterAuth = nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/dashboard";
  if (mode === "sign-up") {
    return (
      <div className="flex flex-col gap-2">
        <form action={verifyAction} className="flex flex-col gap-2">
          <input type="hidden" name="email" value={email} />
          {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
          <label className="field-in flex flex-col gap-1 text-xs font-semibold text-[#1c3b55]">
            Verification code
            <input
              name="otp"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              className={inputClass}
            />
          </label>
          {verifyState.error ? (
            <p role="alert" className="text-xs font-medium text-[#b42318]">{verifyState.error}</p>
          ) : null}
          {resendState.notice ? (
            <p role="status" className="text-xs font-medium text-[#0e7a6e]">{resendState.notice}</p>
          ) : null}
          {resendState.error ? (
            <p role="alert" className="text-xs font-medium text-[#b42318]">{resendState.error}</p>
          ) : null}
          <button
            type="submit"
            disabled={verifying}
            className="h-10 rounded-full bg-[#14c4b0] text-sm font-semibold text-white disabled:opacity-60"
          >
            {verifying ? "Please wait…" : "Verify email"}
          </button>
        </form>
        <form action={resendAction}>
          <input type="hidden" name="email" value={email} />
          <button type="submit" disabled={resending} className="text-xs font-semibold text-[#0e9b8d] disabled:opacity-60">
            {resending ? "Sending…" : "Resend code"}
          </button>
        </form>
      </div>
    );
  }
  async function verify(event: FormEvent) {
    event.preventDefault();
    setStatus("");
    const result = await authClient.emailOtp.verifyEmail({ email, otp });
    if (result.error) {
      setStatus("That code is not valid. Request a new one if it expired.");
      return;
    }
    window.location.assign(afterAuth);
  }
  async function resend() {
    await authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
    setStatus("If a code can be sent, it is on its way.");
  }
  return (
    <form onSubmit={verify} className="flex flex-col gap-2">
      <label className="text-xs font-semibold text-[#1c3b55]">
        Verification code
        <input
          value={otp}
          onChange={(event) => setOtp(event.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          required
          className={inputClass}
        />
      </label>
      {status ? <p role="status" className="text-xs text-[#0e7a6e]">{status}</p> : null}
      <button type="submit" className="h-10 rounded-full bg-[#0b2c4a] text-sm font-semibold text-white">
        Verify email
      </button>
      <button type="button" onClick={resend} className="text-xs font-semibold text-[#0e9b8d]">
        Resend code
      </button>
    </form>
  );
}

function PasswordInput({
  name,
  autoComplete,
  placeholder,
  compact = false,
}: {
  name: string;
  autoComplete: string;
  placeholder: string;
  compact?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        name={name}
        type={visible ? "text" : "password"}
        required
        minLength={8}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className={`${compact ? compactInputClass : inputClass} pr-12`}
      />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute top-1/2 right-3 -translate-y-1/2 text-[#5c6f80] hover:text-[#0e9b8d]"
      >
        {visible ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </div>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M3 3l18 18" />
      <path d="M10.6 10.6A3 3 0 0 0 13.4 13.4" />
      <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-3.2 4.2" />
      <path d="M6.1 6.1C3.6 7.8 2 12 2 12s3.5 6 10 6c1.5 0 2.9-.3 4.1-.8" />
    </svg>
  );
}

const inputClass =
  "h-10 w-full rounded-lg border border-[#d7e4ec] bg-[#f8fbfc] px-3 text-sm text-[#10253f] outline-none transition placeholder:text-[#93a4b3] focus:border-[#14c4b0] focus:bg-white focus:ring-4 focus:ring-[#14c4b0]/15";

const compactInputClass =
  "h-9 w-full rounded-lg border border-[#d7e4ec] bg-[#f8fbfc] px-3 text-sm text-[#10253f] outline-none transition placeholder:text-[#93a4b3] focus:border-[#14c4b0] focus:bg-white focus:ring-2 focus:ring-[#14c4b0]/15";

function Field({ label, children, delay = 0 }: { label: string; children: ReactNode; delay?: number; compact?: boolean }) {
  return (
    <label className="field-in flex flex-col gap-1.5 text-xs font-semibold text-[#1c3b55]" style={{ animationDelay: `${delay}s` }}>
      {label}
      {children}
    </label>
  );
}
