
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { TabloryLogo } from "@/components/ui/tablory-logo";

interface AuthShellProps {
  eyebrow?: string;
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({
  title,
  description,
  children,
  footer,
}: AuthShellProps) {
  return (
    <div className="grid h-dvh w-full overflow-hidden bg-background text-foreground lg:grid-cols-[60%_40%]">

      {/* Left Image Panel — 60% */}
      <aside className="relative hidden h-full min-h-0 overflow-hidden bg-[#18181B] lg:block">

        <Image
          src="/assets/landing/hero-indian-table.jpg"
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 60vw, 1px"
          className="object-cover object-center"
        />

        {/* <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/35" /> */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0
             bg-gradient-to-t
             from-black/80
             via-black/5
             to-black/15"
        />

        {/* Logo */}
        <div className="absolute left-10 top-10 z-20 xl:left-14 xl:top-12">
          <Link
            href="/"
            aria-label="Tablory home"
            className="inline-flex items-center rounded-xl
               bg-[#FAF8F5] px-4 py-3
               shadow-sm transition-opacity
               hover:opacity-95"
          >
            <TabloryLogo size="md" />
          </Link>
        </div>

        {/* Brand Content */}
        <div className="absolute bottom-10 left-10 right-10 z-10 xl:bottom-12 xl:left-14">
          <h2 className="font-serif text-4xl font-normal leading-tight text-white xl:text-5xl">
            Every table has a story.
          </h2>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80">
            Built for restaurants that care about every
            guest, every order and every experience.
          </p>
        </div>
      </aside>

      {/* Right Authentication Panel — 40% */}
      <main className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden px-4 min-[360px]:px-6 py-4 min-[360px]:py-5 sm:px-10 lg:px-8 xl:px-12">

        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-2 lg:justify-end">
          <Link
            href="/"
            aria-label="Tablory home"
            className="inline-flex min-h-[var(--touch-target-min)] items-center lg:hidden"
          >
            <TabloryLogo size="sm" />
          </Link>

          <Link
            href="/"
            className="inline-flex min-h-[var(--touch-target-min)] items-center px-1 text-sm font-medium text-stone-500 transition-colors hover:text-foreground"
          >
            Back to home
          </Link>
        </header>

        {/* Form Area */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto py-4">

          <div className="mx-auto my-auto w-full max-w-[420px]">

            <div className="mb-6">
              <h1 className="text-[clamp(1.625rem,5.5vw,1.875rem)] font-semibold leading-tight tracking-[-0.035em]">
                {title}
              </h1>

              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                {description}
              </p>
            </div>

            {children}

            {footer && (
              <div className="mt-5">
                {footer}
              </div>
            )}

          </div>
        </div>

        {/* Footer */}
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-3 text-xs text-stone-500">

          <Link
            href="/contact"
            className="transition-colors hover:text-foreground"
          >
            Need help?
          </Link>

          <div className="flex items-center gap-4">
            <Link
              href="/terms"
              className="hover:text-foreground"
            >
              Terms
            </Link>

            <Link
              href="/privacy"
              className="hover:text-foreground"
            >
              Privacy
            </Link>
          </div>

        </footer>
      </main>
    </div>
  );
}
