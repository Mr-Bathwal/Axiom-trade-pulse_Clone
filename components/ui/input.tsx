// FILE: components/ui/input.tsx - the styled text input. KEYWORDS: forwardRef (callers/forms can
// focus it), React.ComponentProps<'input'> (all native input attributes), cn() merge.
import * as React from "react"

import { cn } from "@/lib/utils"

// forwardRef<HTMLInputElement, ...>: the ref gives access to the real <input> DOM node.
const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  // Pull out `className` and `type`; everything else is spread through.
  ({ className, type, ...props }, ref) => {
    // RENDER: a native <input> with Tailwind classes (height, border, focus ring,
    // disabled/placeholder states) merged with className.
    return (
      <input
        type={type}
        className={cn(
          "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
// displayName for DevTools.
Input.displayName = "Input"

export { Input }
