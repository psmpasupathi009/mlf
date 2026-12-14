"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { LogOut, MoreVertical, Pencil, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiFetch, getErrorMessage } from "@/lib/api/client";
import { ChatAvatar } from "@/features/chat/components/chat-avatar";
import { PeoplePickerDialog } from "@/features/chat/components/people-picker-dialog";
import {
  CHAT_GROUP_NAME_MAX,
  type ChatMemberDto,
  type ChatThreadDetail,
} from "@/features/chat/lib/types";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  thread: ChatThreadDetail;
  /** Group changed (renamed / members) — fresh detail from the API. */
  onChanged: (thread: ChatThreadDetail) => void;
  /** I left the group. */
  onLeft: () => void;
};

/** Group details: rename, members, add / remove, admins, leave. */
export function GroupInfoSheet({ open, onOpenChange, thread, onChanged, onLeft }: Props) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(thread.title);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");

  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => {
      setEditing(false);
      setName(thread.title);
    });
  }, [open, thread.title]);

  const base = `/api/chat/groups/${thread.unitId}`;

  async function run(
    path: string,
    method: string,
    json?: Record<string, unknown>
  ): Promise<{ thread?: ChatThreadDetail; left?: boolean } | null> {
    setBusy(true);
    const { ok, data } = await apiFetch<{ thread?: ChatThreadDetail; left?: boolean }>(
      path,
      { method, json }
    );
    setBusy(false);
    if (!ok) {
      toast.error(getErrorMessage(data as unknown as Record<string, unknown>, "Something went wrong"));
      return null;
    }
    if (data?.thread) onChanged(data.thread);
    return data ?? {};
  }

  async function saveName() {
    const n = name.trim();
    if (!n) return;
    const res = await run(base, "PATCH", { name: n });
    if (res) setEditing(false);
  }

  async function addMembers(unitIds: string[]) {
    setAddError("");
    setBusy(true);
    const { ok, data } = await apiFetch<{ thread?: ChatThreadDetail }>(
      `${base}/members`,
      { method: "POST", json: { memberUnitIds: unitIds } }
    );
    setBusy(false);
    if (!ok) {
      setAddError(getErrorMessage(data as unknown as Record<string, unknown>, "Could not add"));
      return;
    }
    if (data?.thread) onChanged(data.thread);
    setAdding(false);
    toast.success("Members added");
  }

  async function memberAction(m: ChatMemberDto, action: "remove" | "admin" | "member") {
    const path = `${base}/members/${m.unitId}`;
    if (action === "remove") {
      if (!window.confirm(`Remove ${m.name} from the group?`)) return;
      await run(path, "DELETE");
    } else {
      await run(path, "PATCH", { role: action });
    }
  }

  async function leave() {
    if (!window.confirm("Leave this group? You will stop getting its messages.")) return;
    const me = thread.members.find((m) => m.isMe);
    if (!me) return;
    const res = await run(`${base}/members/${me.unitId}`, "DELETE");
    if (res?.left) {
      toast.success("You left the group");
      onOpenChange(false);
      onLeft();
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" size="detail">
        <SheetHeader className="border-b border-border/80 px-4 py-4 pr-12 sm:px-5">
          <SheetTitle>Group info</SheetTitle>
          <SheetDescription>{thread.subtitle}</SheetDescription>
        </SheetHeader>

        <div className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto px-4 py-4 sm:px-5">
          <div className="flex items-center gap-3">
            <ChatAvatar name={thread.title} seed={thread.unitId} group className="size-12" />
            {editing ? (
              <form
                className="flex min-w-0 flex-1 gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveName();
                }}
              >
                <Input
                  className="h-10"
                  value={name}
                  maxLength={CHAT_GROUP_NAME_MAX}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
                <Button type="submit" size="sm" disabled={busy || !name.trim()}>
                  Save
                </Button>
              </form>
            ) : (
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <h3 className="truncate text-base font-semibold text-navy">{thread.title}</h3>
                {thread.iAmAdmin ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    onClick={() => setEditing(true)}
                    aria-label="Rename group"
                    title="Rename group"
                  >
                    <Pencil className="size-4" />
                  </Button>
                ) : null}
              </div>
            )}
          </div>

          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-foreground">
                {thread.members.length} members
              </h4>
              {thread.iAmAdmin ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setAddError("");
                    setAdding(true);
                  }}
                  disabled={busy}
                >
                  <UserPlus className="size-4" />
                  Add
                </Button>
              ) : null}
            </div>
            <ul className="grid gap-0.5">
              {thread.members.map((m) => (
                <li key={m.unitId} className="flex items-center gap-3 rounded-lg px-1 py-1.5">
                  <ChatAvatar name={m.name} seed={m.unitId} className="size-9" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {m.isMe ? "You" : m.name}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {m.designation || m.unitId}
                    </span>
                  </span>
                  {m.role === "admin" ? <Badge variant="success">Group admin</Badge> : null}
                  {thread.iAmAdmin && !m.isMe ? (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`Options for ${m.name}`}
                          disabled={busy}
                        >
                          <MoreVertical className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="z-[70]">
                        {m.role === "admin" ? (
                          <DropdownMenuItem onSelect={() => void memberAction(m, "member")}>
                            Remove as group admin
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem onSelect={() => void memberAction(m, "admin")}>
                            Make group admin
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => void memberAction(m, "remove")}
                        >
                          Remove from group
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>

          <Button
            type="button"
            variant="outline"
            className="justify-start text-destructive hover:text-destructive"
            onClick={() => void leave()}
            disabled={busy}
          >
            <LogOut className="size-4" />
            Leave group
          </Button>
        </div>

        <PeoplePickerDialog
          open={adding}
          onOpenChange={setAdding}
          mode={{ kind: "add", excludeUnitIds: thread.members.map((m) => m.unitId) }}
          busy={busy}
          error={addError}
          onSubmit={({ unitIds }) => void addMembers(unitIds)}
        />
      </SheetContent>
    </Sheet>
  );
}
