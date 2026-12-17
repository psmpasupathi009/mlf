import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { fieldControlClasses } from "@/components/ui/field-styles";

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(
  ({ className, ...props }, ref) => (
    <textarea
      className={cn(
        "flex min-h-20 resize-y px-3 py-2 leading-relaxed field-sizing-content",
        fieldControlClasses,
        className
      )}
      ref={ref}
      {...props}
    />
  )
);
Textarea.displayName = "Textarea";

export { Textarea };
