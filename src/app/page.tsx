import Link from "next/link";
import { prisma, withDbRetry } from "@/lib/prisma";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { StorefrontCatalog, type PublicProduct } from "@/components/StorefrontCatalog";
import { DEFAULT_STORE_SETTINGS, settingsService } from "@/modules/settings/settings.service";
import { categoryService } from "@/modules/categories/category.service";
import { FEATURES } from "@/lib/features";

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

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <Navbar storeName={settings.storeName} />

      <main className="flex flex-1 flex-col">
        {loadFailed ? (
          <div className="flex min-h-[calc(100dvh-8rem)] flex-1 items-center justify-center px-4 py-16">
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
      </main>

      <Footer storeName={settings.storeName} />
    </div>
  );
}
