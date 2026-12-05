import Link from "next/link";

export function Footer({ storeName = "WEARFOLIO" }: { storeName?: string }) {
  return (
    <footer className="mt-auto border-t border-[#E5E5E5] bg-white">
      <div className="mx-auto flex max-w-[1680px] flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-[#666666] sm:flex-row sm:px-6 lg:px-10">
        <span>
          © {new Date().getFullYear()} <strong className="text-[#111111]">{storeName}</strong>. All
          rights reserved.
        </span>
        <div className="flex items-center gap-5">
          <Link href="/" className="hover:text-[#111111]">
            Katalog
          </Link>
          <Link href="/#tentang-kami" className="hover:text-[#111111]">
            Tentang Kami
          </Link>
          <Link href="/track" className="hover:text-[#111111]">
            Lacak Resi
          </Link>
        </div>
      </div>
    </footer>
  );
}
