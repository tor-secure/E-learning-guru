import "server-only";

import { count, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/src/auth/auth";
import { authDb } from "@/src/db/auth-db";
import { authUser } from "@/src/db/auth-schema";
import { learningDb } from "@/src/db/learning/client";
import { adminAuditLog, appAdminGrants } from "@/src/db/learning/schema";

export type AdminActor = { id: string; email: string };

export type AdminAccess =
  | { status: "ok"; actor: AdminActor }
  | { status: "unauthenticated" }
  | { status: "forbidden"; email: string };

/** Safe internal redirect target after admin login. */
export function safeAdminNext(raw: string | null | undefined) {
  const value = String(raw || "").trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("://")) return "/admin";
  if (!value.startsWith("/admin")) return "/admin";
  return value;
}

export async function getAdminAccess(): Promise<AdminAccess> {
  const session = await auth.api.getSession({ headers: await headers() });
  const user = session?.user;
  if (!user?.id || !user.email) return { status: "unauthenticated" };

  await maybeBootstrap(user.id, user.email);

  const roleRows = await learningDb
    .select({ role: appAdminGrants.role })
    .from(appAdminGrants)
    .where(eq(appAdminGrants.authUserId, user.id));

  if (!roleRows.some((row) => row.role === "super_admin")) {
    return { status: "forbidden", email: user.email };
  }

  return { status: "ok", actor: { id: user.id, email: user.email } };
}

export async function requireSuperAdmin(): Promise<AdminActor | null> {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;
  return access.actor;
}

/** Use in /admin layouts: redirects guests to sign-in; blocks non-admin emails. */
export async function requireAdminPage(returnPath = "/admin"): Promise<AdminActor> {
  const access = await getAdminAccess();
  if (access.status === "unauthenticated") {
    redirect(`/sign-in?next=${encodeURIComponent(safeAdminNext(returnPath))}`);
  }
  if (access.status === "forbidden") {
    redirect(`/admin-access-denied?email=${encodeURIComponent(access.email)}`);
  }
  return access.actor;
}

/** Ensures SUPER_ADMIN_EMAIL always has a super_admin grant after verified sign-in. */
async function maybeBootstrap(userId: string, email: string) {
  const allowed = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  if (!allowed || email.trim().toLowerCase() !== allowed) return;
  const verified = await authDb
    .select({ emailVerified: authUser.emailVerified })
    .from(authUser)
    .where(eq(authUser.id, userId))
    .limit(1);
  if (!verified[0]?.emailVerified) return;
  const existing = await learningDb
    .select({ id: appAdminGrants.id })
    .from(appAdminGrants)
    .where(eq(appAdminGrants.authUserId, userId))
    .limit(1);
  if (existing.length > 0) return;
  await learningDb.insert(appAdminGrants).values({ authUserId: userId, role: "super_admin" });
}

export async function writeAudit(actorId: string, action: string, entityType: string, entityId: string, courseId?: string) {
  await learningDb.insert(adminAuditLog).values({
    actorId,
    action,
    entityType,
    entityId,
    courseId: courseId ?? null,
  });
}

export async function countGrants() {
  const rows = await learningDb.select({ value: count() }).from(appAdminGrants);
  return rows[0]?.value ?? 0;
}
