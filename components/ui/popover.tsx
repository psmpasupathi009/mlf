"use client";

import * as React from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { cn } from "@/lib/utils/cn";

const Popover = PopoverPrimitive.Root;
const PopoverTrigger = PopoverPrimitive.Trigger;
const PopoverAnchor = PopoverPrimitive.Anchor;

function PopoverContent({
  className,
  align = "start",
  sideOffset = 4,
  collisionPadding = 12,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        avoidCollisions
        className={cn(
          // z-[300] beats dialog (z-50); width follows trigger but never too narrow on phones
          "z-300 w-(--radix-popover-trigger-width) min-w-0 max-w-[min(100vw-1rem,28rem)] sm:min-w-[min(100vw-1.5rem,12rem)] origin-(--radix-popover-content-transform-origin) rounded-lg border border-border bg-card p-0 text-foreground shadow-xl shadow-black/10 outline-none data-[state=open]:animate-drop-in",
          className
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}

export { Popover, PopoverTrigger, PopoverAnchor, PopoverContent };
