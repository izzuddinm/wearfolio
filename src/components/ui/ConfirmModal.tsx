"use client";

import type { ReactNode } from "react";

export interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  loadingLabel?: string;
  loading?: boolean;
  tone?: "primary" | "danger" | "success";
  icon?: ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
}

const TONE_CLASS: Record<NonNullable<ConfirmModalProps["tone"]>, string> = {
  primary: "bg-[#111111] hover:bg-[#2A2A2A]",
  danger: "bg-red-600 hover:bg-red-700",
  success: "bg-emerald-700 hover:bg-emerald-800",
};

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Batal",
  loadingLabel = "Memproses...",
  loading = false,
  tone = "primary",
  icon,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-sm rounded-lg border border-[#E5E5E5] bg-white p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          {icon && <div className="shrink-0">{icon}</div>}
          <div>
            <h2 className="text-base font-bold text-[#111111]">{title}</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#666666]">{description}</p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-md border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#18181B] disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`rounded-md px-4 py-2 text-xs font-semibold text-white transition disabled:opacity-50 ${TONE_CLASS[tone]}`}
          >
            {loading ? loadingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
