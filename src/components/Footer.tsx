import Link from "next/link";

export function Footer({ storeName = "WEARFOLIO" }: { storeName?: string }) {
  return (
    <footer className="mt-auto border-t border-[#EFEFF1] bg-[#FAFAFB]">
      <div className="mx-auto max-w-[1680px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-6 border-b border-[#EFEFF1] pb-8 sm:flex-row sm:items-end">
          <div>
            <Link
              href="/"
              className="text-sm font-bold tracking-[0.16em] text-[#18181B] uppercase"
            >
              {storeName}
            </Link>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#71717A]">
              Pakaian harian modern dengan potongan rapi dan material pilihan untuk kenyamanan sehari-hari.
            </p>
          </div>
          <nav className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#52525B]">
            <Link href="/" className="transition-colors hover:text-[#18181B]">
              Katalog
            </Link>
            <Link href="/about" className="transition-colors hover:text-[#18181B]">
              Tentang Kami
            </Link>
            <Link href="/track" className="transition-colors hover:text-[#18181B]">
              Lacak Pesanan
            </Link>
          </nav>
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-2 text-[11px] text-[#A1A1AA] sm:flex-row">
          <span>
            © {new Date().getFullYear()} {storeName}. All rights reserved.
          </span>
          <span>Pembayaran via QRIS &amp; Transfer Bank</span>
        </div>
      </div>
    </footer>
  );
}
