// FILE: components/ui/badge.tsx - a small pill label with cva variants (default, secondary,
// destructive, outline). KEYWORDS: cva, VariantProps, a plain function component spreading the rest
// of the div props.
import * as React from "react"
// cva + VariantProps (see button.tsx).
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// Base classes + the four colour variants.
const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground shadow hover:bg-primary/80",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground shadow hover:bg-destructive/80",
        outline: "text-foreground",
      },
    },
    // Default variant.
    defaultVariants: {
      variant: "default",
    },
  }
)

// BadgeProps: normal <div> attributes plus `variant`.
export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

// Badge: picks classes from the variant and lets the caller add more (className last so it can
// override).
function Badge({ className, variant, ...props }: BadgeProps) {
  // RENDER: a <div> with the merged classes and every other prop spread on.
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
