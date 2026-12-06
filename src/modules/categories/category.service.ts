import { prisma } from "@/lib/prisma";
import { BusinessError, NotFoundError } from "@/core/errors/app-error";
import { Validator } from "@/core/validation/validator";
import { slugify } from "@/lib/format";

export const categoryService = {
  async list() {
    return prisma.category.findMany({
      include: {
        _count: { select: { products: true } },
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
  },

  async create(rawBody: Record<string, unknown>) {
    const v = new Validator();
    const name = v.requireString("name", rawBody.name);
    v.throwIfInvalid();

    const slug = slugify(name);
    const existing = await prisma.category.findFirst({
      where: { OR: [{ name: { equals: name, mode: "insensitive" } }, { slug }] },
    });
    if (existing) {
      throw new BusinessError(
        "CATEGORY_ALREADY_EXISTS",
        `Kategori "${name}" sudah ada.`,
        422
      );
    }

    const description =
      typeof rawBody.description === "string" ? rawBody.description.trim() || null : null;
    const sortOrder = Number.isFinite(Number(rawBody.sortOrder))
      ? Math.round(Number(rawBody.sortOrder))
      : 0;

    return prisma.category.create({
      data: { name, slug, description, sortOrder },
      include: { _count: { select: { products: true } } },
    });
  },

  async update(id: string, rawBody: Record<string, unknown>) {
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError("CATEGORY_NOT_FOUND", "Kategori tidak ditemukan.");
    }

    const v = new Validator();
    const name =
      rawBody.name !== undefined ? v.requireString("name", rawBody.name) : existing.name;
    v.throwIfInvalid();

    const slug = slugify(name);
    const conflict = await prisma.category.findFirst({
      where: {
        id: { not: id },
        OR: [{ name: { equals: name, mode: "insensitive" } }, { slug }],
      },
    });
    if (conflict) {
      throw new BusinessError(
        "CATEGORY_ALREADY_EXISTS",
        `Kategori "${name}" sudah digunakan.`,
        422
      );
    }
    const description =
      rawBody.description !== undefined
        ? String(rawBody.description).trim() || null
        : existing.description;
    const sortOrder =
      rawBody.sortOrder !== undefined ? Math.round(Number(rawBody.sortOrder) || 0) : existing.sortOrder;

    const updated = await prisma.category.update({
      where: { id },
      data: { name, slug, description, sortOrder },
      include: { _count: { select: { products: true } } },
    });

    // Keep denormalized Product.category string in sync if renamed
    if (name !== existing.name) {
      await prisma.product.updateMany({
        where: { OR: [{ categoryId: id }, { category: existing.name }] },
        data: { category: name, categoryId: id },
      });
    }

    return updated;
  },

  async remove(id: string) {
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError("CATEGORY_NOT_FOUND", "Kategori tidak ditemukan.");
    }
    await prisma.category.delete({ where: { id } });
    return { id };
  },
};
