"use client";

import type { SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  wrapperClassName?: string;
}

/**
 * Clean native <select> with balanced custom chevron spacing (never jammed to the right edge).
 */
export function SelectField({
  className = "",
  wrapperClassName = "",
  children,
  ...props
}: SelectFieldProps) {
  return (
    <div className={`relative inline-flex items-center ${wrapperClassName}`}>
      <select
        {...props}
        className={`w-full appearance-none rounded-xl border border-[#E2E5EA] bg-white py-2 pl-3.5 pr-8 text-xs font-medium text-[#3F3F46] transition-colors hover:border-[#CBD5E1] focus:border-[#1F5B4C] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F6F7F8] disabled:text-[#94A3B8] ${className}`}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#64748B]"
      />
    </div>
  );
}
