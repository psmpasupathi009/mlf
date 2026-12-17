/**
 * Shared look for every text-like control (Input, Textarea, SelectTrigger,
 * picker triggers) so all forms read as one system.
 * - hover: border darkens slightly
 * - focus: soft brand ring
 * - aria-invalid: red border + ring (set by <Field error>)
 */
export const fieldControlClasses =
  "w-full min-w-0 rounded-md border border-input bg-card text-base text-foreground shadow-xs transition-[border-color,box-shadow,background-color] duration-150 outline-none placeholder:text-muted-foreground/80 hover:border-navy/30 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:bg-muted/50 disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/15 md:text-sm dark:bg-background/40";
