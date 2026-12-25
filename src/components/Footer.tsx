import Link from "next/link";

export function Footer({ storeName = "WEARFOLIO" }: { storeName?: string }) {
  return (
    <footer className="mt-auto border-t border-[#EFEFF1] bg-[#F8F9FA]">
      <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="text-center sm:text-left">
            <Link
              href="/"
              className="text-sm font-bold tracking-[0.18em] text-[#18181B] uppercase"
            >
              {storeName}
            </Link>
            <p className="mt-1 text-xs text-[#71717A]">
              © {new Date().getFullYear()} {storeName}. All rights reserved.
            </p>
          </div>
          <nav className="flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-[#52525B]">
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
      </div>
    </footer>
  );
}
