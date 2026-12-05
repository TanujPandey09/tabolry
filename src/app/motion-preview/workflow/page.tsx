import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { SiteHeader } from "@/components/layout/site-header";
import { WorkflowMotion } from "@/components/motion/workflow-motion";
import { ArrowRight } from "@/components/ui/icons";

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://www.tablory.online").replace(/\/$/, "");
const DEMO_URL = `${APP_URL}/menu/spice-garden-demo`;

export const metadata: Metadata = {
  title: "Workflow Motion Preview",
  description: "Internal preview of Tablory's animated connected workflow.",
  robots: { index: false, follow: false },
};

export default async function WorkflowMotionPreviewPage() {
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
        <section className="bg-[#FAF8F5] py-8 sm:py-12 lg:py-14">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div>
                <p className="text-sm font-extrabold text-[#18181B]">Workflow motion preview</p>
                <p className="mt-0.5 text-xs leading-5 text-stone-600">
                  Isolated study · live landing page unchanged · demo data only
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
                  href="/"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 text-xs font-bold text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-950"
                >
                  Back to landing
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="mx-auto max-w-3xl text-center">
              <h1 className="text-[2rem] font-semibold leading-[1.08] tracking-[-0.03em] text-[#18181B] sm:text-[2.75rem]">
                The table stays open. The bill stays in sync.
              </h1>
              <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-stone-600 sm:text-base">
                A guest scans, orders in rounds, and the kitchen gets a clean ticket each time.
                The counter sees one running bill until Table 4 is settled.
              </p>
            </div>

            <WorkflowMotion qrDataUrl={qrDataUrl} />
          </div>
        </section>
      </main>
    </div>
  );
}
