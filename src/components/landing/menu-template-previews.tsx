import Image from "next/image";

const DISH_IMAGES = [
  "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=400&q=80",
] as const;

const TEMPLATES = [
  { id: "modern", name: "Modern Card", note: "Clean cards with dish photos" },
  { id: "classic", name: "Classic Bistro", note: "Warm paper tones and serif headings" },
  { id: "minimal", name: "Minimal List", note: "Fast-scanning divider rows" },
] as const;

function DishThumb({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md bg-stone-100">
      <Image src={src} alt={alt} fill sizes="40px" className="object-cover" />
    </div>
  );
}

export function MenuTemplatePreviews() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {TEMPLATES.map((template) => (
        <div key={template.id} className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 sm:mb-2">
            <p className="text-xs font-bold text-stone-900">{template.name}</p>
            <p className="text-xs text-stone-500">{template.note}</p>
          </div>

          {template.id === "modern" && (
            <div className="rounded-lg border border-stone-200 bg-slate-50 p-3">
              <p className="font-serif text-sm font-bold text-slate-900">The Royal Tandoor</p>
              <div className="mt-3 space-y-2">
                {[
                  ["Paneer Tikka Angara", "₹260", DISH_IMAGES[0]],
                  ["Dal Makhani Handi", "₹220", DISH_IMAGES[1]],
                ].map(([name, price, image], index) => (
                  <div
                    key={name as string}
                    className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white p-2"
                  >
                    <DishThumb src={image as string} alt={`${name} dish preview`} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-stone-900">{name}</p>
                      <p className="text-xs text-stone-500">{index === 0 ? "Tandoor" : "Curries"}</p>
                    </div>
                    <span className="text-sm font-bold text-stone-900 tabular-nums">{price}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {template.id === "classic" && (
            <div className="rounded-lg border border-stone-200 bg-[#FAF7F2] p-3">
              <p className="text-center font-serif text-base font-semibold tracking-tight text-stone-900">
                The Royal Tandoor
              </p>
              <p className="mt-1 text-center text-xs uppercase tracking-[0.18em] text-stone-500">
                Tandoor &amp; Curries
              </p>
              <div className="mt-3 space-y-2 border-t border-stone-300 pt-2">
                {[
                  ["Paneer Tikka Angara", "260"],
                  ["Dal Makhani Handi", "220"],
                ].map(([name, price]) => (
                  <div key={name} className="flex items-baseline gap-2">
                    <span className="min-w-0 flex-1 truncate font-serif text-sm text-stone-800">
                      {name}
                    </span>
                    <span className="h-px flex-1 bg-stone-300" />
                    <span className="text-sm font-semibold text-stone-800 tabular-nums">₹{price}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {template.id === "minimal" && (
            <div className="rounded-lg border border-stone-200 bg-white p-3">
              <div className="flex items-center justify-between border-b border-stone-900 pb-2">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-900">
                  The Royal Tandoor
                </p>
                <span className="text-xs text-stone-500">Table 4</span>
              </div>
              <div className="mt-2 divide-y divide-stone-200">
                {[
                  ["Paneer Tikka Angara", "₹260"],
                  ["Dal Makhani Handi", "₹220"],
                ].map(([name, price]) => (
                  <div key={name} className="flex items-center justify-between gap-2 py-2.5">
                    <span className="truncate text-sm font-semibold text-stone-800">{name}</span>
                    <span className="text-sm font-bold text-stone-900 tabular-nums">{price}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
