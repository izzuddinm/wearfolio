"use client";

import { Calendar } from "lucide-react";

export type DateRangePreset = "ALL" | "TODAY" | "7D" | "MONTH" | "CUSTOM";

export interface DateRangeValue {
  preset: DateRangePreset;
  from: string; // YYYY-MM-DD (Asia/Jakarta)
  to: string; // YYYY-MM-DD (Asia/Jakarta)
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

/**
 * Formats any Date or ISO timestamp into YYYY-MM-DD in Asia/Jakarta (WIB)
 * so range comparisons never suffer from UTC midnight offset bugs.
 */
function toWibDateKey(input: Date | string): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function addDaysToKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function matchesDateRange(isoDate: string | undefined, range: DateRangeValue): boolean {
  if (range.preset === "ALL") return true;
  if (!isoDate) return false;

  const targetKey = toWibDateKey(isoDate);
  if (!targetKey) return false;

  const todayKey = toWibDateKey(new Date());

  if (range.preset === "TODAY") {
    return targetKey === todayKey;
  }
  if (range.preset === "7D") {
    const startKey = addDaysToKey(todayKey, -6);
    return targetKey >= startKey && targetKey <= todayKey;
  }
  if (range.preset === "MONTH") {
    const monthPrefix = todayKey.slice(0, 7); // YYYY-MM
    return targetKey.startsWith(monthPrefix);
  }
  if (range.preset === "CUSTOM") {
    if (range.from && targetKey < range.from) return false;
    if (range.to && targetKey > range.to) return false;
    return true;
  }
  return true;
}

export function resolveDateRangeBounds(range: DateRangeValue): { from?: string; to?: string } {
  if (range.preset === "ALL") return {};
  const todayKey = toWibDateKey(new Date());
  if (range.preset === "TODAY") {
    return { from: todayKey, to: todayKey };
  }
  if (range.preset === "7D") {
    return { from: addDaysToKey(todayKey, -6), to: todayKey };
  }
  if (range.preset === "MONTH") {
    return { from: `${todayKey.slice(0, 7)}-01`, to: todayKey };
  }
  return {
    from: range.from || undefined,
    to: range.to || undefined,
  };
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
  const handleSelectPreset = (preset: DateRangePreset) => {
    if (preset === "CUSTOM") {
      const todayKey = toWibDateKey(new Date());
      onChange({
        preset: "CUSTOM",
        from: value.from || todayKey,
        to: value.to || todayKey,
      });
      return;
    }
    onChange({ preset, from: "", to: "" });
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[#E6E8EC] bg-white p-1">
        <span className="inline-flex items-center gap-1.5 px-2.5 text-[11px] font-medium text-[#64748B]">
          <Calendar className="h-3.5 w-3.5 text-[#1F5B4C]" />
          {!compact && <span>Periode:</span>}
        </span>
        {PRESETS.map((p) => {
          const active = value.preset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectPreset(p.id)}
              className={`rounded-full px-3 py-1 text-[11px] transition-colors ${
                active
                  ? "bg-[#EAF3F0] font-semibold text-[#1F5B4C]"
                  : "font-medium text-[#64748B] hover:bg-[#F4F5F7] hover:text-[#18181B]"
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
            max={value.to || undefined}
            onChange={(e) => {
              const nextFrom = e.target.value;
              onChange({
                preset: "CUSTOM",
                from: nextFrom,
                to: value.to && nextFrom && nextFrom > value.to ? nextFrom : value.to,
              });
            }}
            className="rounded-md border border-[#E5E5E5] bg-white px-2.5 py-1 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
          />
          <span className="text-xs text-[#666666]">s.d.</span>
          <input
            type="date"
            aria-label="Tanggal akhir"
            value={value.to}
            min={value.from || undefined}
            onChange={(e) => {
              const nextTo = e.target.value;
              onChange({
                preset: "CUSTOM",
                from: value.from && nextTo && nextTo < value.from ? nextTo : value.from,
                to: nextTo,
              });
            }}
            className="rounded-md border border-[#E5E5E5] bg-white px-2.5 py-1 text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
          />
        </div>
      )}
    </div>
  );
}
