import { prisma } from "@/lib/prisma";
import { BusinessError, NotFoundError } from "@/core/errors/app-error";
import { Validator } from "@/core/validation/validator";
import { slugify } from "@/lib/format";
import { productRepository, type ProductFilterInput } from "./product.repository";

export interface IncomingSkuInput {
  id?: string;
  skuCode: string;
  color: string;
  size: string;
  price: number;
  stock: number;
  imageUrl?: string | null;
}

function normalizeImages(rawBody: Record<string, unknown>): string[] {
  if (Array.isArray(rawBody.images)) {
    const cleaned = rawBody.images
      .map((u) => (typeof u === "string" ? u.trim() : ""))
      .filter(Boolean);
    if (cleaned.length > 0) return cleaned;
  }
  if (typeof rawBody.imageUrl === "string" && rawBody.imageUrl.trim()) {
    return [rawBody.imageUrl.trim()];
  }
  return [];
}

const ALPHANUMERIC_CODE_REGEX = /^[A-Z0-9]{3,}$/;

function normalizeSkus(
  rawBody: Record<string, unknown>,
  spuCode: string,
  fallbackPrice: number,
  fallbackStock: number,
  fallbackSizes: string
): IncomingSkuInput[] {
  if (Array.isArray(rawBody.skus) && rawBody.skus.length > 0) {
    return rawBody.skus.map((item, idx) => {
      const row = item as Record<string, unknown>;
      const color = String(row.color || "Standard").trim() || "Standard";
      const size = String(row.size || "M").trim().toUpperCase() || "M";
      const colorCode = color.replace(/[^a-zA-Z0-9]/g, "").slice(0, 3).toUpperCase() || "STD";
      const cleanSize = size.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() || "M";
      const skuCode =
        String(row.skuCode || "").trim().toUpperCase() ||
        `${spuCode}${colorCode}${cleanSize}${idx + 1}`;
      return {
        id: typeof row.id === "string" && row.id ? row.id : undefined,
        skuCode,
        color,
        size,
        price: Math.max(0, Math.round(Number(row.price ?? fallbackPrice) || 0)),
        stock: Math.max(0, Math.round(Number(row.stock ?? 0) || 0)),
        imageUrl: typeof row.imageUrl === "string" && row.imageUrl.trim() ? row.imageUrl.trim() : null,
      };
    });
  }

  // Fallback auto-generate SKUs from comma-separated sizes
  const sizes = fallbackSizes
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  const effectiveSizes = sizes.length > 0 ? sizes : ["M"];
  const perStock = Math.floor(fallbackStock / effectiveSizes.length);
  const remainder = fallbackStock % effectiveSizes.length;

  return effectiveSizes.map((size, idx) => ({
    skuCode: `${spuCode}STD${size.replace(/[^a-zA-Z0-9]/g, "")}`,
    color: "Standard",
    size,
    price: fallbackPrice,
    stock: perStock + (idx === 0 ? remainder : 0),
  }));
}

async function resolveCategory(rawBody: Record<string, unknown>) {
  const categoryId = typeof rawBody.categoryId === "string" ? rawBody.categoryId.trim() : "";
  const categoryName = typeof rawBody.category === "string" ? rawBody.category.trim() : "";

  if (categoryId) {
    const cat = await prisma.category.findUnique({ where: { id: categoryId } });
    if (cat) return { categoryId: cat.id, category: cat.name };
  }
  if (categoryName) {
    const cat = await prisma.category.findFirst({
      where: { name: { equals: categoryName, mode: "insensitive" } },
    });
    if (cat) return { categoryId: cat.id, category: cat.name };
    return { categoryId: null, category: categoryName };
  }
  return { categoryId: null, category: "Kaos" };
}

