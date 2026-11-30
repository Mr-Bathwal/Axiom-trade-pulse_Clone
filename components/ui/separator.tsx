// FILE: components/ui/separator.tsx - a thin line (horizontal or vertical) built on Radix
// Separator. KEYWORDS: Radix primitive, `decorative` (true = purely visual, hidden from screen
// readers), orientation prop switching width/height classes.
// 'use client'.
"use client"

import * as React from "react"
// Radix Separator primitive (handles the correct ARIA role).
import * as SeparatorPrimitive from "@radix-ui/react-separator"

import { cn } from "@/lib/utils"

// forwardRef with Radix's own element/prop types so the wrapper stays fully typed.
const Separator = React.forwardRef<
  React.ElementRef<typeof SeparatorPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SeparatorPrimitive.Root>
>(
  (
    // Defaults: horizontal and decorative.
    { className, orientation = "horizontal", decorative = true, ...props },
    ref
  ) => (
    // RENDER: the Radix root with a 1px line sized by orientation.
    <SeparatorPrimitive.Root
      ref={ref}
      decorative={decorative}
      orientation={orientation}
      className={cn(
        "shrink-0 bg-border",
        orientation === "horizontal" ? "h-[1px] w-full" : "h-full w-[1px]",
        className
      )}
      {...props}
    />
  )
)
Separator.displayName = SeparatorPrimitive.Root.displayName

export { Separator }
