// FILE: components/ui/checkbox.tsx - an accessible checkbox on Radix Checkbox (keyboard + ARIA
// included). KEYWORDS: Radix Root/Indicator parts, peer classes, Lucide Check icon shown only when
// checked.
// 'use client'.
"use client"

import * as React from "react"
// Radix Checkbox primitive.
import * as CheckboxPrimitive from "@radix-ui/react-checkbox"
import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

// forwardRef with Radix's types.
const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(({ className, ...props }, ref) => (
  // Root: the clickable box; `data-[state=checked]` styles (in the long class string) colour it
  // when checked.
  <CheckboxPrimitive.Root
    ref={ref}
    className={cn(
      "grid place-content-center peer h-4 w-4 shrink-0 rounded-sm border border-primary shadow focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground",
      className
    )}
    {...props}
  >
    {/* Indicator: Radix renders this child ONLY when the box is checked. */}
    <CheckboxPrimitive.Indicator
      className={cn("grid place-content-center text-current")}
    >
      {/* The tick icon. */}
      <Check className="h-4 w-4" />
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
))
Checkbox.displayName = CheckboxPrimitive.Root.displayName

export { Checkbox }
