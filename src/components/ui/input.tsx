import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex min-h-[var(--touch-target-min)] sm:min-h-0 sm:h-10 w-full min-w-0 max-w-full rounded-[var(--radius-control)] border border-[#E7E2DD] bg-white px-3.5 py-2 text-base sm:text-sm text-[#18181B] placeholder:text-[#78716C] transition-colors hover:border-stone-300 focus-visible:border-[#E15A2B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E15A2B]/15 disabled:cursor-not-allowed disabled:bg-[#FAF8F5] disabled:text-[#78716C] disabled:opacity-80",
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
