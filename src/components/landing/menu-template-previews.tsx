import { formatCurrency } from "@/lib/utils";

const DISHES = [
  {
    name: "Paneer Tikka Angara",
    price: 260,
    category: "Tandoor",
    short: "PT",
    tone: "from-orange-100 via-amber-50 to-rose-200",
  },
  {
    name: "Dal Makhani Handi",
    price: 220,
    category: "Curries",
    short: "DM",
    tone: "from-amber-100 via-stone-100 to-orange-200",
  },
] as const;

const TEMPLATES = [
  { id: "modern", name: "Modern Card", note: "Clean cards with dish labels" },
  { id: "classic", name: "Classic Bistro", note: "Warm paper tones and serif headings" },
  { id: "minimal", name: "Minimal List", note: "Fast-scanning divider rows" },
] as const;

function DishThumb({ label, tone }: { label: string; tone: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-gradient-to-br ${tone}`}
    >
      <span className="font-serif text-[11px] font-bold tracking-tight text-stone-700">
        {label}
      </span>
      <span className="absolute inset-x-1 bottom-1 h-1 rounded-full bg-white/60" />
    </div>
  );
}

export function MenuTemplatePreviews() {
  return (
    <div className="mobile-scroll flex snap-x snap-mandatory gap-3 pb-1 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:pb-0 lg:grid-cols-3">
      {TEMPLATES.map((template) => (
        <div key={template.id} className="min-w-[268px] snap-start sm:min-w-0">
          <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 sm:mb-2">
            <p className="text-xs font-bold text-stone-900">{template.name}</p>
            <p className="text-xs text-stone-500">{template.note}</p>
          </div>

          {template.id === "modern" && (
            <div className="rounded-lg border border-stone-200 bg-stone-50 p-3">
              <p className="font-serif text-sm font-bold text-stone-900">The Royal Tandoor</p>
              <div className="mt-3 space-y-2">
                {DISHES.map((dish) => (
                  <div
                    key={dish.name}
                    className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white p-2"
                  >
                    <DishThumb label={dish.short} tone={dish.tone} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-stone-900">{dish.name}</p>
                      <p className="text-xs text-stone-500">{dish.category}</p>
                    </div>
                    <span className="text-sm font-bold text-stone-900 tabular-nums">
                      {formatCurrency(dish.price, "INR")}
                    </span>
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
                {DISHES.map((dish) => (
                  <div key={dish.name} className="flex items-baseline gap-2">
                    <span className="min-w-0 flex-1 truncate font-serif text-sm text-stone-800">
                      {dish.name}
                    </span>
                    <span className="h-px flex-1 bg-stone-300" />
                    <span className="text-sm font-semibold text-stone-800 tabular-nums">
                      {formatCurrency(dish.price, "INR")}
                    </span>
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
                {DISHES.map((dish) => (
                  <div key={dish.name} className="flex items-center justify-between gap-2 py-2.5">
                    <span className="truncate text-sm font-semibold text-stone-800">{dish.name}</span>
                    <span className="text-sm font-bold text-stone-900 tabular-nums">
                      {formatCurrency(dish.price, "INR")}
                    </span>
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
