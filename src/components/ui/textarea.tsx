import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[88px] w-full min-w-0 max-w-full rounded-[var(--radius-control)] border border-[var(--input-border)] bg-[var(--surface)] px-3 py-2.5 text-base sm:text-sm text-[var(--foreground)] placeholder:text-[var(--text-muted)] transition-colors hover:border-[var(--input-border-hover)] focus-visible:border-[var(--input-focus-border)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--input-focus-border)] disabled:cursor-not-allowed disabled:bg-[var(--background)] disabled:text-[var(--text-muted)] disabled:opacity-80",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
