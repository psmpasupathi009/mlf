import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { fieldControlClasses } from "@/components/ui/field-styles";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        "flex h-11 px-3 py-2 file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-navy",
        fieldControlClasses,
        className
      )}
      ref={ref}
      {...props}
    />
  )
);
Input.displayName = "Input";

export { Input };
