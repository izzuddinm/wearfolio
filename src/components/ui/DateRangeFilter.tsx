"use client";

import { Calendar } from "lucide-react";

export type DateRangePreset = "ALL" | "TODAY" | "7D" | "MONTH" | "CUSTOM";

export interface DateRangeValue {
  preset: DateRangePreset;
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
}

export const DEFAULT_DATE_RANGE: DateRangeValue = {
  preset: "ALL",
  from: "",
  to: "",
};

const PRESETS: { id: DateRangePreset; label: string }[] = [
  { id: "ALL", label: "Semua" },
  { id: "TODAY", label: "Hari Ini" },
  { id: "7D", label: "7 Hari" },
  { id: "MONTH", label: "Bulan Ini" },
  { id: "CUSTOM", label: "Pilih Tanggal" },
];

export function matchesDateRange(isoDate: string | undefined, range: DateRangeValue): boolean {
  if (range.preset === "ALL") return true;
  if (!isoDate) return false;
  const target = new Date(isoDate);
  if (Number.isNaN(target.getTime())) return false;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

  if (range.preset === "TODAY") {
    return target >= startOfToday;
  }
  if (range.preset === "7D") {
    const start = new Date(startOfToday);
    start.setDate(start.getDate() - 6);
    return target >= start;
  }
  if (range.preset === "MONTH") {
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    return target >= startOfMonth;
  }
  if (range.preset === "CUSTOM") {
    if (range.from) {
      const fromDate = new Date(`${range.from}T00:00:00`);
      if (!Number.isNaN(fromDate.getTime()) && target < fromDate) return false;
    }
    if (range.to) {
      const toDate = new Date(`${range.to}T23:59:59.999`);
      if (!Number.isNaN(toDate.getTime()) && target > toDate) return false;
    }
    return true;
  }
  return true;
}

export function getDateRangeLabel(range: DateRangeValue): string {
  if (range.preset === "TODAY") return "Hari ini";
  if (range.preset === "7D") return "7 hari terakhir";
  if (range.preset === "MONTH") return "Bulan ini";
  if (range.preset === "CUSTOM") {
    if (range.from && range.to) return `${range.from} s.d. ${range.to}`;
    if (range.from) return `Mulai ${range.from}`;
    if (range.to) return `Sampai ${range.to}`;
    return "Rentang pilihan";
  }
  return "Semua periode";
}

interface DateRangeFilterProps {
  value: DateRangeValue;
  onChange: (next: DateRangeValue) => void;
  compact?: boolean;
}

export function DateRangeFilter({ value, onChange, compact = false }: DateRangeFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E5E5E5] bg-white p-1">
        <span className="inline-flex items-center gap-1 px-2 text-[11px] font-medium text-[#666666]">
          <Calendar className="h-3.5 w-3.5" />
          {!compact && <span>Periode:</span>}
        </span>
        {PRESETS.map((p) => {
          const active = value.preset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() =>
                onChange({
                  preset: p.id,
                  from: p.id === "CUSTOM" ? value.from : "",
                  to: p.id === "CUSTOM" ? value.to : "",
                })
              }
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                active
                  ? "bg-[#111111] text-white"
                  : "text-[#555555] hover:bg-[#F4F4F4] hover:text-[#111111]"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {value.preset === "CUSTOM" && (
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            type="date"
            aria-label="Tanggal mulai"
            value={value.from}
            onChange={(e) => onChange({ ...value, from: e.target.value })}
            className="rounded-md border border-[#E5E5E5] bg-white px-2.5 py-1 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
          />
          <span className="text-xs text-[#666666]">s.d.</span>
          <input
            type="date"
            aria-label="Tanggal akhir"
            value={value.to}
            min={value.from || undefined}
            onChange={(e) => onChange({ ...value, to: e.target.value })}
            className="rounded-md border border-[#E5E5E5] bg-white px-2.5 py-1 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
          />
        </div>
      )}
    </div>
  );
}
