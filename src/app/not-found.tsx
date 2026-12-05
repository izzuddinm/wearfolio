import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7F7F7]">
      <Navbar />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
        <div className="w-full rounded-lg border border-[#E5E5E5] bg-white p-8 sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F7F7F7] text-[#111111]">
            <SearchX className="h-6 w-6" />
          </div>
          <p className="mt-5 text-xs font-bold tracking-[0.2em] text-[#888888] uppercase">
            Error 404
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">
            Halaman Tidak Ditemukan
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#666666]">
            Maaf, halaman yang Anda cari tidak tersedia, sudah dipindahkan, atau alamat URL kurang
            tepat.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/"
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#111111] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#2A2A2A] sm:w-auto"
            >
              <ArrowLeft className="h-4 w-4" /> Kembali ke Katalog
            </Link>
            <Link
              href="/track"
              className="inline-flex w-full items-center justify-center rounded-md border border-[#E5E5E5] bg-white px-5 py-2.5 text-xs font-semibold text-[#111111] transition hover:border-[#111111] sm:w-auto"
            >
              Lacak Pesanan
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
