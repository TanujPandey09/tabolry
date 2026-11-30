"use client";

import * as React from "react";
import { Loader2, MapPin, Check } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { LocationSuggestion } from "@/app/api/locations/search/route";

interface CityAutocompleteProps {
  id?: string;
  value: string;
  placeholder?: string;
  required?: boolean;
  className?: string;
  onChange: (cityValue: string) => void;
  onSelectLocation: (loc: LocationSuggestion) => void;
}

export function CityAutocomplete({
  id = "city",
  value,
  placeholder = "Type city (e.g. Meerut, Mumbai, Delhi)",
  required,
  className,
  onChange,
  onSelectLocation,
}: CityAutocompleteProps) {
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [suggestions, setSuggestions] = React.useState<LocationSuggestion[]>([]);
  const [activeIndex, setActiveIndex] = React.useState<number>(-1);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const userTypedRef = React.useRef(false);
  const lastSelectedCityRef = React.useRef<string>(value);

  // Close dropdown on click outside
  React.useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  // Fetch suggestions ONLY when user actually typed/modified the input
  React.useEffect(() => {
    if (!userTypedRef.current) {
      return;
    }

    const q = value.trim();
    // If empty or matches the already confirmed selection, don't show dropdown
    if (q.length < 2 || q.toLowerCase() === lastSelectedCityRef.current.toLowerCase()) {
      setSuggestions([]);
      setOpen(false);
      setActiveIndex(-1);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/locations/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as { suggestions?: LocationSuggestion[] };
          const list = data.suggestions || [];
          setSuggestions(list);
          // Only open if the input is still focused and suggestions exist
          const isFocused = containerRef.current?.contains(document.activeElement);
          if (isFocused && list.length > 0) {
            setOpen(true);
            setActiveIndex(-1);
          } else {
            setOpen(false);
          }
        }
      } catch {
        // Ignore abort or network error
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  function handleSelect(loc: LocationSuggestion) {
    userTypedRef.current = false;
    lastSelectedCityRef.current = loc.city;
    onSelectLocation(loc);
    setSuggestions([]);
    setOpen(false);
    setActiveIndex(-1);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || suggestions.length === 0) {
      if (e.key === "ArrowDown" && suggestions.length > 0) {
        setOpen(true);
        setActiveIndex(0);
        e.preventDefault();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === "Enter") {
      if (activeIndex >= 0 && activeIndex < suggestions.length) {
        e.preventDefault();
        handleSelect(suggestions[activeIndex]);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Input
          id={id}
          required={required}
          autoComplete="off"
          placeholder={placeholder}
          value={value}
          onFocus={() => {
            // Enterprise standard: Never auto-open on initial focus of an already saved/default value.
            // Only re-open if the user had actively typed search results that are waiting.
            if (userTypedRef.current && suggestions.length > 0 && value.trim().length >= 2) {
              setOpen(true);
            }
          }}
          onKeyDown={handleKeyDown}
          onChange={(e) => {
            userTypedRef.current = true;
            onChange(e.target.value.replace(/[^a-zA-Z\s.\-']/g, ""));
          }}
          className={cn("pr-9", className)}
          aria-expanded={open}
          aria-autocomplete="list"
          role="combobox"
        />
        {loading && (
          <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-stone-400" />
        )}
      </div>

      {open && suggestions.length > 0 && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-stone-200 bg-white p-1.5 shadow-xl transition-all"
        >
          {suggestions.map((loc, idx) => {
            const isSelected = loc.city.toLowerCase() === value.trim().toLowerCase();
            const isHighlighted = idx === activeIndex;
            return (
              <li key={`${loc.city}-${loc.state}-${loc.country}-${idx}`} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => handleSelect(loc)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-left transition-colors cursor-pointer",
                    isHighlighted ? "bg-stone-100 text-stone-900" : "hover:bg-stone-50 text-stone-700"
                  )}
                >
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-stone-900">{loc.city}</p>
                      <p className="truncate text-xs text-stone-500">
                        {[loc.state, loc.country].filter(Boolean).join(", ")}
                      </p>
                    </div>
                  </div>
                  {isSelected && (
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
