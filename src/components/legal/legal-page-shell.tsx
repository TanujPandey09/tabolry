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

      <main className="min-w-0 flex-1">
        <section className="border-b border-[#E7E2DD] bg-white">
          <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#78716C]"
            >
              <Link href="/" className="transition-colors hover:text-[#18181B]">
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-stone-300" />
              <span>Legal</span>
              <ChevronRight className="h-3.5 w-3.5 text-stone-300" />
              <span className="text-[#18181B]">{title}</span>
            </nav>

            <div className="mt-5 max-w-3xl sm:mt-7">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E15A2B]">
                {eyebrow}
              </p>
              <h1 className="mt-2.5 text-[length:var(--text-marketing-h2)] font-semibold leading-[1.08] tracking-[-0.035em] text-[#18181B]">
                {title}
              </h1>
              <p className="mt-3.5 max-w-2xl text-[15px] leading-[1.65] text-[#57534E] sm:mt-4 sm:text-base sm:leading-7">
                {summary}
              </p>
              <p className="mt-4 text-xs font-medium text-[#78716C] sm:mt-5">
                Last updated: {updated} &middot; Operated by NovaStack Studio (Tablory)
              </p>
            </div>
          </div>
        </section>

        <div className="mx-auto grid w-full max-w-[1280px] min-w-0 gap-6 px-4 py-7 sm:px-6 sm:py-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12 lg:px-8 lg:py-14">
          <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#78716C]">
              On this page
            </p>
            <nav
              aria-label={`${title} sections`}
              className="mt-2.5 flex max-w-full gap-1.5 overflow-x-auto pb-1 scrollbar-none lg:mt-3 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0"
            >
              {sections.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="inline-flex min-h-[var(--touch-target-min)] lg:min-h-0 items-center whitespace-nowrap rounded-xl border border-[#E7E2DD] bg-white px-3.5 py-2 text-xs font-semibold text-[#57534E] transition-colors hover:border-stone-300 hover:text-[#18181B] lg:rounded-lg lg:border-0 lg:bg-transparent lg:px-2.5 lg:py-1.5 lg:hover:bg-stone-200/50"
                >
                  {section.title}
                </a>
              ))}
            </nav>

            <div className="mt-6 hidden rounded-2xl border border-[#E7E2DD] bg-white p-4 lg:block">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FDF0E9] text-[#E15A2B]">
                <Mail className="h-4 w-4" />
              </div>
              <p className="mt-3 text-xs font-bold text-[#18181B]">Need a hand?</p>
              <p className="mt-1 text-xs leading-5 text-[#57534E]">
                Email the Tablory team for privacy, billing, or account questions.
              </p>
              <a
                href="mailto:tanujp09@gmail.com"
                className="mt-3 inline-block break-all text-xs font-semibold text-[#E15A2B] underline underline-offset-2"
              >
                tanujp09@gmail.com
              </a>
            </div>
          </aside>

          <article className="min-w-0 rounded-2xl border border-[#E7E2DD] bg-white p-4 min-[360px]:p-5 shadow-[0_1px_2px_rgba(24,24,27,0.03)] sm:p-8 lg:p-10">
            <div className="space-y-8 sm:space-y-9">{children}</div>

            <div className="mt-10 flex flex-col gap-4 border-t border-[#E7E2DD] pt-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#18181B]">Questions about this policy?</p>
                <p className="mt-0.5 text-xs leading-5 text-[#78716C]">
                  We usually reply within one business day via email.
                </p>
              </div>
              <Link
                href="/contact"
                className="inline-flex min-h-[var(--touch-target-min)] sm:min-h-[40px] shrink-0 items-center justify-center rounded-xl bg-[#18181B] px-5 text-xs font-bold text-white transition-colors hover:bg-[#2a2a2f]"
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
    <section id={id} className="min-w-0 scroll-mt-28">
      <h2 className="text-[length:var(--text-app-section)] font-bold tracking-tight text-[#18181B]">
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-[15px] leading-[1.7] text-[#44403C] break-words">
        {children}
      </div>
    </section>
  );
}
