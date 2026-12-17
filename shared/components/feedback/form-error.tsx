import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type FormErrorProps = {
  children: React.ReactNode;
  className?: string;
  id?: string;
};

/** Accessible inline form / dialog error message. */
export function FormError({ children, className, id }: FormErrorProps) {
  if (!children) return null;
  return (
    <div
      id={id}
      role="alert"
      className={cn(
        "flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/8 px-3 py-2.5 text-sm text-destructive animate-fade-in dark:bg-destructive/15",
        className
      )}
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 leading-snug">{children}</div>
    </div>
  );
}
