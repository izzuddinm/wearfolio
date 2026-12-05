import Link from "next/link";
import { AtSign, Clock, MapPin, MessageCircle } from "lucide-react";
import { prisma, withDbRetry } from "@/lib/prisma";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { StorefrontCatalog, type PublicProduct } from "@/components/StorefrontCatalog";
import { DEFAULT_STORE_SETTINGS, settingsService } from "@/modules/settings/settings.service";
import { categoryService } from "@/modules/categories/category.service";
import { FEATURES } from "@/lib/features";
import { normalizeWhatsappNumber } from "@/lib/format";

// ISR: served instantaneously from cache (~10ms), automatically revalidated when Admin mutates data
export const revalidate = 60;

export default async function HomePage() {
  let products: PublicProduct[] = [];
  let categoryNames: string[] = [];
  let settings = DEFAULT_STORE_SETTINGS;
  let loadFailed = false;

  try {
    const [dbProducts, dbCategories, dbSettings] = await withDbRetry(() =>
      Promise.all([
        prisma.product.findMany({
          where: { isActive: true },
          include: { skus: { orderBy: { createdAt: "asc" } } },
          orderBy: { createdAt: "desc" },
        }),
        FEATURES.categories ? categoryService.list() : Promise.resolve([]),
        settingsService.get(),
      ])
    );
    products = dbProducts.map((p) => ({
      ...p,
      spuCode: p.spuCode || "",
      images: p.images.length > 0 ? p.images : [p.imageUrl],
      skus: p.skus,
    }));
    categoryNames = dbCategories.map((c) => c.name);
    settings = dbSettings;
  } catch (err) {
    console.error("Failed to fetch homepage data:", err);
    loadFailed = true;
  }

  const waUrl = `https://wa.me/${normalizeWhatsappNumber(settings.whatsappNumber)}`;

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <Navbar storeName={settings.storeName} />

      <main className="flex flex-1 flex-col">
        {loadFailed ? (
          <div className="flex min-h-[calc(100dvh-4rem)] flex-1 items-center justify-center px-4 py-16">
            <div className="w-full max-w-md rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] p-8 text-center">
              <h2 className="text-base font-semibold text-[#111111]">
                Katalog Sedang Dimuat Ulang
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#666666]">
                Koneksi ke server sedang sibuk. Silakan muat ulang halaman beberapa saat lagi.
              </p>
              <Link
                href="/"
                className="mt-5 inline-block rounded-full bg-[#111111] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#2A2A2A]"
              >
                Muat Ulang
              </Link>
            </div>
          </div>
        ) : (
          <StorefrontCatalog products={products} categories={categoryNames} />
        )}

        {/* Tentang Kami (100% Editable from /admin -> Pengaturan Toko) */}
        <section
          id="tentang-kami"
          className="mt-auto border-t border-[#E5E5E5] bg-[#F7F7F7] py-14"
        >
          <div className="mx-auto grid max-w-[1680px] gap-8 px-4 sm:px-6 md:grid-cols-12 lg:px-10">
            <div className="md:col-span-7">
              <p className="text-xs font-semibold tracking-wider text-[#666666] uppercase">
                Tentang Kami
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#111111]">
                {settings.storeName}
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#555555]">
                {settings.aboutDescription}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:col-span-5 md:grid-cols-1">
              <div className="flex items-start gap-3 rounded-lg border border-[#E5E5E5] bg-white p-4">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" />
                <div>
                  <p className="text-xs font-semibold text-[#111111]">Lokasi</p>
                  <p className="mt-0.5 text-xs text-[#666666]">{settings.storeLocation}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-[#E5E5E5] bg-white p-4">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#111111]" />
                <div>
                  <p className="text-xs font-semibold text-[#111111]">Jam Operasional</p>
                  <p className="mt-0.5 text-xs text-[#666666]">{settings.operationalHours}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-[#E5E5E5] bg-white p-4 sm:col-span-2 md:col-span-1">
                <div className="flex items-center gap-3">
                  <AtSign className="h-4 w-4 shrink-0 text-[#111111]" />
                  <div>
                    <p className="text-xs font-semibold text-[#111111]">Instagram</p>
                    <p className="text-xs text-[#666666]">{settings.instagramHandle}</p>
                  </div>
                </div>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#111111] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#2A2A2A]"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> Hubungi WA
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer storeName={settings.storeName} />
    </div>
  );
}
