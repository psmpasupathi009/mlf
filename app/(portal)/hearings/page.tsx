import type { Metadata } from "next";
import { Suspense } from "react";
import { getSessionUser } from "@/lib/auth/session-user";
import { ForbiddenState } from "@/shared/components/feedback/forbidden-state";
import { HearingsPage } from "@/features/hearings/components/hearings-page";
import { isModuleEnabled } from "@/config/company/modules";
import { isClientOnlyUser } from "@/lib/auth/client-portal";

export const metadata: Metadata = { title: "Hearings" };

export default async function Page() {
  const user = await getSessionUser();
  if (
    !user ||
    !isModuleEnabled("cases") ||
    !user.permissions.includes("cases.view") ||
    isClientOnlyUser(user.roles)
  ) {
    return <ForbiddenState />;
  }
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
      <HearingsPage user={user} />
    </Suspense>
  );
}