export const productService = {
  list(filter: ProductFilterInput) {
    return productRepository.findPaginated(filter);
  },

  async getByIdOrSlug(idOrSlug: string) {
    const product = await productRepository.findByIdOrSlug(idOrSlug);
    if (!product) {
      throw new NotFoundError("PRODUCT_NOT_FOUND", "Produk tidak ditemukan.");
    }
    return product;
  },

  async create(rawBody: Record<string, unknown>) {
    const v = new Validator();
    const name = v.requireString("name", rawBody.name, "Nama produk", 2);
    const description = v.requireString("description", rawBody.description, "Deskripsi produk", 5);
    const spuCodeInput = v.requireString("spuCode", rawBody.spuCode, "Kode SPU", 3).toUpperCase();
    if (spuCodeInput && !ALPHANUMERIC_CODE_REGEX.test(spuCodeInput)) {
      v.addError(
        "spuCode",
        "Kode SPU hanya boleh berisi huruf dan angka tanpa spasi atau simbol"
      );
    }
    const images = normalizeImages(rawBody);
    if (images.length === 0) {
      v.addError("images", "Minimal 1 foto produk wajib diunggah");
    } else if (images.length > 8) {
      v.addError("images", "Maksimal 8 foto per produk");
    }

    if (Array.isArray(rawBody.skus) && rawBody.skus.length > 0) {
      rawBody.skus.forEach((s, idx) => {
        const row = (s ?? {}) as Record<string, unknown>;
        const skuStr = v
          .requireString(`skus[${idx}].skuCode`, row.skuCode, `Kode SKU #${idx + 1}`, 3)
          .toUpperCase();
        if (skuStr && !ALPHANUMERIC_CODE_REGEX.test(skuStr)) {
          v.addError(
            `skus[${idx}].skuCode`,
            `Kode SKU #${idx + 1} hanya boleh berisi huruf dan angka tanpa spasi atau simbol`
          );
        }
        v.requireString(`skus[${idx}].color`, row.color, `Warna SKU #${idx + 1}`, 1);
        v.requireString(`skus[${idx}].size`, row.size, `Ukuran SKU #${idx + 1}`, 1);
        v.requireMoney(`skus[${idx}].price`, row.price);
        v.requireNonNegativeInt(`skus[${idx}].stock`, row.stock);
      });
    } else {
      v.requireMoney("price", rawBody.price);
      v.requireNonNegativeInt("stock", rawBody.stock ?? 0);
    }
    v.throwIfInvalid();

    const basePrice = Number(rawBody.price ?? 0);
    const baseStock = Number(rawBody.stock ?? 0);
    const rawSpu = spuCodeInput;

    const sizesStr =
      typeof rawBody.sizes === "string" && rawBody.sizes.trim()
        ? rawBody.sizes.trim()
        : "S,M,L,XL";
    const skus = normalizeSkus(rawBody, rawSpu, basePrice, baseStock, sizesStr);

    // Check duplicate SKU codes in payload
    const skuSet = new Set<string>();
    for (const sku of skus) {
      if (skuSet.has(sku.skuCode)) {
        throw new BusinessError(
          "SKU_ALREADY_EXISTS",
          `Kode SKU "${sku.skuCode}" duplikat di dalam form.`,
          422
        );
      }
      skuSet.add(sku.skuCode);
    }

    const baseSlug = slugify(name) || `product-${Date.now()}`;

    // Run all 4 pre-checks in parallel (cuts 4 sequential DB round-trips down to 1!)
    const [existingSpu, existingSkus, resolvedCat, existingSlug] = await Promise.all([
      productRepository.findBySpu(rawSpu),
      prisma.productSku.findMany({
        where: { skuCode: { in: Array.from(skuSet) } },
        select: { skuCode: true },
      }),
      resolveCategory(rawBody),
      productRepository.findBySlug(baseSlug),
    ]);

    if (existingSpu) {
      throw new BusinessError("SPU_ALREADY_EXISTS", `Kode SPU "${rawSpu}" sudah digunakan.`, 422);
    }
    if (existingSkus.length > 0) {
      throw new BusinessError(
        "SKU_ALREADY_EXISTS",
        `Kode SKU "${existingSkus[0].skuCode}" sudah digunakan produk lain.`,
        422
      );
    }

    const { categoryId, category } = resolvedCat;
    const slug = existingSlug ? `${baseSlug}-${Math.floor(100 + Math.random() * 900)}` : baseSlug;

    const totalStock = skus.reduce((sum, s) => sum + s.stock, 0);
    const minPrice = skus.length > 0 ? Math.min(...skus.map((s) => s.price)) : basePrice;
    const uniqueSizes = Array.from(new Set(skus.map((s) => s.size))).join(",");
    const isActive = rawBody.isActive !== undefined ? Boolean(rawBody.isActive) : true;

    return prisma.product.create({
      data: {
        spuCode: rawSpu,
        slug,
        name,
        category,
        categoryId,
        price: minPrice,
        stock: totalStock,
        sizes: uniqueSizes || "M",
        description,
        imageUrl: images[0],
        images,
        isActive,
        skus: {
          create: skus.map((s) => ({
            skuCode: s.skuCode,
            color: s.color,
            size: s.size,
            price: s.price,
            stock: s.stock,
            imageUrl: s.imageUrl || null,
          })),
        },
      },
      include: { skus: { orderBy: { createdAt: "asc" } }, categoryRef: true },
    });
  },

  async update(id: string, rawBody: Record<string, unknown>) {
    const existing = await productRepository.findById(id);
    if (!existing) {
      throw new NotFoundError("PRODUCT_NOT_FOUND", "Produk tidak ditemukan.");
    }

    const v = new Validator();
    const name =
      rawBody.name !== undefined
        ? v.requireString("name", rawBody.name, "Nama produk", 2)
        : existing.name;
    const description =
      rawBody.description !== undefined
        ? v.requireString("description", rawBody.description, "Deskripsi produk", 5)
        : existing.description;

    if (rawBody.spuCode !== undefined) {
      const spuClean = v.requireString("spuCode", rawBody.spuCode, "Kode SPU", 3).toUpperCase();
      if (spuClean && !ALPHANUMERIC_CODE_REGEX.test(spuClean)) {
        v.addError(
          "spuCode",
          "Kode SPU hanya boleh berisi huruf dan angka tanpa spasi atau simbol"
        );
      }
    }

    if (Array.isArray(rawBody.skus) && rawBody.skus.length > 0) {
      rawBody.skus.forEach((s, idx) => {
        const row = (s ?? {}) as Record<string, unknown>;
        const skuStr = v
          .requireString(`skus[${idx}].skuCode`, row.skuCode, `Kode SKU #${idx + 1}`, 3)
          .toUpperCase();
        if (skuStr && !ALPHANUMERIC_CODE_REGEX.test(skuStr)) {
          v.addError(
            `skus[${idx}].skuCode`,
            `Kode SKU #${idx + 1} hanya boleh berisi huruf dan angka tanpa spasi atau simbol`
          );
        }
        v.requireString(`skus[${idx}].color`, row.color, `Warna SKU #${idx + 1}`, 1);
        v.requireString(`skus[${idx}].size`, row.size, `Ukuran SKU #${idx + 1}`, 1);
        v.requireMoney(`skus[${idx}].price`, row.price);
        v.requireNonNegativeInt(`skus[${idx}].stock`, row.stock);
      });
    }
    v.throwIfInvalid();

    const images =
      rawBody.images !== undefined || rawBody.imageUrl !== undefined
        ? normalizeImages(rawBody)
        : existing.images.length > 0
        ? existing.images
        : [existing.imageUrl];

    if (images.length === 0) {
      throw new BusinessError("VALIDATION_FAILED", "Minimal 1 foto produk wajib ada.", 400);
    }

    const nextSpu =
      typeof rawBody.spuCode === "string" && rawBody.spuCode.trim()
        ? rawBody.spuCode.trim().toUpperCase()
        : existing.spuCode || `WFSPU${id.slice(-4).toUpperCase()}`;

    const incomingSkuCodes =
      Array.isArray(rawBody.skus) && rawBody.skus.length > 0
        ? rawBody.skus.map((s) => String((s as Record<string, unknown>).skuCode || "").trim().toUpperCase())
        : [];
    if (incomingSkuCodes.length > 0) {
      const seen = new Set<string>();
      for (const code of incomingSkuCodes) {
        if (seen.has(code)) {
          throw new BusinessError(
            "SKU_ALREADY_EXISTS",
            `Kode SKU "${code}" duplikat di dalam form.`,
            422
          );
        }
        seen.add(code);
      }
    }

    const [conflictSpu, conflictSkus, resolvedCat] = await Promise.all([
      nextSpu !== existing.spuCode ? productRepository.findBySpu(nextSpu) : Promise.resolve(null),
      incomingSkuCodes.length > 0
        ? prisma.productSku.findMany({
            where: { skuCode: { in: incomingSkuCodes }, productId: { not: id } },
            select: { skuCode: true },
          })
        : Promise.resolve([]),
      rawBody.categoryId !== undefined || rawBody.category !== undefined
        ? resolveCategory(rawBody)
        : Promise.resolve({ categoryId: existing.categoryId, category: existing.category }),
    ]);

    if (conflictSpu && conflictSpu.id !== id) {
      throw new BusinessError("SPU_ALREADY_EXISTS", `Kode SPU "${nextSpu}" sudah digunakan.`, 422);
    }
    if (conflictSkus.length > 0) {
      throw new BusinessError(
        "SKU_ALREADY_EXISTS",
        `Kode SKU "${conflictSkus[0].skuCode}" sudah digunakan produk lain.`,
        422
      );
    }

    const { categoryId, category } = resolvedCat;
    const isActive = rawBody.isActive !== undefined ? Boolean(rawBody.isActive) : existing.isActive;

    return prisma.$transaction(async (tx) => {
      let totalStock = existing.stock;
      let minPrice = existing.price;
      let sizesStr = existing.sizes;

      if (Array.isArray(rawBody.skus) && rawBody.skus.length > 0) {
        const incomingSkus = normalizeSkus(
          rawBody,
          nextSpu,
          Number(rawBody.price ?? existing.price),
          Number(rawBody.stock ?? existing.stock),
          String(rawBody.sizes ?? existing.sizes)
        );

        const existingSkuMap = new Map(existing.skus.map((s) => [s.id, s]));
        const keepIds = incomingSkus.map((s) => s.id).filter(Boolean) as string[];
        const removedCount = existing.skus.filter((s) => !keepIds.includes(s.id)).length;

        const newSkus = incomingSkus.filter((s) => !s.id);
        const changedSkus = incomingSkus.filter((s) => {
          if (!s.id) return false;
          const prev = existingSkuMap.get(s.id);
          if (!prev) return true;
          return (
            prev.skuCode !== s.skuCode ||
            prev.color !== s.color ||
            prev.size !== s.size ||
            prev.price !== s.price ||
            prev.stock !== s.stock ||
            (prev.imageUrl || null) !== (s.imageUrl || null)
          );
        });

        const ops: Promise<unknown>[] = [];
        if (removedCount > 0) {
          ops.push(
            tx.productSku.deleteMany({
              where: {
                productId: id,
                ...(keepIds.length > 0 ? { id: { notIn: keepIds } } : {}),
              },
            })
          );
        }
        if (newSkus.length > 0) {
          ops.push(
            tx.productSku.createMany({
              data: newSkus.map((sku) => ({
                productId: id,
                skuCode: sku.skuCode,
                color: sku.color,
                size: sku.size,
                price: sku.price,
                stock: sku.stock,
                imageUrl: sku.imageUrl || null,
              })),
            })
          );
        }
        for (const sku of changedSkus) {
          ops.push(
            tx.productSku.update({
              where: { id: sku.id! },
              data: {
                skuCode: sku.skuCode,
                color: sku.color,
                size: sku.size,
                price: sku.price,
                stock: sku.stock,
                imageUrl: sku.imageUrl || null,
              },
            })
          );
        }

        if (ops.length > 0) {
          await Promise.all(ops);
        }

        totalStock = incomingSkus.reduce((sum, s) => sum + s.stock, 0);
        minPrice = Math.min(...incomingSkus.map((s) => s.price));
        sizesStr = Array.from(new Set(incomingSkus.map((s) => s.size))).join(",");
      }

      return tx.product.update({
        where: { id },
        data: {
          spuCode: nextSpu,
          name,
          category,
          categoryId,
          price: minPrice,
          stock: totalStock,
          sizes: sizesStr,
          description,
          imageUrl: images[0],
          images,
          isActive,
        },
        include: { skus: { orderBy: { createdAt: "asc" } }, categoryRef: true },
      });
    });
  },

  async remove(id: string) {
    const existing = await productRepository.findById(id);
    if (!existing) {
      throw new NotFoundError("PRODUCT_NOT_FOUND", "Produk tidak ditemukan.");
    }
    await productRepository.delete(id);
    return { id };
  },
};
