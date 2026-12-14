"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MessageCirclePlus, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch, getErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils/cn";
import { ChatAvatar } from "@/features/chat/components/chat-avatar";
import { ChatThreadView } from "@/features/chat/components/chat-thread-view";
import { PeoplePickerDialog } from "@/features/chat/components/people-picker-dialog";
import { formatListStamp } from "@/features/chat/lib/format";
import type {
  ChatThreadDetail,
  ChatThreadSummary,
} from "@/features/chat/lib/types";

const LIST_POLL_MS = 15_000;

export function ChatPage({ canCreateGroup }: { canCreateGroup: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const active = searchParams.get("t");

  const [threads, setThreads] = useState<ChatThreadSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [picker, setPicker] = useState<"direct" | "group" | null>(null);
  const [pickerBusy, setPickerBusy] = useState(false);
  const [pickerError, setPickerError] = useState("");

  const setActive = useCallback(
    (unitId: string | null) => {
      const sp = new URLSearchParams(searchParams.toString());
      if (unitId) sp.set("t", unitId);
      else sp.delete("t");
      const qs = sp.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const listInFlight = useRef(false);
  const listAgain = useRef(false);
  // One request at a time; a refresh asked for meanwhile (e.g. after sending)
  // runs once more when the current one finishes, so the list never goes stale.
  const loadThreads = useCallback(async () => {
    if (listInFlight.current) {
      listAgain.current = true;
      return;
    }
    listInFlight.current = true;
    try {
      do {
        listAgain.current = false;
        const { ok, data } = await apiFetch<{ threads: ChatThreadSummary[] }>(
          "/api/chat/threads"
        );
        setLoading(false);
        if (ok && Array.isArray(data?.threads)) setThreads(data.threads);
      } while (listAgain.current);
    } finally {
      listInFlight.current = false;
    }
  }, []);

  useEffect(() => {
    void loadThreads();
    const timer = setInterval(() => {
      if (!document.hidden) void loadThreads();
    }, LIST_POLL_MS);
    return () => clearInterval(timer);
  }, [loadThreads]);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return threads;
    return threads.filter(
      (t) =>
        t.title.toLowerCase().includes(term) ||
        (t.lastMessageBody ?? "").toLowerCase().includes(term)
    );
  }, [threads, q]);

  async function onPick({ unitIds, name }: { unitIds: string[]; name: string }) {
    setPickerError("");
    setPickerBusy(true);
    const { ok, data } =
      picker === "group"
        ? await apiFetch<{ thread: ChatThreadDetail }>("/api/chat/groups", {
            method: "POST",
            json: { name, memberUnitIds: unitIds },
          })
        : await apiFetch<{ thread: ChatThreadDetail }>("/api/chat/threads", {
            method: "POST",
            json: { userUnitId: unitIds[0] },
          });
    setPickerBusy(false);
    if (!ok || !data?.thread) {
      setPickerError(
        getErrorMessage(data as unknown as Record<string, unknown>, "Could not open chat")
      );
      return;
    }
    if (picker === "group") toast.success(`Group “${data.thread.title}” created`);
    setPicker(null);
    setThreads((prev) =>
      prev.some((t) => t.unitId === data.thread.unitId) ? prev : [data.thread, ...prev]
    );
    setActive(data.thread.unitId);
    void loadThreads();
  }

  const onGone = useCallback(() => {
    setActive(null);
    void loadThreads();
  }, [loadThreads, setActive]);

  return (
    <div className="-mx-3 -my-4 sm:mx-0 sm:my-0">
      <div className="flex h-[calc(100dvh-4rem)] min-h-[26rem] overflow-hidden border-border/80 bg-card sm:h-[calc(100dvh-8.5rem)] sm:rounded-xl sm:border sm:shadow-sm">
        {/* Conversation list */}
        <aside
          className={cn(
            "flex min-h-0 w-full flex-col border-border/80 md:w-80 md:shrink-0 md:border-r lg:w-96",
            active && "hidden md:flex"
          )}
        >
          <div className="flex shrink-0 items-center justify-between gap-2 px-3 pt-3 pb-2">
            <h1 className="text-lg font-semibold text-navy">Chats</h1>
            <div className="flex gap-1">
              {canCreateGroup ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-9"
                  onClick={() => {
                    setPickerError("");
                    setPicker("group");
                  }}
                  aria-label="New group"
                  title="New group"
                >
                  <Users className="size-5" />
                </Button>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9"
                onClick={() => {
                  setPickerError("");
                  setPicker("direct");
                }}
                aria-label="New chat"
                title="New chat"
              >
                <MessageCirclePlus className="size-5" />
              </Button>
            </div>
          </div>
          <div className="relative shrink-0 px-3 pb-2">
            <Search className="pointer-events-none absolute top-1/2 left-6 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-10 pl-9"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search chats"
              aria-label="Search chats"
            />
          </div>

          <ul className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-2">
            {loading ? (
              <li className="px-3 py-8 text-center text-sm text-muted-foreground">Loading…</li>
            ) : visible.length === 0 ? (
              <li className="px-4 py-10 text-center text-sm text-muted-foreground">
                {threads.length === 0 ? (
                  <>
                    No chats yet.
                    <br />
                    <button
                      type="button"
                      className="mt-2 font-medium text-brand underline-offset-2 hover:underline"
                      onClick={() => setPicker("direct")}
                    >
                      Start a new chat
                    </button>
                  </>
                ) : (
                  "No chats match your search."
                )}
              </li>
            ) : (
              visible.map((t) => (
                <li key={t.unitId}>
                  <button
                    type="button"
                    onClick={() => setActive(t.unitId)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-muted focus-visible:bg-muted focus-visible:outline-none",
                      active === t.unitId && "bg-brand/8 hover:bg-brand/10"
                    )}
                  >
                    <ChatAvatar
                      name={t.title}
                      seed={t.other?.unitId ?? t.unitId}
                      group={t.kind === "group"}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-foreground">
                          {t.title}
                        </span>
                        <span
                          className={cn(
                            "shrink-0 text-[11px]",
                            t.unread ? "font-semibold text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"
                          )}
                        >
                          {formatListStamp(t.lastMessageAt)}
                        </span>
                      </span>
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs text-muted-foreground">
                          {t.lastMessageBody
                            ? `${
                                t.lastSenderName &&
                                (t.kind === "group" || t.lastSenderName === "You")
                                  ? `${t.lastSenderName}: `
                                  : ""
                              }${t.lastMessageBody}`
                            : t.subtitle || "No messages yet"}
                        </span>
                        {t.unread ? (
                          <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 px-1.5 text-[11px] font-semibold leading-5 text-white">
                            {t.unread > 99 ? "99+" : t.unread}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </aside>

        {/* Open conversation */}
        <section className={cn("min-h-0 min-w-0 flex-1", !active && "hidden md:block")}>
          {active ? (
            <ChatThreadView
              key={active}
              threadUnitId={active}
              onBack={() => setActive(null)}
              onActivity={() => void loadThreads()}
              onGone={onGone}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 bg-muted/25 px-6 text-center">
              <div className="h-1 w-10 rounded-full bg-gold/80" aria-hidden />
              <h2 className="text-lg font-semibold text-navy">Office chat</h2>
              <p className="max-w-sm text-sm text-muted-foreground">
                Pick a chat on the left, or start a new private chat
                {canCreateGroup ? " or group" : ""}. Messages are only visible
                to the people in the chat.
              </p>
            </div>
          )}
        </section>
      </div>

      <PeoplePickerDialog
        open={picker !== null}
        onOpenChange={(o) => {
          if (!o) setPicker(null);
        }}
        mode={{ kind: picker === "group" ? "group" : "direct" }}
        busy={pickerBusy}
        error={pickerError}
        onSubmit={(input) => void onPick(input)}
      />
    </div>
  );
}
