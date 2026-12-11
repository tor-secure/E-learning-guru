"use client";

import { useState } from "react";
import Link from "next/link";

import { authClient } from "@/src/auth/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function sendCode(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    await authClient.emailOtp.sendVerificationOtp({ email, type: "forget-password" });
    setStatus("If this address can be reset, a code is on its way.");
  }

  async function reset(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const result = await authClient.emailOtp.resetPassword({ email, otp, password });
    if (result.error) {
      setError("That code is not valid or the password is too short.");
      return;
    }
    window.location.assign("/sign-in");
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-4 px-6">
      <h1 className="text-2xl font-extrabold text-[#10253f]">Forgot password</h1>
      <form onSubmit={sendCode} className="flex flex-col gap-3">
        <label className="text-xs font-semibold text-[#1c3b55]">
          Email
          <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required className="mt-1 h-10 w-full rounded-lg border border-[#d7e4ec] px-3 text-sm" />
        </label>
        <button className="h-10 rounded-full bg-[#14c4b0] text-sm font-semibold text-white">Email reset code</button>
      </form>
      <form onSubmit={reset} className="flex flex-col gap-3">
        <label className="text-xs font-semibold text-[#1c3b55]">
          Code
          <input value={otp} onChange={(event) => setOtp(event.target.value)} inputMode="numeric" pattern="\d{6}" maxLength={6} required className="mt-1 h-10 w-full rounded-lg border border-[#d7e4ec] px-3 text-sm" />
        </label>
        <label className="text-xs font-semibold text-[#1c3b55]">
          New password
          <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" minLength={8} required className="mt-1 h-10 w-full rounded-lg border border-[#d7e4ec] px-3 text-sm" />
        </label>
        {status ? <p role="status" className="text-sm text-[#0e7a6e]">{status}</p> : null}
        {error ? <p role="alert" className="text-sm text-[#b42318]">{error}</p> : null}
        <button className="h-10 rounded-full bg-[#0b2c4a] text-sm font-semibold text-white">Update password</button>
      </form>
      <Link href="/sign-in" className="text-sm font-semibold text-[#0e9b8d]">Back to login</Link>
    </main>
  );
}
