"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiFetch } from "@/lib/api/client";
import { cn } from "@/lib/utils/cn";
import { ChatAvatar } from "@/features/chat/components/chat-avatar";
import {
  CHAT_GROUP_NAME_MAX,
  type ChatContact,
} from "@/features/chat/lib/types";

type Mode =
  | { kind: "direct" }
  | { kind: "group" }
  | { kind: "add"; excludeUnitIds: string[] };

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: Mode;
  busy?: boolean;
  error?: string;
  /** direct: one id. group/add: many ids (+ name for group). */
  onSubmit: (input: { unitIds: string[]; name: string }) => void;
};

/** Pick one person (new chat) or many (new group / add members). */
export function PeoplePickerDialog({
  open,
  onOpenChange,
  mode,
  busy,
  error,
  onSubmit,
}: Props) {
  const [contacts, setContacts] = useState<ChatContact[]>([]);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [localError, setLocalError] = useState("");

  const multi = mode.kind !== "direct";
  const exclude = mode.kind === "add" ? mode.excludeUnitIds : null;

  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => {
      setQ("");
      setPicked([]);
      setName("");
      setLocalError("");
      setLoading(true);
    });
    let cancelled = false;
    void apiFetch<{ contacts: ChatContact[] }>("/api/chat/contacts").then(
      ({ ok, data }) => {
        if (cancelled) return;
        setLoading(false);
        if (ok && Array.isArray(data?.contacts)) setContacts(data.contacts);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [open]);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return contacts
      .filter((c) => !exclude?.includes(c.unitId))
      .filter(
        (c) =>
          !term ||
          c.name.toLowerCase().includes(term) ||
          c.unitId.toLowerCase().includes(term) ||
          (c.designation ?? "").toLowerCase().includes(term)
      );
  }, [contacts, q, exclude]);

  function toggle(unitId: string) {
    if (!multi) {
      onSubmit({ unitIds: [unitId], name: "" });
      return;
    }
    setPicked((prev) =>
      prev.includes(unitId) ? prev.filter((x) => x !== unitId) : [...prev, unitId]
    );
  }

  function submit() {
    setLocalError("");
    if (mode.kind === "group" && !name.trim()) {
      setLocalError("Enter a group name");
      return;
    }
    if (!picked.length) {
      setLocalError("Pick at least one person");
      return;
    }
    onSubmit({ unitIds: picked, name: name.trim() });
  }

  const title =
    mode.kind === "direct"
      ? "New chat"
      : mode.kind === "group"
        ? "New group"
        : "Add members";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm" className="z-[60]">
        <DialogHeader className="border-b border-border/80 px-4 py-3 pr-11 sm:px-5">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {mode.kind === "direct"
              ? "Pick a person to start a private chat."
              : mode.kind === "group"
                ? "Name the group and pick its members. You will be the group admin."
                : "Pick people to add to this group."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid min-h-0 gap-3 overflow-y-auto px-4 py-3 sm:px-5">
          {mode.kind === "group" ? (
            <div className="grid gap-2">
              <Label htmlFor="chat-group-name">
                Group name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="chat-group-name"
                className="h-11"
                value={name}
                maxLength={CHAT_GROUP_NAME_MAX}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Advocates team"
              />
            </div>
          ) : null}

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-10 pl-9"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name, designation or EMP id"
              autoFocus={mode.kind !== "group"}
            />
          </div>

          <ul className="grid max-h-[45dvh] gap-0.5 overflow-y-auto">
            {loading ? (
              <li className="px-2 py-6 text-center text-sm text-muted-foreground">
                Loading…
              </li>
            ) : visible.length === 0 ? (
              <li className="px-2 py-6 text-center text-sm text-muted-foreground">
                No one found.
              </li>
            ) : (
              visible.map((c) => {
                const on = picked.includes(c.unitId);
                return (
                  <li key={c.unitId}>
                    <button
                      type="button"
                      onClick={() => toggle(c.unitId)}
                      disabled={busy}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-muted focus-visible:bg-muted focus-visible:outline-none",
                        on && "bg-brand/5"
                      )}
                    >
                      <ChatAvatar name={c.name} seed={c.unitId} className="size-9" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground">
                          {c.name}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {c.designation || c.unitId}
                        </span>
                      </span>
                      {multi ? (
                        <span
                          className={cn(
                            "inline-flex size-5 shrink-0 items-center justify-center rounded border",
                            on
                              ? "border-brand bg-brand text-white"
                              : "border-input"
                          )}
                        >
                          {on ? <Check className="size-3.5" /> : null}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })
            )}
          </ul>

          {localError || error ? (
            <p className="text-sm text-destructive">{localError || error}</p>
          ) : null}
        </div>

        {multi ? (
          <DialogFooter className="border-t border-border/80 bg-muted/30 px-4 py-3 sm:justify-between sm:px-5">
            <p className="hidden text-xs text-muted-foreground sm:block">
              {picked.length} selected
            </p>
            <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={busy}
              >
                Cancel
              </Button>
              <Button type="button" onClick={submit} disabled={busy}>
                {busy
                  ? "Saving…"
                  : mode.kind === "group"
                    ? "Create group"
                    : "Add"}
              </Button>
            </div>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
