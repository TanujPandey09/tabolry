import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-control)] text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.99]",
  {
    variants: {
      variant: {
        default: "bg-stone-900 text-white shadow-2xs hover:bg-stone-800",
        brand: "bg-brand text-brand-foreground shadow-2xs hover:bg-brand-hover",
        destructive: "bg-red-600 text-white shadow-2xs hover:bg-red-700",
        outline:
          "border border-[var(--input-border)] bg-[var(--surface)] text-stone-800 hover:border-[var(--input-border-hover)] hover:bg-stone-50 hover:text-stone-900",
        secondary: "bg-stone-100 text-stone-900 hover:bg-stone-200/80",
        ghost: "text-stone-700 hover:bg-stone-100 hover:text-stone-900",
        link: "text-brand underline-offset-4 hover:underline",
      },
      size: {
        default: "min-h-[var(--touch-target-min)] sm:min-h-0 sm:h-10 px-4 py-2",
        sm: "min-h-[var(--touch-target-min)] sm:min-h-0 sm:h-8 px-3 text-xs",
        lg: "min-h-[var(--touch-target-min)] sm:h-11 px-6 text-base",
        icon: "min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)] sm:min-h-0 sm:min-w-0 sm:h-9 sm:w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
