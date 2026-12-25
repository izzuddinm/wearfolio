import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma, withDbRetry } from "@/lib/prisma";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ProductDetailClient } from "@/components/ProductDetailClient";

// ISR: cache PDP pages for 60s + instant revalidation when Admin updates products/stock
export const revalidate = 60;

export async function generateStaticParams() {
  try {
    const products = await withDbRetry(() =>
      prisma.product.findMany({
        where: { isActive: true },
        select: { slug: true },
        orderBy: { createdAt: "desc" },
        take: 60,
      })
    );
    return products.map((p) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const product = await withDbRetry(async () => {
    const bySlug = await prisma.product.findUnique({
      where: { slug },
      include: { skus: { orderBy: { createdAt: "asc" } } },
    });
    if (bySlug && bySlug.isActive) return bySlug;

    return prisma.product.findFirst({
      where: {
        OR: [{ id: slug }, { spuCode: slug }],
        isActive: true,
      },
      include: { skus: { orderBy: { createdAt: "asc" } } },
    });
  });

  if (!product) {
    notFound();
  }

  const serializedProduct = {
    ...product,
    spuCode: product.spuCode || "",
    images: product.images.length > 0 ? product.images : [product.imageUrl],
    skus: product.skus,
  };

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <Navbar />
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col px-4 pt-6 pb-14 sm:px-6 lg:px-8">
        <div className="mb-5 flex items-center justify-between gap-3">
          <Link
            href="/#katalog"
            className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-[#71717A] transition-colors hover:text-[#18181B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Katalog
          </Link>
        </div>

        <ProductDetailClient product={serializedProduct} />
      </main>
      <Footer />
    </div>
  );
}
