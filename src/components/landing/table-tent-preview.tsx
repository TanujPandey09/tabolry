import Image from "next/image";
import QRCode from "qrcode";

const RESTAURANT_IMAGE = "/assets/landing/table-tent-scene.svg";

export async function TableTentPreview({
  demoUrl,
  qrDataUrl: providedQrDataUrl,
}: {
  demoUrl: string;
  qrDataUrl?: string;
}) {
  const qrDataUrl =
    providedQrDataUrl ??
    (await QRCode.toDataURL(demoUrl, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 480,
      color: { dark: "#18181B", light: "#FFFFFF" },
    }));

  return (
    <div className="grid overflow-hidden rounded-lg border border-stone-200 bg-white lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="relative min-h-52 sm:min-h-72 lg:min-h-full">
        <Image
          src={RESTAURANT_IMAGE}
          alt="Illustration of a warmly lit restaurant dining room with table QR cards"
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          unoptimized
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/15 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-8">
          <p className="font-serif text-xl font-semibold sm:text-3xl">
            A small card on the table.
            <br />
            A current menu in every hand.
          </p>
          <p className="mt-1.5 max-w-md text-xs leading-5 text-stone-200 sm:mt-2 sm:text-base sm:leading-7">
            Print one QR for each table. When your menu changes, the printed card keeps working.
          </p>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center gap-3 bg-[#FAF8F5] p-4 sm:gap-4 sm:p-8">
        <div className="aspect-[420/595] w-full max-w-[250px] rounded-lg border border-stone-200 bg-white p-4 shadow-[0_18px_40px_-34px_rgba(24,24,27,0.6)]">
          <div className="-mx-4 -mt-4 h-2 rounded-t-lg bg-[#E15A2B]" />
          <p className="mt-4 text-center text-xs font-bold text-stone-900">The Royal Tandoor</p>
          <p className="mx-auto mt-2 w-fit rounded-md border border-[#E15A2B]/30 bg-orange-50 px-2 py-1 text-xs font-bold text-[#C94A1E]">
            Table 4
          </p>
          <div className="mx-auto mt-4 w-fit rounded-md border border-stone-200 bg-white p-2">
            <Image
              src={qrDataUrl}
              alt="Demo QR code opening the Tablory guest menu"
              width={140}
              height={140}
              unoptimized
              className="h-auto w-auto"
            />
          </div>
          <p className="mt-4 text-center text-xs font-bold tracking-wide text-stone-800">
            SCAN TO VIEW MENU &amp; ORDER
          </p>
          <p className="mt-1 text-center text-xs leading-snug text-stone-500">
            Phone camera · no app download
          </p>
          <p className="mt-3 border-t border-stone-100 pt-2 text-center text-xs text-stone-400">
            Powered by Tablory
          </p>
        </div>
        <p className="max-w-xs text-center text-sm leading-6 text-stone-600">
          Sample QR opens the demo menu. Your dashboard generates separate printable codes for each
          table.
        </p>
      </div>
    </div>
  );
}
