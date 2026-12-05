import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/site-header";
import { CapabilitiesMotion } from "@/components/motion/capabilities-motion";
import { PaperImportMotion } from "@/components/motion/paper-import-motion";
import { StoryMotion } from "@/components/motion/story-motion";
import { TemplateMotion } from "@/components/motion/template-motion";
import { ArrowRight } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "Motion Studies Preview",
  description: "Internal preview of Tablory's remaining landing-page motion studies.",
  robots: { index: false, follow: false },
};

const STUDIES = [
  { id: "capabilities", label: "Capabilities" },
  { id: "templates", label: "Templates" },
  { id: "printed-menu", label: "Printed menu" },
  { id: "guest-story", label: "Guest story" },
] as const;

export default function MotionSuitePreviewPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAF8F5] text-[#18181B] selection:bg-[#E15A2B] selection:text-white">
      <SiteHeader />

      <main id="main-content">
        <section className="bg-[#FAF8F5] py-8 sm:py-12 lg:py-14">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div>
                <p className="text-sm font-extrabold text-[#18181B]">Motion review</p>
                <p className="mt-0.5 text-xs leading-5 text-stone-600">
                  Four studies · live landing page unchanged · demo data only
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/motion-preview"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-stone-200 bg-[#FAF8F5] px-3.5 text-xs font-bold text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-950"
                >
                  Hero preview
                </Link>
                <Link
                  href="/motion-preview/workflow"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-stone-200 bg-[#FAF8F5] px-3.5 text-xs font-bold text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-950"
                >
                  Workflow preview
                </Link>
                <Link
                  href="/"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 text-xs font-bold text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-950"
                >
                  Back to landing
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="max-w-3xl">
              <h1 className="text-[2rem] font-semibold leading-[1.08] tracking-[-0.03em] text-[#18181B] sm:text-[2.75rem]">
                The rest of the product, in motion.
              </h1>
              <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-stone-600 sm:text-base">
                Capabilities, menu templates, paper-menu import, and the guest language story.
                Review them together here before any of this reaches the landing page.
              </p>
            </div>

            <nav
              aria-label="Motion studies"
              className="mt-5 flex flex-wrap gap-2 border-y border-stone-200 py-3"
            >
              {STUDIES.map((study) => (
                <a
                  key={study.id}
                  href={`#${study.id}`}
                  className="inline-flex min-h-9 items-center rounded-lg border border-stone-200 bg-white px-3 text-[11px] font-bold text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-950"
                >
                  {study.label}
                </a>
              ))}
            </nav>

            <div className="mt-8 space-y-10">
              <section
                id="capabilities"
                aria-labelledby="capabilities-heading"
                className="scroll-mt-24 border-t border-stone-200 pt-8 first:border-t-0 first:pt-0"
              >
                <div className="max-w-3xl">
                  <h2
                    id="capabilities-heading"
                    className="text-2xl font-semibold leading-tight tracking-[-0.02em] text-[#18181B] sm:text-[1.75rem]"
                  >
                    One restaurant running on one screen.
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-stone-600">
                    Menu, kitchen, table bills, and payments shown as a live operations view — not
                    four disconnected cards.
                  </p>
                </div>
                <CapabilitiesMotion className="mt-5" />
              </section>

              <section
                id="templates"
                aria-labelledby="templates-heading"
                className="scroll-mt-24 border-t border-stone-200 pt-8"
              >
                <div className="max-w-3xl">
                  <h2
                    id="templates-heading"
                    className="text-2xl font-semibold leading-tight tracking-[-0.02em] text-[#18181B] sm:text-[1.75rem]"
                  >
                    The same menu, three different rooms.
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-stone-600">
                    Modern for cafés, Classic for family dining, Minimal for high-volume counters.
                    The data and QR stay the same.
                  </p>
                </div>
                <TemplateMotion className="mt-5" />
              </section>

              <section
                id="printed-menu"
                aria-labelledby="printed-menu-heading"
                className="scroll-mt-24 border-t border-stone-200 pt-8"
              >
                <div className="max-w-3xl">
                  <h2
                    id="printed-menu-heading"
                    className="text-2xl font-semibold leading-tight tracking-[-0.02em] text-[#18181B] sm:text-[1.75rem]"
                  >
                    Your printed menu becomes a live menu.
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-stone-600">
                    Scan the card, review the extracted dishes, translate, and publish to the table
                    QR. No re-typing.
                  </p>
                </div>
                <PaperImportMotion className="mt-5" />
              </section>

              <section
                id="guest-story"
                aria-labelledby="guest-story-heading"
                className="scroll-mt-24 border-t border-stone-200 pt-8"
              >
                <div className="max-w-3xl">
                  <h2
                    id="guest-story-heading"
                    className="text-2xl font-semibold leading-tight tracking-[-0.02em] text-[#18181B] sm:text-[1.75rem]"
                  >
                    The guest reads in their language. The kitchen still gets one clean ticket.
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-stone-600">
                    Language changes on the phone. The table, kitchen ticket, and bill stay
                    consistent for staff.
                  </p>
                </div>
                <StoryMotion className="mt-5" />
              </section>
            </div>

            <div className="mt-10 flex flex-col gap-2 border-t border-stone-200 pt-5 text-[11px] leading-5 text-stone-500 sm:flex-row sm:items-center sm:justify-between sm:text-xs">
              <p>Preview route: /motion-preview/suite · landing page unchanged</p>
              <p>Autoplays in view · pauses offscreen and on hidden tabs · reduced motion starts settled</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
