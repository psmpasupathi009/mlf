"use client";

import * as React from "react";
import { AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils/cn";

type FieldProps = {
  label: React.ReactNode;
  /** id of the control — links the label, hint and error to it. */
  htmlFor?: string;
  /** Adds a red asterisk after the label. */
  required?: boolean;
  /** Adds a muted "(optional)" after the label. */
  optional?: boolean;
  /** Short help text under the control. */
  hint?: React.ReactNode;
  /** Error under the control; also sets aria-invalid on a direct child control. */
  error?: React.ReactNode;
  /** Extra content on the right of the label row (e.g. a counter or link). */
  labelAside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
};

/**
 * One form row: label → control → hint / error.
 * Use everywhere instead of hand-rolled `grid gap-2` + Label blocks so every
 * form shares spacing, required / optional markers and error styling.
 */
export function Field({
  label,
  htmlFor,
  required,
  optional,
  hint,
  error,
  labelAside,
  className,
  children,
}: FieldProps) {
  const autoId = React.useId();
  // A lone <Input>/<Textarea> without an id gets one, so clicking the label
  // focuses it and screen readers announce the label.
  const lone =
    React.isValidElement<Record<string, unknown>>(children) &&
    (children.type === Input || children.type === Textarea)
      ? children
      : null;
  const ownId = lone ? (lone.props.id as string | undefined) : undefined;
  const controlId = htmlFor ?? (lone ? (ownId ?? autoId) : undefined);
  const hintId = controlId && hint ? `${controlId}-hint` : undefined;
  const errorId = controlId && error ? `${controlId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  // Wire a11y attrs onto a single direct child control when possible.
  const control =
    React.isValidElement<Record<string, unknown>>(children) &&
    typeof children.type !== "symbol" &&
    (error || describedBy || (lone && !ownId))
      ? React.cloneElement(children, {
          ...(lone && !ownId ? { id: controlId } : null),
          "aria-invalid": error ? true : children.props["aria-invalid"],
          "aria-describedby":
            [children.props["aria-describedby"], describedBy]
              .filter(Boolean)
              .join(" ") || undefined,
        })
      : children;

  return (
    <div className={cn("grid min-w-0 content-start gap-1.5", className)}>
      <div className="flex min-h-5 items-center justify-between gap-2">
        <Label htmlFor={controlId} className="gap-1 text-sm font-medium text-foreground">
          {label}
          {required ? (
            <span className="text-destructive" aria-hidden>
              *
            </span>
          ) : null}
          {optional ? (
            <span className="font-normal text-muted-foreground">(optional)</span>
          ) : null}
        </Label>
        {labelAside ? (
          <div className="shrink-0 text-xs text-muted-foreground">{labelAside}</div>
        ) : null}
      </div>
      {control}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-start gap-1.5 text-xs font-medium text-destructive animate-fade-in"
        >
          <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs leading-relaxed text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Titled group of fields inside long forms (e.g. "Contact", "Address"). */
export function FieldSection({
  title,
  description,
  className,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("grid min-w-0 gap-4", className)}>
      <div className="space-y-0.5 border-b border-border/70 pb-2">
        <h3 className="text-sm font-semibold text-navy">{title}</h3>
        {description ? (
          <p className="text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}
