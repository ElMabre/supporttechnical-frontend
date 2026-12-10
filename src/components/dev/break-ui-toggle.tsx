"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { API_MODE } from "@/lib/api/client";
import {
  createBreakUiDataset,
  resolveBreakUiDatasetMode,
  type BreakUiDatasetMode,
} from "@/lib/api/mock-worst-case";
import { setMockDatasetOverride } from "@/lib/api/mock-store";

const OPTIONS: readonly { value: BreakUiDatasetMode; label: string }[] = [
  { value: "demo", label: "Demo" },
  { value: "worst", label: "Worst" },
  { value: "empty", label: "Empty" },
  { value: "one", label: "One" },
  { value: "huge", label: "Huge" },
];

/**
 * Switch estrictamente dev-only para stress-test `break-ui` (?data=demo|worst|empty|one|huge).
 * Nunca se renderiza en producción (`process.env.NODE_ENV === "development"`).
 */
export function BreakUiToggle() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const mode = resolveBreakUiDatasetMode(searchParams.get("data"));

  React.useEffect(() => {
    if (API_MODE === "http") return;
    if (mode === "demo") {
      setMockDatasetOverride(null);
    } else {
      setMockDatasetOverride(createBreakUiDataset(mode));
    }
  }, [mode]);

  if (API_MODE === "http") {
    return null;
  }

  const handleSelect = (nextMode: BreakUiDatasetMode) => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextMode === "demo") {
      params.delete("data");
    } else {
      params.set("data", nextMode);
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <div
      role="group"
      aria-label="Selector de dataset de prueba (break-ui dev-only)"
      className="fixed bottom-20 left-1/2 z-40 flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-slate-300 bg-slate-200/95 p-0.5 font-sans text-[11px] shadow-md backdrop-blur-sm lg:bottom-3"
    >
      {OPTIONS.map((opt) => {
        const active = mode === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => handleSelect(opt.value)}
            className={
              active
                ? "rounded-full bg-white px-2.5 py-1 font-semibold text-slate-900 shadow-xs"
                : "rounded-full px-2.5 py-1 font-medium text-slate-600 hover:text-slate-900"
            }
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
