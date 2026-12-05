import Link from "next/link";
import { ArrowRight, AtSign, Clock, MapPin, MessageCircle } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { DEFAULT_STORE_SETTINGS, settingsService } from "@/modules/settings/settings.service";
import { withDbRetry } from "@/lib/prisma";
import { normalizeWhatsappNumber } from "@/lib/format";

// ISR: served instantaneously from cache, revalidated when Admin updates Store Settings
export const revalidate = 60;

export default async function AboutPage() {
  let settings = DEFAULT_STORE_SETTINGS;
  try {
    settings = await withDbRetry(() => settingsService.get());
  } catch (err) {
    console.error("Failed to fetch about page settings:", err);
  }

  const waUrl = `https://wa.me/${normalizeWhatsappNumber(settings.whatsappNumber)}`;

  return (
    <div className="flex min-h-dvh flex-col bg-[#F7F7F7]">
      <Navbar storeName={settings.storeName} />

      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col justify-center px-4 py-12 sm:px-6 lg:px-10">
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-6 sm:p-10 lg:p-12">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-7">
              <div>
                <p className="text-xs font-semibold tracking-[0.16em] text-[#666666] uppercase">
                  Tentang Kami
                </p>
                <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#111111] sm:text-4xl">
                  {settings.storeName}
                </h1>
                <p className="mt-4 text-sm leading-relaxed text-[#555555] sm:text-base">
                  {settings.aboutDescription}
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-md bg-[#111111] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#2A2A2A]"
                >
                  Lihat Katalog Produk
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md border border-[#E5E5E5] bg-white px-5 py-2.5 text-xs font-semibold text-[#111111] transition hover:border-[#111111]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Hubungi via WhatsApp
                </a>
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
              <div className="flex items-start gap-3.5 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-4">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" />
                <div>
                  <p className="text-xs font-semibold text-[#111111]">Lokasi Toko</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#666666]">
                    {settings.storeLocation}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-4">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" />
                <div>
                  <p className="text-xs font-semibold text-[#111111]">Jam Operasional</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#666666]">
                    {settings.operationalHours}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-4 sm:col-span-2 lg:col-span-1">
                <div className="flex items-center gap-3.5">
                  <AtSign className="h-4 w-4 shrink-0 text-[#111111]" />
                  <div>
                    <p className="text-xs font-semibold text-[#111111]">Instagram</p>
                    <p className="mt-0.5 text-xs text-[#666666]">{settings.instagramHandle}</p>
                  </div>
                </div>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#111111] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#2A2A2A]"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> Chat WA
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer storeName={settings.storeName} />
    </div>
  );
}
