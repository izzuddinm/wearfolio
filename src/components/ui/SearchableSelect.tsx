"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";

export interface SearchableSelectProps {
  value: string;
  options: string[];
  placeholder: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  onChange: (val: string) => void;
}

export function SearchableSelect({
  value,
  options,
  placeholder,
  searchPlaceholder = "Ketik untuk mencari...",
  emptyMessage = "Tidak ditemukan.",
  disabled = false,
  onChange,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.toLowerCase().includes(q));
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 10);
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleSelect = (opt: string) => {
    onChange(opt);
    setOpen(false);
    setQuery("");
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          setOpen((v) => !v);
          setQuery("");
        }}
        aria-expanded={open}
        className={`flex w-full items-center justify-between gap-2 rounded-md border px-3.5 py-2.5 text-left text-sm transition focus:outline-none ${
          open ? "border-[#111111]" : "border-[#E5E5E5] hover:border-[#BBBBBB]"
        } ${
          disabled
            ? "cursor-not-allowed bg-[#F7F7F7] text-[#888888]"
            : "bg-white text-[#111111]"
        }`}
      >
        <span className={`truncate ${value ? "text-[#111111]" : "text-[#888888]"}`}>
          {value || placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#666666] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && !disabled && (
        <div className="absolute left-0 right-0 z-40 mt-1.5 overflow-hidden rounded-lg border border-[#E5E5E5] bg-white shadow-lg">
          <div className="relative border-b border-[#EFEFEF] p-2">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#888888]" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-md border border-[#E5E5E5] bg-[#FAFAFA] py-1.5 pl-8 pr-7 text-xs text-[#111111] placeholder:text-[#888888] focus:border-[#111111] focus:bg-white focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#888888] hover:text-[#111111]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <ul className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3.5 py-4 text-center text-xs text-[#888888]">{emptyMessage}</li>
            ) : (
              filtered.map((opt) => {
                const selected = opt === value;
                return (
                  <li key={opt}>
                    <button
                      type="button"
                      onClick={() => handleSelect(opt)}
                      className={`flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs transition ${
                        selected
                          ? "bg-[#F4F4F4] font-semibold text-[#111111]"
                          : "text-[#333333] hover:bg-[#FAFAFA]"
                      }`}
                    >
                      <span className="truncate">{opt}</span>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[#111111]" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
