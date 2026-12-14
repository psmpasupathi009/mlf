"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, Info, SendHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiFetch, getErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils/cn";
import { ChatAvatar } from "@/features/chat/components/chat-avatar";
import { GroupInfoSheet } from "@/features/chat/components/group-info-sheet";
import {
  CHAT_MESSAGE_MAX,
  emitChatChanged,
  type ChatMessageDto,
  type ChatThreadDetail,
} from "@/features/chat/lib/types";
import {
  formatChatDay,
  formatChatTime,
  isSameChatDay,
} from "@/features/chat/lib/format";

const POLL_MS = 4000;

type Props = {
  threadUnitId: string;
  /** Mobile back button. */
  onBack: () => void;
  /** Something changed that the conversation list should reflect. */
  onActivity: () => void;
  /** Thread is gone for me (left / removed). */
  onGone: () => void;
};

type MessagesResponse = {
  /** Null on polls when nothing about the thread changed. */
  thread: ChatThreadDetail | null;
  messages: ChatMessageDto[];
  hasMore: boolean;
};

/** A message on screen: confirmed by the server, or mine still sending / failed. */
type UiMessage = ChatMessageDto & { status?: "sending" | "failed" };

/**
 * Add server messages. A message of mine that the poll returns before my own
 * send call finished replaces its "sending" placeholder instead of showing twice.
 */
function mergeMessages(prev: UiMessage[], next: ChatMessageDto[]): UiMessage[] {
  if (!next.length) return prev;
  const out = [...prev];
  const seen = new Set(prev.map((m) => m.unitId));
  let changed = false;
  for (const m of next) {
    if (seen.has(m.unitId)) continue;
    const pendingIdx = m.fromMe
      ? out.findIndex((x) => x.status === "sending" && x.body === m.body)
      : -1;
    if (pendingIdx >= 0) out[pendingIdx] = m;
    else out.push(m);
    seen.add(m.unitId);
    changed = true;
  }
  return changed ? out : prev;
}

function lastConfirmed(list: UiMessage[]): UiMessage | undefined {
  for (let i = list.length - 1; i >= 0; i--) if (!list[i].status) return list[i];
  return undefined;
}

let localSeq = 0;

