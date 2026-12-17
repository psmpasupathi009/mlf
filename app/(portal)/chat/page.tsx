import type { Metadata } from "next";
import { Suspense } from "react";
import { getSessionUser } from "@/lib/auth/session-user";
import { ForbiddenState } from "@/shared/components/feedback/forbidden-state";
import { isModuleEnabled } from "@/config/company/modules";
import { isClientOnlyUser } from "@/lib/auth/client-portal";
import { ChatPage } from "@/features/chat/components/chat-page";
import { canCreateGroup } from "@/features/chat/lib/types";

export const metadata: Metadata = { title: "Chat" };

export default async function Page() {
  const user = await getSessionUser();
  if (!user || !isModuleEnabled("chat") || isClientOnlyUser(user.roles)) {
    return <ForbiddenState />;
  }
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
      <ChatPage canCreateGroup={canCreateGroup(user.roles)} />
    </Suspense>
  );
}
