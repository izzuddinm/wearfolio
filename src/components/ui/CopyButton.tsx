"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface CopyButtonProps {
  value: string;
  label?: string;
  showText?: boolean;
  className?: string;
}

export function CopyButton({
  value,
  label = "Salin",
  showText = false,
  className = "",
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? "Tersalin!" : `${label} ${value}`}
      aria-label={copied ? "Tersalin" : `${label} ${value}`}
      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium transition ${
        copied
          ? "bg-emerald-50 text-emerald-700"
          : "text-[#777777] hover:bg-[#EFEFEF] hover:text-[#111111]"
      } ${className}`}
    >
      {copied ? (
        <Check className="h-3 w-3 shrink-0 text-emerald-600" />
      ) : (
        <Copy className="h-3 w-3 shrink-0" />
      )}
      {showText && <span>{copied ? "Disalin" : label}</span>}
    </button>
  );
}
