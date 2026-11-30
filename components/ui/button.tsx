// FILE: components/ui/button.tsx - THE shadcn/ui BUTTON: class-variance-authority (cva) variants +
// Radix Slot (`asChild`) + forwardRef
// KEYWORDS: cva (declares variant/size class sets and defaults), VariantProps (derives prop types
// from the cva config), React.forwardRef (so a parent can get the real <button> DOM node),
// Slot/asChild (render as another element, e.g. a Link, while keeping button styles), cn() to merge
// caller classes.
// WHY shadcn-style (cross-Q): the component source is copied INTO the repo (not an npm black box),
// so it can be restyled freely; Radix/cva supply behaviour and variants.
// React for types and forwardRef.
import * as React from "react";
// Slot: a Radix helper that merges its props onto its single child instead of rendering its own
// element.
import { Slot } from "@radix-ui/react-slot";
// cva builds a function that returns a class string for a chosen variant; VariantProps turns that
// config into TypeScript prop types.
import { cva, type VariantProps } from "class-variance-authority";
// cn(): merge/dedupe Tailwind classes.
import { cn } from "@/lib/utils";

// buttonVariants(...): the first string is the BASE classes every button shares (layout, focus
// ring, disabled styles).
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-1 disabled:pointer-events-none disabled:opacity-50",
  {
    // `variants`: each axis (variant, size) maps a name to its class string.
    variants: {
      // Colour/style variants: default, destructive, outline, secondary, ghost, link.
      variant: {
        default: "bg-primary text-primary-foreground shadow hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline: "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      // Size variants: default, sm, lg and icon (square).
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9",
      },
    },
    // Defaults used when a prop is omitted.
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

// ButtonProps = every native <button> attribute + the variant/size props + `asChild`.
export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  // asChild: when true, render the child element (e.g. <Link>) with the button's classes instead of
  // a <button>.
  asChild?: boolean;
}

// forwardRef gives callers access to the underlying DOM element via `ref`.
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  // Split out our own props; everything else (`...props`: onClick, disabled, type ...) is passed
  // straight through.
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    // Choose what to render: Radix Slot or a plain 'button'.
    const Comp = asChild ? Slot : "button";
    // RENDER: one element with classes = cva(variant,size) merged with the caller's className.
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
// displayName: the name shown in React DevTools (forwardRef would otherwise show as ForwardRef).
Button.displayName = "Button";

// Export the component AND `buttonVariants` so other elements (links) can borrow the styles.
export { Button, buttonVariants };
