"use client";

export interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemLabel: string;
  onPageChange: (page: number) => void;
  variant?: "compact" | "centered";
}

function getVisiblePages(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function PaginationBar({
  currentPage,
  totalPages,
  totalItems,
  itemLabel,
  onPageChange,
  variant = "compact",
}: PaginationBarProps) {
  if (totalItems === 0) return null;

  const pages = getVisiblePages(currentPage, totalPages);

  if (variant === "centered") {
    if (totalPages <= 1) return null;
    return (
      <nav
        aria-label="Navigasi halaman"
        className="mt-10 flex flex-wrap items-center justify-center gap-1.5"
      >
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="rounded-md border border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-medium text-[#3F3F46] transition hover:bg-[#F4F4F5] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Sebelumnya
        </button>

        {pages.map((p, idx) =>
          p === "ellipsis" ? (
            <span key={`e-${idx}`} className="px-1.5 text-xs text-[#888888]">
              ...
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={p === currentPage ? "page" : undefined}
              className={`h-9 min-w-9 rounded-md border px-2.5 text-xs font-semibold transition ${
                p === currentPage
                  ? "border-[#18181B] bg-[#18181B] text-white"
                  : "border-[#E4E4E7] bg-white text-[#3F3F46] hover:bg-[#F4F4F5]"
              }`}
            >
              {p}
            </button>
          )
        )}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="rounded-md border border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-medium text-[#3F3F46] transition hover:bg-[#F4F4F5] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Berikutnya
        </button>
      </nav>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFEFF1] bg-[#F8F9FA] px-5 py-3">
      <span className="text-xs text-[#71717A]">
        Halaman {currentPage} dari {totalPages} ({totalItems.toLocaleString("id-ID")} {itemLabel})
      </span>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="rounded-md border border-[#E4E4E7] bg-white px-3 py-1 text-xs font-medium text-[#3F3F46] transition hover:bg-[#F4F4F5] disabled:opacity-40"
        >
          Sebelumnya
        </button>
        {pages.map((p, idx) =>
          p === "ellipsis" ? (
            <span key={`e-${idx}`} className="px-1 text-xs text-[#888888]">
              ...
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={`h-7 min-w-7 rounded-md border px-2 text-xs font-semibold transition ${
                p === currentPage
                  ? "border-[#18181B] bg-[#18181B] text-white"
                  : "border-[#E4E4E7] bg-white text-[#3F3F46] hover:bg-[#F4F4F5]"
              }`}
            >
              {p}
            </button>
          )
        )}
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="rounded-md border border-[#E4E4E7] bg-white px-3 py-1 text-xs font-medium text-[#3F3F46] transition hover:bg-[#F4F4F5] disabled:opacity-40"
        >
          Berikutnya
        </button>
      </div>
    </div>
  );
}
