"use server";

import { eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { learnerSessionAllowed } from "@/src/auth/access";
import { auth } from "@/src/auth/auth";
import { authUser } from "@/src/db/auth-schema";
import { learningDb } from "@/src/db/learning/client";
import { appUsers } from "@/src/db/learning/schema";

const maxImageBytes = 1_200_000;

export async function updateProfile(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!learnerSessionAllowed(session) || !session?.user?.email || !session.user.id) redirect("/sign-in");

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const organization = String(formData.get("organization") ?? "").trim();
  const jobTitle = String(formData.get("jobTitle") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  if (name.length < 2 || name.length > 255) redirect("/dashboard?error=name#profile");
  if (phone.length > 32 || organization.length > 255 || jobTitle.length > 255 || city.length > 255) {
    redirect("/dashboard?error=details#profile");
  }

  let image: string | null = null;
  const file = formData.get("image");
  if (file instanceof File && file.size > 0) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > maxImageBytes) {
      redirect("/dashboard?error=image#profile");
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    image = `data:${file.type};base64,${bytes.toString("base64")}`;
  }

  const email = session.user.email.trim().toLowerCase();
  const now = new Date();
  await learningDb
    .update(authUser)
    .set({ name, ...(image ? { image } : {}), updatedAt: now })
    .where(eq(authUser.id, session.user.id));

  const existing = await learningDb
    .select({ id: appUsers.id })
    .from(appUsers)
    .where(sql`lower(${appUsers.email}) = ${email}`)
    .limit(1);
  const profile = {
    name,
    phone: phone || null,
    organization: organization || null,
    jobTitle: jobTitle || null,
    city: city || null,
    updatedAt: now,
  };
  if (existing[0]) {
    await learningDb.update(appUsers).set(profile).where(eq(appUsers.id, existing[0].id));
  } else {
    await learningDb.insert(appUsers).values({ ...profile, email });
  }
  redirect("/dashboard?saved=1");
}

export async function updateAvatar(formData: FormData): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!learnerSessionAllowed(session) || !session?.user?.id) redirect("/sign-in");
  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a photo first." };
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > maxImageBytes) {
    return { ok: false, error: "Use a JPG, PNG, or WebP under 1.2 MB." };
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const image = `data:${file.type};base64,${bytes.toString("base64")}`;
  await learningDb.update(authUser).set({ image, updatedAt: new Date() }).where(eq(authUser.id, session.user.id));
  return { ok: true as const };
}

export async function saveProfileDetails(formData: FormData): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!learnerSessionAllowed(session) || !session?.user?.email || !session.user.id) {
    return { ok: false, error: "Please sign in again." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const organization = String(formData.get("organization") ?? "").trim();
  const jobTitle = String(formData.get("jobTitle") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();

  if (name.length < 2 || name.length > 255) {
    return { ok: false, error: "Name must be at least 2 characters." };
  }
  if (phone.length > 32 || organization.length > 255 || jobTitle.length > 255 || city.length > 255) {
    return { ok: false, error: "One of the fields is too long." };
  }

  let image: string | null = null;
  const file = formData.get("image");
  if (file instanceof File && file.size > 0) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > maxImageBytes) {
      return { ok: false, error: "Use a JPG, PNG, or WebP under 1.2 MB." };
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    image = `data:${file.type};base64,${bytes.toString("base64")}`;
  }

  const email = session.user.email.trim().toLowerCase();
  const now = new Date();
  await learningDb
    .update(authUser)
    .set({ name, ...(image ? { image } : {}), updatedAt: now })
    .where(eq(authUser.id, session.user.id));

  const existing = await learningDb
    .select({ id: appUsers.id })
    .from(appUsers)
    .where(sql`lower(${appUsers.email}) = ${email}`)
    .limit(1);
  const profile = {
    name,
    phone: phone || null,
    organization: organization || null,
    jobTitle: jobTitle || null,
    city: city || null,
    updatedAt: now,
  };
  if (existing[0]) {
    await learningDb.update(appUsers).set(profile).where(eq(appUsers.id, existing[0].id));
  } else {
    await learningDb.insert(appUsers).values({ ...profile, email });
  }
  return { ok: true as const };
}
