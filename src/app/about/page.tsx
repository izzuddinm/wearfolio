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
  const igHandle = settings.instagramHandle.trim();
  const igClean = igHandle.replace(/^@/, "");
  const igUrl = igClean ? `https://instagram.com/${igClean}` : "";

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <Navbar storeName={settings.storeName} />

      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col justify-center px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
        <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Editorial Story */}
          <div className="lg:col-span-7">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#71717A] uppercase">
              Tentang Kami
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#18181B] sm:text-5xl">
              {settings.storeName}
            </h1>
            <p className="mt-6 max-w-xl whitespace-pre-line text-sm leading-7 text-[#52525B] sm:text-base sm:leading-8">
              {settings.aboutDescription}
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-md bg-[#18181B] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#27272A]"
              >
                Lihat Katalog
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-[#E4E4E7] bg-white px-5 py-2.5 text-xs font-semibold text-[#18181B] transition hover:bg-[#F4F4F5]"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                Hubungi WhatsApp
              </a>
            </div>
          </div>

          {/* Warm-stone Info Sheet (no nested boxes) */}
          <div className="rounded-lg bg-[#F8F8F9] p-6 sm:p-8 lg:col-span-5">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-[#71717A] uppercase">
              Informasi Toko
            </p>

            <dl className="mt-5 divide-y divide-[#E4E4E7]">
              <div className="flex items-start gap-3.5 pb-4">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#71717A]" />
                <div>
                  <dt className="text-xs font-medium text-[#71717A]">Lokasi</dt>
                  <dd className="mt-1 text-sm font-medium text-[#18181B]">
                    {settings.storeLocation}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5 py-4">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#71717A]" />
                <div>
                  <dt className="text-xs font-medium text-[#71717A]">Jam Operasional</dt>
                  <dd className="mt-1 text-sm font-medium text-[#18181B]">
                    {settings.operationalHours}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5 pt-4">
                <AtSign className="mt-0.5 h-4 w-4 shrink-0 text-[#71717A]" />
                <div>
                  <dt className="text-xs font-medium text-[#71717A]">Instagram</dt>
                  <dd className="mt-1 text-sm font-medium text-[#18181B]">
                    {igUrl ? (
                      <a
                        href={igUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline decoration-[#D4D4D8] underline-offset-4 transition hover:decoration-[#18181B]"
                      >
                        {igHandle}
                      </a>
                    ) : (
                      igHandle || "-"
                    )}
                  </dd>
                </div>
              </div>
            </dl>
          </div>
        </div>
      </main>

      <Footer storeName={settings.storeName} />
    </div>
  );
}
