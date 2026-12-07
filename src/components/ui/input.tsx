import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex min-h-[var(--touch-target-min)] sm:min-h-0 sm:h-10 w-full min-w-0 max-w-full rounded-[var(--radius-control)] border border-[var(--input-border)] bg-[var(--surface)] px-3 py-2 text-base sm:text-sm text-[var(--foreground)] placeholder:text-[var(--text-muted)] transition-colors hover:border-[var(--input-border-hover)] focus-visible:border-[var(--input-focus-border)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--input-focus-border)] disabled:cursor-not-allowed disabled:bg-[var(--background)] disabled:text-[var(--text-muted)] disabled:opacity-80",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
