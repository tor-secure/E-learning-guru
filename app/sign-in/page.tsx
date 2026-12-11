import { Suspense } from "react";

import { safeAdminNext } from "@/src/admin/guard";
import { AuthScreen } from "@/src/auth/auth-screen";

export default function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  return (
    <Suspense fallback={<AuthScreen initialMode="sign-in" />}>
      <SignInContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SignInContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;
  const nextPath =
    next && next.startsWith("/admin")
      ? safeAdminNext(next)
      : next && next.startsWith("/") && !next.startsWith("//")
        ? next
        : undefined;
  return <AuthScreen initialMode="sign-in" errorCode={error} nextPath={nextPath} />;
}
