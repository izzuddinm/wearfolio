import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const LOOKBOOK_SECTIONS = [
  {
    title: "Koleksi Harian",
    subtitle: "Potongan santai untuk aktivitas kota",
    frames: [
      {
        item: "Oversized Heavyweight Tee - Black",
        category: "Kaos",
        slug: "oversized-heavyweight-tee-black",
        image:
          "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80",
      },
      {
        item: "Boxy Zip Hoodie - Charcoal",
        category: "Hoodie",
        slug: "boxy-zip-hoodie-charcoal",
        image:
          "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80",
      },
      {
        item: "Minimal Coach Overshirt - Black",
        category: "Outerwear",
        slug: "coach-overshirt-black",
        image:
          "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=900&q=80",
      },
      {
        item: "French Terry Crewneck - Heather Grey",
        category: "Hoodie",
        slug: "french-terry-crewneck-grey",
        image:
          "https://images.unsplash.com/photo-1507680434567-5739c80be1ac?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
  {
    title: "Linen & Smart Casual",
    subtitle: "Ringan dan breathable untuk akhir pekan",
    frames: [
      {
        item: "Linen Camp Collar Shirt - Cream",
        category: "Kemeja",
        slug: "linen-camp-collar-shirt-cream",
        image:
          "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=80",
      },
      {
        item: "Oxford Relaxed Shirt - White",
        category: "Kemeja",
        slug: "oxford-relaxed-shirt-white",
        image:
          "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=900&q=80",
      },
      {
        item: "Utility Work Jacket - Olive",
        category: "Outerwear",
        slug: "utility-work-jacket-olive",
        image:
          "https://images.unsplash.com/photo-1504198458649-3128b932f49e?auto=format&fit=crop&w=900&q=80",
      },
    ],
  },
];

export default function LookbookPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="border-b border-[#E5E5E5] pb-8 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-[#111111] sm:text-5xl">
            Lookbook
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm text-[#666666]">
            Inspirasi gaya dari koleksi terbaru WEARFOLIO. Klik foto untuk langsung melihat detail
            produk dan ukuran yang tersedia.
          </p>
        </div>

        <div className="mt-12 space-y-14">
          {LOOKBOOK_SECTIONS.map((section) => (
            <section key={section.title}>
              <div className="mb-5 flex items-end justify-between border-b border-[#E5E5E5] pb-3">
                <div>
                  <h2 className="text-xl font-bold text-[#111111]">{section.title}</h2>
                  <p className="mt-0.5 text-sm text-[#666666]">{section.subtitle}</p>
                </div>
                <span className="text-xs font-medium text-[#666666]">
                  {section.frames.length} Foto
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {section.frames.map((frame) => (
                  <Link
                    key={frame.slug}
                    href={`/products/${frame.slug}`}
                    className="group relative aspect-[3/4] overflow-hidden rounded-lg border border-[#E5E5E5] bg-[#F7F7F7]"
                  >
                    <img
                      src={frame.image}
                      alt={frame.item}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/15 to-transparent p-4 opacity-0 transition duration-300 group-hover:opacity-100">
                      <span className="text-xs text-white/75">{frame.category}</span>
                      <p className="mt-0.5 text-sm font-semibold text-white">{frame.item}</p>
                      <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-white">
                        Lihat Produk <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-16 border-t border-[#E5E5E5] pt-12 text-center">
          <h2 className="text-2xl font-bold text-[#111111]">Siap Memilih Koleksi?</h2>
          <Link
            href="/#katalog"
            className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#111111] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#2A2A2A]"
          >
            Buka Katalog Lengkap
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
