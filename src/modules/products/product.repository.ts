import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface ProductFilterInput {
  q?: string;
  category?: string;
  includeInactive?: boolean;
  page: number;
  pageSize: number;
}

const productInclude = {
  skus: { orderBy: { createdAt: "asc" as const } },
  categoryRef: true,
};

export const productRepository = {
  async findPaginated(input: ProductFilterInput) {
    const where: Prisma.ProductWhereInput = {
      ...(input.includeInactive ? {} : { isActive: true }),
      ...(input.category && input.category !== "Semua" ? { category: input.category } : {}),
      ...(input.q
        ? {
            OR: [
              { name: { contains: input.q, mode: "insensitive" } },
              { spuCode: { contains: input.q, mode: "insensitive" } },
              { description: { contains: input.q, mode: "insensitive" } },
              { category: { contains: input.q, mode: "insensitive" } },
              { skus: { some: { skuCode: { contains: input.q, mode: "insensitive" } } } },
            ],
          }
        : {}),
    };

    const [items, totalCount] = await Promise.all([
      prisma.product.findMany({
        where,
        include: productInclude,
        orderBy: { createdAt: "desc" },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
      }),
      prisma.product.count({ where }),
    ]);

    return { items, totalCount };
  },

  async findByIdOrSlug(idOrSlug: string) {
    // Fast path: indexed unique lookup on slug first (most common PDP/API hit)
    const bySlug = await prisma.product.findUnique({
      where: { slug: idOrSlug },
      include: productInclude,
    });
    if (bySlug) return bySlug;

    return prisma.product.findFirst({
      where: { OR: [{ id: idOrSlug }, { spuCode: idOrSlug }] },
      include: productInclude,
    });
  },

  findById(id: string) {
    return prisma.product.findUnique({ where: { id }, include: productInclude });
  },

  findBySlug(slug: string) {
    return prisma.product.findUnique({ where: { slug } });
  },

  findBySpu(spuCode: string) {
    return prisma.product.findUnique({ where: { spuCode } });
  },

  delete(id: string) {
    return prisma.product.delete({ where: { id } });
  },
};
