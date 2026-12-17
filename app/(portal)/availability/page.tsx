import type { Metadata } from "next";
import { getSessionUser } from "@/lib/auth/session-user";
import { ForbiddenState } from "@/shared/components/feedback/forbidden-state";
import { AvailabilityPage } from "@/features/availability/components/availability-page";
import { isModuleEnabled } from "@/config/company/modules";
import { isClientOnlyUser } from "@/lib/auth/client-portal";

export const metadata: Metadata = { title: "Availability" };

export default async function Page() {
  const user = await getSessionUser();
  if (
    !user ||
    isClientOnlyUser(user.roles) ||
    !isModuleEnabled("appointments") ||
    !user.permissions.includes("appointments.view")
  ) {
    return <ForbiddenState />;
  }
  return <AvailabilityPage user={user} />;
}
