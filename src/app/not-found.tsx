import Link from "next/link";
import { Button } from "@/components/ui/button";
import { TabloryLogo } from "@/components/ui/tablory-logo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F5] px-4 text-center">
      <Link href="/" aria-label="Tablory home" className="inline-flex">
        <TabloryLogo />
      </Link>
      <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-[#C94A1E]">404 · Page not found</p>
      <h1 className="mt-3 max-w-xl font-serif text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
        This table doesn&apos;t exist.
      </h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-stone-600">
        The page you&apos;re looking for may have moved or is no longer available. Head back to the
        homepage or explore the live demo.
      </p>
      <div className="mt-7 flex w-full max-w-sm flex-col gap-3 sm:flex-row sm:justify-center">
        <Button asChild className="h-11 w-full rounded-lg px-5 text-sm font-bold sm:w-auto">
          <Link href="/">Back to homepage</Link>
        </Button>
        <Button variant="outline" asChild className="h-11 w-full rounded-lg px-5 text-sm font-bold sm:w-auto">
          <Link href="/#demo">Explore live demo</Link>
        </Button>
      </div>
    </main>
  );
}
