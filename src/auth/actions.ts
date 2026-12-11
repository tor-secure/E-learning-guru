"use server";

import { createCipheriv, createDecipheriv, createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/src/auth/auth";
import { sendAuthEmail } from "@/src/auth/mail";
import { verifyPassword } from "@/src/auth/password";
import { registerSchema, signInSchema, GENERIC_AUTH_ERROR, GENERIC_SIGNUP, type AuthState } from "@/src/auth/validation";
import { authDb } from "@/src/db/auth-db";
import { authUser, authVerification } from "@/src/db/auth-schema";
import { learningDb } from "@/src/db/learning/client";
import { appUsers } from "@/src/db/learning/schema";

function safeNextPath(raw: FormDataEntryValue | null) {
  const value = String(raw || "").trim();
  if (!value) return "/dashboard";
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("://")) return "/dashboard";
  if (value.startsWith("/admin")) return value === "/admin" || value.startsWith("/admin/") ? value : "/admin";
  return value;
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    phone: formData.get("phone"),
    organization: formData.get("organization"),
    jobTitle: formData.get("jobTitle"),
    city: formData.get("city"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  const { name, email, password, phone, organization, jobTitle, city } = parsed.data;
  const taken = await emailAlreadyRegistered(email);
  if (taken) return { error: "An account with that email already exists." };
  const sent = await storePendingSignup({ name, email, password, phone, organization, jobTitle, city });
  if (!sent) return { error: GENERIC_SIGNUP };
  return { otp: true, email };
}

export async function verifySignup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const otp = String(formData.get("otp") || "").trim();
  if (!email || !/^\d{6}$/.test(otp)) {
    return { otp: true, email, error: "That code is not valid. Request a new one if it expired." };
  }
  const pending = await readPendingSignup(email);
  if (!pending || !otpMatches(email, otp, pending.otpHash)) {
    return { otp: true, email, error: "That code is not valid. Request a new one if it expired." };
  }
  try {
    await auth.api.signUpEmail({
      body: { name: pending.name, email, password: pending.password },
      headers: await headers(),
    });
    await authDb.update(authUser).set({ emailVerified: true }).where(eq(authUser.email, email));
    await saveProfile({
      email,
      name: pending.name,
      phone: pending.phone,
      organization: pending.organization,
      jobTitle: pending.jobTitle,
      city: pending.city,
    });
    await clearPendingSignup(email);
    await auth.api.signInEmail({
      body: { email, password: pending.password },
      headers: await headers(),
    });
  } catch {
    if (await emailAlreadyRegistered(email)) {
      await clearPendingSignup(email);
      return { error: "An account with that email already exists." };
    }
    return { otp: true, email, error: GENERIC_SIGNUP };
  }
  redirect(safeNextPath(formData.get("next")));
}

export async function resendSignup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const pending = await readPendingSignup(email);
  if (!pending) return { otp: true, email, error: "That code is not valid. Request a new one if it expired." };
  const sent = await storePendingSignup(pending);
  if (!sent) return { otp: true, email, error: GENERIC_SIGNUP };
  return { otp: true, email, notice: "A new code is on its way." };
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: GENERIC_AUTH_ERROR };
  const { email, password } = parsed.data;
  const hdrs = await headers();
  const nextPath = safeNextPath(formData.get("next"));
  const first = await passwordSignIn(email, password, hdrs);
  if (first === "ok") redirect(nextPath);
  if (first === "unverified") return { otp: true, email, error: GENERIC_SIGNUP };
  const bridged = await bridgeLegacyPassword(email, password);
  if (!bridged) return { error: GENERIC_AUTH_ERROR };
  const second = await passwordSignIn(email, password, hdrs);
  if (second === "ok") redirect(nextPath);
  return { error: GENERIC_AUTH_ERROR };
}

export async function signOut() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/sign-in");
}

async function passwordSignIn(email: string, password: string, hdrs: Headers): Promise<"ok" | "unverified" | "fail"> {
  try {
    await auth.api.signInEmail({ body: { email, password }, headers: hdrs });
    return "ok";
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/verif/i.test(message)) return "unverified";
    return "fail";
  }
}

async function bridgeLegacyPassword(email: string, password: string) {
  const rows = await learningDb
    .select({ passwordHash: appUsers.passwordHash, name: appUsers.name })
    .from(appUsers)
    .where(eq(appUsers.email, email))
    .limit(1);
  const row = rows[0];
  if (!row?.passwordHash?.startsWith("scrypt$")) return false;
  if (!(await verifyPassword(password, row.passwordHash))) return false;
  try {
    await auth.api.signUpEmail({
      body: { email, password, name: row.name || email },
    });
  } catch {
    return false;
  }
  await authDb.update(authUser).set({ emailVerified: true }).where(eq(authUser.email, email));
  return true;
}

