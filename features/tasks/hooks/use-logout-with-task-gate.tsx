"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { performLogout } from "@/features/auth/lib/perform-logout";
import { fetchPendingWork } from "@/features/tasks/lib/pending-work-client";
import type { OfficeTaskSummary } from "@/features/tasks/server/serialize";
import { TaskStatusBadge } from "@/features/tasks/components/task-badges";

/**
 * Logout with a soft reminder about incomplete work. Logout is never blocked
 * (the hard gate is HRMS check-out) — so nobody is stranded without an admin.
 */
export function useLogoutWithTaskGate() {
  const router = useRouter();
  const [reminder, setReminder] = useState<OfficeTaskSummary[] | null>(null);
  const [loading, setLoading] = useState(false);

  const finishLogout = useCallback(async () => {
    setLoading(true);
    await performLogout(router);
    setLoading(false);
  }, [router]);

  const requestLogout = useCallback(async () => {
    if (loading) return;
    setLoading(true);
    const pending = await fetchPendingWork();
    setLoading(false);
    // Fail-open: a failed check must never trap the user in the app.
    if (pending.ok && pending.tasks.length > 0) {
      setReminder(pending.tasks);
      return;
    }
    await finishLogout();
  }, [loading, finishLogout]);

  const gate = (
    <Dialog
      open={reminder !== null}
      onOpenChange={(open) => {
        if (!open) setReminder(null);
      }}
    >
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>You still have incomplete work</DialogTitle>
          <DialogDescription>
            {reminder?.length ?? 0} item{reminder?.length === 1 ? "" : "s"} due today or
            earlier. Update progress before you go, or log out anyway.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <ul className="space-y-2">
            {(reminder ?? []).slice(0, 6).map((t) => (
              <li
                key={t.unitId}
                className="flex items-center justify-between gap-2 rounded-lg border border-border/60 px-3 py-2 text-sm"
              >
                <span className="min-w-0 truncate text-navy">{t.title}</span>
                <TaskStatusBadge status={t.status} />
              </li>
            ))}
          </ul>
        </DialogBody>
        <DialogFooter>
          <Button asChild variant="outline" onClick={() => setReminder(null)}>
            <Link href="/tasks?mine=1&tab=pending">Update work</Link>
          </Button>
          <Button
            type="button"
            disabled={loading}
            onClick={() => {
              setReminder(null);
              void finishLogout();
            }}
          >
            {loading ? "Logging out…" : "Log out anyway"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  return { requestLogout, loading, gate };
}
