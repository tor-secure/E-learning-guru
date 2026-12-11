import type { ReactNode } from "react";
import { Suspense } from "react";

import { requireAdminPage } from "@/src/admin/guard";

/** Every /admin route requires a signed-in Super Admin grant — not just any logged-in email. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-[#5c6f80]">Checking admin access…</p>}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}

async function AdminGate({ children }: { children: ReactNode }) {
  await requireAdminPage("/admin");
  return children;
}
