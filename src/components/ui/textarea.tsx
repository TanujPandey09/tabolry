import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[88px] w-full min-w-0 max-w-full rounded-[var(--radius-control)] bg-[#FAF8F5] px-3.5 py-2.5 text-base sm:text-sm text-stone-900 placeholder:text-stone-400 transition-colors hover:bg-stone-100 focus-visible:outline-none focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
