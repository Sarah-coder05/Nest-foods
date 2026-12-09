"use client";

import { useState, type ReactNode } from "react";

type Filter = "all" | "retail" | "wholesale";

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All sizes" },
  { id: "retail", label: "Retail" },
  { id: "wholesale", label: "Wholesale packs" },
];

/**
 * All / Retail / Wholesale filter. The cards themselves are rendered on the
 * server and passed in, so this only switches which group is shown.
 */
export function ShopFilters({
  retail,
  wholesale,
  aside,
}: {
  retail: ReactNode;
  wholesale: ReactNode;
  /** Shown beside the cards on large screens (the cart panel). */
  aside?: ReactNode;
}) {
  const [filter, setFilter] = useState<Filter>("all");

  return (
    <div className="flex flex-col gap-6 md:gap-7">
      <div
        role="group"
        aria-label="Filter products"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {filters.map((f) => {
          const on = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={on}
              onClick={() => setFilter(f.id)}
              className={`min-h-11 shrink-0 cursor-pointer rounded-full border px-4 whitespace-nowrap sm:px-5 py-2.5 text-[15px] font-semibold ${
                on
                  ? "border-ink bg-ink text-white"
                  : "border-line-strong bg-white text-ink hover:border-ink"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
          {filter !== "wholesale" && retail}
          {filter !== "retail" && wholesale}
        </div>
        {aside}
      </div>
    </div>
  );
}
