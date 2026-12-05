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
    <div className="flex min-h-screen flex-col bg-[#F7F7F7]">
      <Navbar />
      <main className="mx-auto w-full max-w-[1520px] flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <Link
          href="/#katalog"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#666666] hover:text-[#111111]"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Katalog
        </Link>

        <ProductDetailClient product={serializedProduct} />
      </main>
      <Footer />
    </div>
  );
}