async function emailAlreadyRegistered(email: string) {
  const learners = await learningDb
    .select({ passwordHash: appUsers.passwordHash, googleSub: appUsers.googleSub })
    .from(appUsers)
    .where(eq(appUsers.email, email))
    .limit(1);
  if (learners[0]?.passwordHash || learners[0]?.googleSub) return true;
  try {
    const accounts = await authDb
      .select({ id: authUser.id })
      .from(authUser)
      .where(eq(authUser.email, email))
      .limit(1);
    return accounts.length > 0;
  } catch {
    return false;
  }
}

async function saveProfile(profile: {
  email: string;
  name: string;
  phone: string;
  organization: string;
  jobTitle: string;
  city: string;
}) {
  const existing = await learningDb
    .select({ id: appUsers.id, passwordHash: appUsers.passwordHash })
    .from(appUsers)
    .where(eq(appUsers.email, profile.email))
    .limit(1);
  const row = existing[0];
  if (row?.passwordHash) return;
  if (row) {
    await learningDb
      .update(appUsers)
      .set({ ...profile, updatedAt: new Date() })
      .where(eq(appUsers.id, row.id));
    return;
  }
  await learningDb.insert(appUsers).values(profile);
}

type PendingSignup = {
  name: string;
  email: string;
  password: string;
  phone: string;
  organization: string;
  jobTitle: string;
  city: string;
};

function pendingId(email: string) {
  const digest = createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
  return `pending-signup:${digest}`;
}

function secretKey() {
  return createHash("sha256").update(process.env.BETTER_AUTH_SECRET || "dev").digest();
}

function seal(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secretKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

function openSeal(value: string) {
  const [iv, tag, encrypted] = value.split(".");
  if (!iv || !tag || !encrypted) return "";
  const decipher = createDecipheriv("aes-256-gcm", secretKey(), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(encrypted, "base64url")), decipher.final()]).toString("utf8");
}

function hashOtp(email: string, otp: string) {
  return createHash("sha256").update(`${email.toLowerCase()}:${otp}:${process.env.BETTER_AUTH_SECRET || ""}`).digest("hex");
}

function otpMatches(email: string, otp: string, stored: string) {
  if (!stored || !/^[0-9a-f]+$/i.test(stored) || stored.length % 2 !== 0) return false;
  const next = Buffer.from(hashOtp(email, otp), "hex");
  const prev = Buffer.from(stored, "hex");
  return next.length === prev.length && timingSafeEqual(next, prev);
}

async function storePendingSignup(profile: PendingSignup) {
  const email = profile.email.trim().toLowerCase();
  const otp = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const now = new Date();
  const identifier = pendingId(email);
  await authDb.delete(authVerification).where(eq(authVerification.identifier, identifier));
  await authDb.insert(authVerification).values({
    id: randomBytes(16).toString("hex"),
    identifier,
    value: JSON.stringify({
      name: profile.name,
      phone: profile.phone,
      organization: profile.organization,
      jobTitle: profile.jobTitle,
      city: profile.city,
      password: seal(profile.password),
      otpHash: hashOtp(email, otp),
    }),
    expiresAt: new Date(now.getTime() + 10 * 60 * 1000),
    createdAt: now,
    updatedAt: now,
  });
  try {
    await sendAuthEmail(email, otp, "email-verification");
    return true;
  } catch {
    await authDb.delete(authVerification).where(eq(authVerification.identifier, identifier));
    return false;
  }
}

async function readPendingSignup(email: string): Promise<(PendingSignup & { otpHash: string }) | null> {
  const identifier = pendingId(email);
  const rows = await authDb.select().from(authVerification).where(eq(authVerification.identifier, identifier)).limit(1);
  const row = rows[0];
  if (!row) return null;
  if (row.expiresAt.getTime() < Date.now()) {
    await clearPendingSignup(email);
    return null;
  }
  try {
    const parsed = JSON.parse(row.value) as {
      name: string;
      phone: string;
      organization: string;
      jobTitle: string;
      city: string;
      password: string;
      otpHash: string;
    };
    return {
      email,
      name: parsed.name,
      phone: parsed.phone,
      organization: parsed.organization,
      jobTitle: parsed.jobTitle,
      city: parsed.city,
      password: openSeal(parsed.password),
      otpHash: parsed.otpHash,
    };
  } catch {
    return null;
  }
}

async function clearPendingSignup(email: string) {
  await authDb.delete(authVerification).where(eq(authVerification.identifier, pendingId(email)));
}