export function ChatThreadView({ threadUnitId, onBack, onActivity, onGone }: Props) {
  const [thread, setThread] = useState<ChatThreadDetail | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [draft, setDraft] = useState("");
  const [infoOpen, setInfoOpen] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stickToBottom = useRef(true);
  const preserveFrom = useRef<number | null>(null);
  const messagesRef = useRef<UiMessage[]>([]);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const base = `/api/chat/threads/${threadUnitId}`;

  // Parent passes new callback identities on every render; keep the latest in
  // refs so polling timers are not torn down each time the list refreshes.
  const onActivityRef = useRef(onActivity);
  const onGoneRef = useRef(onGone);
  useEffect(() => {
    onActivityRef.current = onActivity;
    onGoneRef.current = onGone;
  }, [onActivity, onGone]);

  const markRead = useCallback(async () => {
    await apiFetch(`${base}/read`, { method: "POST" });
    emitChatChanged();
  }, [base]);

  // Initial load whenever the open thread changes.
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      setLoading(true);
      setThread(null);
      setMessages([]);
      setDraft("");
    });
    stickToBottom.current = true;
    void apiFetch<MessagesResponse>(`${base}/messages`).then(({ ok, status, data }) => {
      if (cancelled) return;
      setLoading(false);
      if (!ok) {
        if (status === 404) onGoneRef.current();
        else toast.error(getErrorMessage(data as unknown as Record<string, unknown>, "Could not load chat"));
        return;
      }
      setThread(data.thread);
      setMessages(data.messages);
      setHasMore(data.hasMore);
      void markRead().then(() => onActivityRef.current());
      // Desktop: ready to type. (Skip on phones so the keyboard doesn't pop up.)
      if (window.matchMedia("(min-width: 768px)").matches) {
        requestAnimationFrame(() => inputRef.current?.focus());
      }
    });
    return () => {
      cancelled = true;
    };
  }, [base, markRead]);

  // Poll for new messages while the tab is visible.
  useEffect(() => {
    if (loading) return;
    let stopped = false;
    let inFlight = false;
    const tick = async () => {
      // Skip when hidden, or when the previous poll is still running (slow network).
      if (stopped || inFlight || document.hidden) return;
      inFlight = true;
      const last = lastConfirmed(messagesRef.current);
      const qs = last ? `?after=${encodeURIComponent(last.createdAt)}` : "";
      const { ok, status, data } = await apiFetch<MessagesResponse>(
        `${base}/messages${qs}`
      ).finally(() => {
        inFlight = false;
      });
      if (stopped) return;
      if (!ok) {
        if (status === 404) onGoneRef.current();
        return;
      }
      if (data.thread) setThread(data.thread);
      if (data.messages.length) {
        setMessages((prev) => mergeMessages(prev, data.messages));
        if (data.messages.some((m) => !m.fromMe)) {
          void markRead().then(() => onActivityRef.current());
        }
      }
    };
    const timer = setInterval(() => void tick(), POLL_MS);
    const onVisible = () => void tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [base, loading, markRead]);

  // Keep scroll pinned to bottom for new messages; keep position when loading older.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (preserveFrom.current != null) {
      el.scrollTop = el.scrollHeight - preserveFrom.current;
      preserveFrom.current = null;
    } else if (stickToBottom.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  // Grow the composer with its content (capped by max-h via CSS).
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [draft]);

  function onScroll() {
    const el = scrollRef.current;
    if (!el) return;
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  async function loadOlder() {
    const first = messages[0];
    if (!first) return;
    setLoadingOlder(true);
    const { ok, data } = await apiFetch<MessagesResponse>(
      `${base}/messages?before=${encodeURIComponent(first.createdAt)}`
    );
    setLoadingOlder(false);
    if (!ok) return;
    const el = scrollRef.current;
    preserveFrom.current = el ? el.scrollHeight - el.scrollTop : null;
    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m.unitId));
      return [...data.messages.filter((m) => !seen.has(m.unitId)), ...prev];
    });
    setHasMore(data.hasMore);
  }

  // Sends go out one after another (keeps order) while the screen updates at once.
  const sendQueue = useRef<Promise<void>>(Promise.resolve());

  async function deliver(localId: string, body: string) {
    const { ok, data } = await apiFetch<{ message: ChatMessageDto }>(`${base}/messages`, {
      method: "POST",
      json: { body },
    });
    if (!ok || !data?.message) {
      setMessages((prev) =>
        prev.map((m) => (m.unitId === localId ? { ...m, status: "failed" } : m))
      );
      toast.error(getErrorMessage(data as unknown as Record<string, unknown>, "Message not sent"));
      return;
    }
    const real = data.message;
    setMessages((prev) =>
      prev.some((m) => m.unitId === real.unitId)
        ? prev.filter((m) => m.unitId !== localId) // poll already brought it
        : prev.map((m) => (m.unitId === localId ? real : m))
    );
    onActivityRef.current();
  }

  function enqueue(localId: string, body: string) {
    sendQueue.current = sendQueue.current.then(() => deliver(localId, body));
  }

  function send() {
    const body = draft.trim();
    if (!body || !thread) return;
    const localId = `local-${++localSeq}`;
    setMessages((prev) => [
      ...prev,
      {
        unitId: localId,
        kind: "text",
        body,
        fromMe: true,
        senderUnitId: null,
        senderName: null,
        createdAt: new Date().toISOString(),
        status: "sending",
      },
    ]);
    setDraft("");
    stickToBottom.current = true;
    enqueue(localId, body);
  }

  function retry(m: UiMessage) {
    setMessages((prev) =>
      prev.map((x) => (x.unitId === m.unitId ? { ...x, status: "sending" } : x))
    );
    enqueue(m.unitId, m.body);
  }

  function discard(m: UiMessage) {
    setMessages((prev) => prev.filter((x) => x.unitId !== m.unitId));
  }

  const isGroup = thread?.kind === "group";

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Header */}
      <div className="flex shrink-0 items-center gap-2 border-b border-border/80 bg-card px-2 py-2 sm:px-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-9 md:hidden"
          onClick={onBack}
          aria-label="Back to chats"
        >
          <ArrowLeft className="size-5" />
        </Button>
        {thread ? (
          <button
            type="button"
            className={cn(
              "flex min-w-0 flex-1 items-center gap-3 rounded-lg px-1 py-1 text-left",
              isGroup && "hover:bg-muted"
            )}
            onClick={() => isGroup && setInfoOpen(true)}
            disabled={!isGroup}
          >
            <ChatAvatar name={thread.title} seed={thread.other?.unitId ?? thread.unitId} group={isGroup} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-navy">{thread.title}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {isGroup
                  ? thread.members.map((m) => (m.isMe ? "You" : m.name)).join(", ")
                  : thread.subtitle || thread.other?.unitId}
              </span>
            </span>
          </button>
        ) : (
          <span className="flex-1 text-sm text-muted-foreground">Loading…</span>
        )}
        {isGroup ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9"
            onClick={() => setInfoOpen(true)}
            aria-label="Group info"
            title="Group info"
          >
            <Info className="size-5" />
          </Button>
        ) : null}
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="min-h-0 flex-1 overflow-y-auto bg-muted/25 px-3 py-3 sm:px-5"
      >
        {loading ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading messages…</p>
        ) : (
          <div className="mx-auto flex max-w-3xl flex-col gap-1">
            {hasMore ? (
              <div className="flex justify-center pb-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void loadOlder()}
                  disabled={loadingOlder}
                >
                  {loadingOlder ? "Loading…" : "Load older messages"}
                </Button>
              </div>
            ) : null}
            {messages.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No messages yet. Say hello 👋
              </p>
            ) : null}
            {messages.map((m, i) => {
              const prev = messages[i - 1];
              const newDay = !prev || !isSameChatDay(prev.createdAt, m.createdAt);
              const sameSender =
                !newDay && prev && prev.kind === "text" && m.kind === "text" &&
                prev.senderUnitId === m.senderUnitId;
              return (
                <Fragment key={m.unitId}>
                  {newDay ? (
                    <div className="my-2 flex justify-center">
                      <span className="rounded-full bg-card px-3 py-0.5 text-[11px] font-medium text-muted-foreground shadow-sm">
                        {formatChatDay(m.createdAt)}
                      </span>
                    </div>
                  ) : null}
                  {m.kind === "system" ? (
                    <div className="my-1 flex justify-center">
                      <span className="max-w-[85%] rounded-lg bg-amber-50 px-3 py-1 text-center text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                        {m.body}
                      </span>
                    </div>
                  ) : (
                    <div className={cn("flex", m.fromMe ? "justify-end" : "justify-start", !sameSender && "mt-1.5")}>
                      <div
                        className={cn(
                          "max-w-[85%] rounded-2xl px-3 py-1.5 text-sm shadow-sm sm:max-w-[70%]",
                          m.fromMe
                            ? "rounded-br-md bg-emerald-100 text-emerald-950 dark:bg-emerald-900/60 dark:text-emerald-50"
                            : "rounded-bl-md bg-card text-foreground",
                          m.status === "sending" && "opacity-70",
                          m.status === "failed" && "ring-1 ring-destructive/50"
                        )}
                      >
                        {isGroup && !m.fromMe && !sameSender ? (
                          <p className="mb-0.5 text-xs font-semibold text-brand">{m.senderName}</p>
                        ) : null}
                        <p className="whitespace-pre-wrap break-words">{m.body}</p>
                        <p className="mt-0.5 text-right text-[10px] text-muted-foreground">
                          {m.status === "sending"
                            ? "Sending…"
                            : m.status === "failed"
                              ? null
                              : formatChatTime(m.createdAt)}
                        </p>
                        {m.status === "failed" ? (
                          <p className="mt-0.5 flex items-center justify-end gap-2 text-[11px] text-destructive">
                            Not sent
                            <button
                              type="button"
                              className="font-semibold underline-offset-2 hover:underline"
                              onClick={() => retry(m)}
                            >
                              Retry
                            </button>
                            <button
                              type="button"
                              className="text-muted-foreground underline-offset-2 hover:underline"
                              onClick={() => discard(m)}
                            >
                              Delete
                            </button>
                          </p>
                        ) : null}
                      </div>
                    </div>
                  )}
                </Fragment>
              );
            })}
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        className="flex shrink-0 items-end gap-2 border-t border-border/80 bg-card px-2 py-2 sm:px-3"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <textarea
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            }
          }}
          rows={1}
          maxLength={CHAT_MESSAGE_MAX}
          placeholder="Type a message"
          aria-label="Message"
          disabled={loading || !thread}
          className="max-h-32 min-h-11 flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2.5 text-base shadow-sm focus:outline-none focus:ring-2 focus:ring-ring md:text-sm"
        />
        <Button
          type="submit"
          size="icon"
          className="size-11 shrink-0 rounded-full sm:size-11"
          disabled={!draft.trim() || !thread}
          aria-label="Send"
          title="Send (Enter)"
        >
          <SendHorizontal className="size-5" />
        </Button>
      </form>

      {thread && isGroup ? (
        <GroupInfoSheet
          open={infoOpen}
          onOpenChange={setInfoOpen}
          thread={thread}
          onChanged={(t) => {
            setThread(t);
            onActivity();
          }}
          onLeft={onGone}
        />
      ) : null}
    </div>
  );
}
