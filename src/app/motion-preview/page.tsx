import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { SiteHeader } from "@/components/layout/site-header";
import { HeroProductMotion } from "@/components/motion/hero-product-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, Check } from "@/components/ui/icons";

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://www.tablory.online").replace(/\/$/, "");
const DEMO_URL = `${APP_URL}/menu/spice-garden-demo`;

export const metadata: Metadata = {
  title: "Hero Motion Preview",
  description: "Internal preview of Tablory's animated hero product demonstration.",
  robots: { index: false, follow: false },
};

export default async function MotionPreviewPage() {
  const qrDataUrl = await QRCode.toDataURL(DEMO_URL, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 480,
    color: { dark: "#18181B", light: "#FFFFFF" },
  });

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FAF8F5] text-[#18181B] selection:bg-[#E15A2B] selection:text-white">
      <SiteHeader />

      <main id="main-content">
        <section className="overflow-x-clip bg-[#FAF8F5] pb-12 pt-6 sm:pb-16 sm:pt-8 lg:pb-20">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div>
                <p className="text-sm font-extrabold text-[#18181B]">Hero motion preview</p>
                <p className="mt-0.5 text-xs leading-5 text-stone-600">
                  Phase 2 · isolated from the live landing page · demo data only
                </p>
              </div>
              <Link
                href="/"
                className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-xl border border-stone-200 bg-[#FAF8F5] px-3.5 text-xs font-bold text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-950 sm:self-auto"
              >
                Back to landing
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
              <div className="min-w-0 lg:col-span-5">
                <h1 className="text-[2.25rem] font-semibold leading-[1.08] tracking-[-0.03em] text-[#18181B] sm:text-[2.85rem] lg:text-[3.25rem]">
                  Run your restaurant.
                  <br className="hidden lg:block" /> Serve better.
                </h1>

                <p className="mt-5 max-w-lg text-[16px] leading-[1.6] text-stone-600 sm:text-[17px]">
                  Manage your menus, table orders, kitchen and payments from one simple platform.
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Button
                    size="lg"
                    variant="brand"
                    asChild
                    className="h-12 rounded-xl px-6 text-[15px] font-bold"
                  >
                    <Link href="/register">
                      Start 14-day free trial
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    asChild
                    className="h-12 rounded-xl border-stone-300 bg-white px-6 text-[15px] font-semibold text-[#18181B] hover:bg-stone-50"
                  >
                    <Link href={DEMO_URL} target="_blank" rel="noopener noreferrer">
                      Explore live demo
                    </Link>
                  </Button>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-stone-200/90 pt-5 text-xs font-medium text-stone-600 sm:text-[13px]">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-[#E15A2B]" />
                    No guest app download
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-[#E15A2B]" />
                    0% order commission
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-[#E15A2B]" />
                    Direct merchant UPI
                  </span>
                </div>
              </div>

              <div className="min-w-0 lg:col-span-7">
                <HeroProductMotion qrDataUrl={qrDataUrl} />
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-2 border-t border-stone-200 pt-5 text-[11px] leading-5 text-stone-500 sm:flex-row sm:items-center sm:justify-between sm:text-xs">
              <p>Preview route: /motion-preview · landing page unchanged</p>
              <p>Autoplays in view · pauses offscreen and on hidden tabs · reduced motion starts at Bill</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
