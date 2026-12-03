import Link from "next/link";
import { ChevronRight, Mail } from "@/components/ui/icons";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export interface LegalSectionLink {
  id: string;
  title: string;
}

interface LegalPageShellProps {
  eyebrow: string;
  title: string;
  summary: string;
  updated: string;
  sections: LegalSectionLink[];
  children: React.ReactNode;
}

export function LegalPageShell({
  eyebrow,
  title,
  summary,
  updated,
  sections,
  children,
}: LegalPageShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5] text-stone-900 antialiased">
      <SiteHeader />

      <main className="flex-1">
        <section className="border-b border-stone-200/80 bg-white">
          <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
              <Link href="/" className="transition-colors hover:text-stone-900">
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-stone-300" />
              <span>Legal</span>
              <ChevronRight className="h-3.5 w-3.5 text-stone-300" />
              <span className="text-stone-900">{title}</span>
            </nav>

            <div className="mt-7 max-w-3xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand">
                {eyebrow}
              </p>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-stone-950 sm:text-5xl">
                {title}
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-stone-600 sm:text-base">
                {summary}
              </p>
              <p className="mt-5 text-xs font-medium text-stone-500">
                Last updated: {updated} &middot; Operated by NovaStack Studio (Tablory)
              </p>
            </div>
          </div>
        </section>

        <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12 lg:px-8 lg:py-14">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-400">
              On this page
            </p>
            <nav
              aria-label={`${title} sections`}
              className="mt-3 flex gap-1.5 overflow-x-auto pb-1 scrollbar-none lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0"
            >
              {sections.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="whitespace-nowrap rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-600 transition-colors hover:border-stone-300 hover:text-stone-950 lg:border-0 lg:bg-transparent lg:px-2.5 lg:py-1.5 lg:hover:bg-stone-100"
                >
                  {section.title}
                </a>
              ))}
            </nav>

            <div className="mt-6 hidden rounded-xl border border-stone-200/80 bg-white p-4 lg:block">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand/10 text-brand">
                <Mail className="h-4 w-4" />
              </div>
              <p className="mt-3 text-xs font-bold text-stone-900">Need a hand?</p>
              <p className="mt-1 text-xs leading-5 text-stone-500">
                Email the Tablory team for privacy, billing, or account questions.
              </p>
              <a
                href="mailto:tanujp09@gmail.com"
                className="mt-3 inline-block break-all text-xs font-semibold text-brand underline underline-offset-2"
              >
                tanujp09@gmail.com
              </a>
            </div>
          </aside>

          <article className="min-w-0 rounded-2xl border border-stone-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(24,24,27,0.04)] sm:p-8 lg:p-10">
            <div className="space-y-9">{children}</div>

            <div className="mt-10 flex flex-col gap-4 border-t border-stone-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-5 text-stone-500">
                Questions about this policy? We usually reply within one business day.
              </p>
              <Link
                href="/contact"
                className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-stone-900 px-4 text-xs font-bold text-white transition-colors hover:bg-stone-800"
              >
                Contact Tablory
              </Link>
            </div>
          </article>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

interface LegalSectionProps {
  id: string;
  title: string;
  children: React.ReactNode;
}

export function LegalSection({ id, title, children }: LegalSectionProps) {
  return (
    <section id={id} className="scroll-mt-28">
      <h2 className="text-lg font-bold tracking-tight text-stone-950">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-7 text-stone-600">{children}</div>
    </section>
  );
}
