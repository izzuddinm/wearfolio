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
    <div className="flex min-h-dvh flex-col bg-[#F7F7F7]">
      <Navbar />
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center px-4 py-4 sm:px-6 sm:py-5 lg:px-10">
        <Link
          href="/#katalog"
          className="mb-3 inline-flex w-fit items-center gap-1.5 text-xs font-medium text-[#666666] hover:text-[#111111]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Katalog
        </Link>

        <ProductDetailClient product={serializedProduct} />
      </main>
      <Footer />
    </div>
  );
}
