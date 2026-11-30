// FILE: components/ui/skeleton.tsx - the grey pulsing placeholder box used by the loading
// skeletons. KEYWORDS: Tailwind `animate-pulse`, className merge, spreading div props.
import { cn } from "@/lib/utils"

// Skeleton: renders a rounded translucent block that fades in and out (CSS animation) to signal
// 'loading'.
function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  // RENDER: one <div>; size/shape come from the className the caller passes (h-4 w-24 ...).
  return (
    <div
      className={cn("animate-pulse rounded-md bg-primary/10", className)}
      {...props}
    />
  )
}

export { Skeleton }
