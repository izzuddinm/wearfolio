"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";

const ORDER_STEPS = [
  {
    num: "1",
    title: "Pilih Produk & Ukuran",
    desc: "Cari produk yang kamu suka, pilih ukuran (S–XL), lalu masukkan ke keranjang tanpa perlu login.",
  },
  {
    num: "2",
    title: "Checkout & Bayar (QRIS / Transfer Bank)",
    desc: "Isi alamat pengiriman untuk mendapatkan Kode Pesanan, lalu bayar via QRIS atau Transfer Bank.",
  },
  {
    num: "3",
    title: "Kirim Bukti ke WhatsApp",
    desc: "Klik tombol konfirmasi WhatsApp (pesan sudah terisi otomatis) dan lampirkan bukti pembayaran.",
  },
  {
    num: "4",
    title: "Lacak Nomor Resi",
    desc: "Setelah paket dikirim, Admin menginput nomor resi dan kamu bisa memantau statusnya di menu Lacak Pesanan.",
  },
];

const FAQS = [
  {
    q: "Metode pembayaran apa saja yang tersedia?",
    a: "Kamu bisa membayar menggunakan QRIS (GoPay, OVO, DANA, ShopeePay, m-banking) maupun Transfer Bank langsung ke rekening resmi toko.",
  },
  {
    q: "Bagaimana cara konfirmasi pembayaran?",
    a: "Setelah checkout, klik tombol hijau 'Kirim Bukti Bayar via WhatsApp'. Pesan berisi Kode Pesanan dan daftar produk sudah otomatis terisi, kamu tinggal lampirkan bukti bayar.",
  },
  {
    q: "Kapan nomor resi pengiriman bisa dicek?",
    a: "Pesanan yang terkonfirmasi sebelum pukul 15.00 WIB diproses di hari yang sama. Nomor resi yang diinput Admin langsung tampil di halaman Lacak Pesanan.",
  },
  {
    q: "Apakah bisa tukar ukuran?",
    a: "Bisa, maksimal 3 hari setelah barang diterima selama hangtag masih utuh dan pakaian belum dicuci.",
  },
];

export function HowToOrderFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="cara-pesan"
      className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="grid overflow-hidden rounded-lg border border-[#E5E5E5] bg-white lg:grid-cols-12">
        <div className="flex flex-col justify-between bg-[#111111] p-7 text-white sm:p-10 lg:col-span-6">
          <div>
            <p className="text-xs font-medium text-neutral-400">Panduan Singkat</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">Cara Pemesanan</h2>

            <div className="mt-7 space-y-5">
              {ORDER_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="flex gap-4 border-b border-neutral-800 pb-4 last:border-b-0 last:pb-0"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-[#111111]">
                    {step.num}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{step.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-neutral-400">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3 pt-2">
            <Link
              href="/track"
              className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-xs font-semibold text-[#111111] transition hover:bg-neutral-200"
            >
              Lacak Pesanan
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/#katalog"
              className="inline-flex items-center gap-2 rounded-md border border-neutral-700 px-5 py-2.5 text-xs font-semibold text-white transition hover:border-white"
            >
              Mulai Belanja
            </Link>
          </div>
        </div>

        <div id="faq" className="p-7 sm:p-10 lg:col-span-6">
          <p className="text-xs font-medium text-[#666666]">Pertanyaan Umum</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#111111]">FAQ & Bantuan</h2>

          <div className="mt-6 divide-y divide-[#E5E5E5] border-y border-[#E5E5E5]">
            {FAQS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 py-4 text-left"
                  >
                    <span className="text-sm font-semibold text-[#111111]">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#666666] transition-transform ${
                        isOpen ? "rotate-180 text-[#111111]" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-4 text-sm leading-relaxed text-[#666666]">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
