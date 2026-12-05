"use client";

export interface CurrencyInputProps {
  value: string;
  onChange: (rawDigits: string) => void;
  max?: number;
  required?: boolean;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}

export function formatThousandsId(rawDigits: string): string {
  const digits = rawDigits.replace(/\D/g, "").replace(/^0+/, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function CurrencyInput({
  value,
  onChange,
  max = 100000000,
  required = false,
  placeholder = "150.000",
  className = "",
  ariaLabel,
}: CurrencyInputProps) {
  const displayValue = formatThousandsId(value);

  const handleChange = (rawInput: string) => {
    // Strip all non-digits (blocks minus sign, symbols, letters) and leading zeroes (> 0 only)
    const clean = rawInput.replace(/\D/g, "").replace(/^0+/, "");
    if (!clean) {
      onChange("");
      return;
    }
    const num = Number(clean);
    if (!Number.isFinite(num) || num <= 0) {
      onChange("");
      return;
    }
    onChange(String(Math.min(num, max)));
  };

  return (
    <div className={`relative flex items-center ${className}`}>
      <span className="pointer-events-none absolute left-2 text-[11px] font-medium text-[#888888]">
        Rp
      </span>
      <input
        type="text"
        inputMode="numeric"
        required={required}
        aria-label={ariaLabel}
        value={displayValue}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded border border-[#E5E5E5] py-1.5 pl-7 pr-2 text-xs tabular-nums focus:border-[#111111] focus:outline-none"
      />
    </div>
  );
}
