"use client";

import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";

export interface QuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  disabled?: boolean;
  size?: "xs" | "sm" | "md";
  ariaLabel?: string;
  onChange: (nextValue: number) => void;
}

export function QuantityStepper({
  value,
  min = 1,
  max = 100000,
  disabled = false,
  size = "md",
  ariaLabel = "Jumlah",
  onChange,
}: QuantityStepperProps) {
  const safeMax = Math.max(min, max);
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commitValue = (raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      setDraft(String(min));
      onChange(min);
      return;
    }
    const parsed = Math.min(safeMax, Math.max(min, parseInt(clean, 10)));
    setDraft(String(parsed));
    onChange(parsed);
  };

  const handleInputChange = (raw: string) => {
    const clean = raw.replace(/\D/g, "");
    setDraft(clean);
    if (!clean) return;
    const parsed = Math.min(safeMax, Math.max(min, parseInt(clean, 10)));
    if (parsed !== value) {
      onChange(parsed);
    }
  };

  const btnPad = size === "xs" ? "px-1.5 py-1.5" : size === "sm" ? "p-1.5" : "p-2";
  const inputCls =
    size === "xs"
      ? "w-10 text-xs"
      : size === "sm"
      ? "w-9 text-xs"
      : "w-12 text-sm";

  return (
    <div className="inline-flex items-center rounded-md border border-[#E5E5E5] bg-white">
      <button
        type="button"
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className={`${btnPad} text-[#111111] transition hover:bg-[#F7F7F7] disabled:cursor-not-allowed disabled:opacity-35`}
        aria-label={`Kurangi ${ariaLabel}`}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        disabled={disabled}
        aria-label={ariaLabel}
        value={draft}
        onChange={(e) => handleInputChange(e.target.value)}
        onBlur={() => commitValue(draft)}
        className={`${inputCls} border-x border-[#F0F0F0] bg-transparent text-center font-semibold tabular-nums text-[#111111] focus:outline-none disabled:text-[#888888]`}
      />
      <button
        type="button"
        disabled={disabled || value >= safeMax}
        onClick={() => onChange(Math.min(safeMax, value + 1))}
        className={`${btnPad} text-[#111111] transition hover:bg-[#F7F7F7] disabled:cursor-not-allowed disabled:opacity-35`}
        aria-label={`Tambah ${ariaLabel}`}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
