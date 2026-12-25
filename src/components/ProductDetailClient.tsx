"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Share2 } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { FEATURES } from "@/lib/features";
import { useCart } from "./CartProvider";
import type { PublicProduct } from "./StorefrontCatalog";
import { ProductGallery } from "./product/ProductGallery";
import { ProductVariantPicker } from "./product/ProductVariantPicker";
import { ProductPurchasePanel } from "./product/ProductPurchasePanel";
import { CopyButton } from "./ui/CopyButton";

export function ProductDetailClient({ product }: { product: PublicProduct }) {
  const skus = product.skus ?? [];

  const gallery = useMemo(() => {
    const base =
      product.images && product.images.length > 0 ? product.images : [product.imageUrl];
    if (!FEATURES.skuImages) return Array.from(new Set(base));
    const skuImgs = skus
      .map((s) => s.imageUrl)
      .filter((u): u is string => Boolean(u && u.trim()));
    return Array.from(new Set([...base, ...skuImgs]));
  }, [product.images, product.imageUrl, skus]);

  const [activeImage, setActiveImage] = useState(gallery[0]);

  const colors = useMemo(
    () => Array.from(new Set(skus.map((s) => s.color))).filter(Boolean),
    [skus]
  );

  const [selectedColor, setSelectedColor] = useState(colors[0] || "Standard");

  const availableSizes = useMemo(() => {
    if (skus.length > 0) {
      return skus.filter((s) => s.color === selectedColor).map((s) => s.size);
    }
    return product.sizes
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }, [skus, selectedColor, product.sizes]);

  const [selectedSize, setSelectedSize] = useState(availableSizes[0] || "M");
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const { addItem } = useCart();
  const router = useRouter();

  const handleShareLink = () => {
    if (typeof window === "undefined") return;
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const activeSku = useMemo(() => {
    if (skus.length === 0) return null;
    return (
      skus.find((s) => s.color === selectedColor && s.size === selectedSize) ||
      skus.find((s) => s.color === selectedColor) ||
      skus[0]
    );
  }, [skus, selectedColor, selectedSize]);

  const activePrice = activeSku ? activeSku.price : product.price;
  const activeStock = activeSku ? activeSku.stock : product.stock;
  const outOfStock = activeStock <= 0;

  const handleSelectColor = (color: string) => {
    setSelectedColor(color);
    const firstForColor = skus.find((s) => s.color === color);
    if (firstForColor) {
      setSelectedSize(firstForColor.size);
      if (FEATURES.skuImages && firstForColor.imageUrl) setActiveImage(firstForColor.imageUrl);
    }
    setQuantity(1);
  };

  const handleSelectSize = (size: string) => {
    setSelectedSize(size);
    const matched = skus.find((s) => s.color === selectedColor && s.size === size);
    if (FEATURES.skuImages && matched?.imageUrl) setActiveImage(matched.imageUrl);
    setQuantity(1);
  };

  const handleAddToCart = (redirectCheckout = false) => {
    addItem(
      {
        productId: product.id,
        skuId: activeSku?.id,
        skuCode: activeSku?.skuCode,
        color: activeSku?.color,
        slug: product.slug,
        name: product.name,
        price: activePrice,
        imageUrl: (FEATURES.skuImages && activeSku?.imageUrl) || gallery[0],
        size: activeSku?.size || selectedSize,
        maxStock: activeStock,
      },
      quantity
    );
    if (redirectCheckout) {
      router.push("/checkout");
    } else {
      setAddedFeedback(true);
      setTimeout(() => setAddedFeedback(false), 1800);
    }
  };

  return (
    <div className="grid items-start gap-8 md:grid-cols-12 lg:gap-14">
      <div className="md:sticky md:top-24 md:col-span-6">
        <ProductGallery
          images={gallery}
          activeImage={activeImage}
          productName={product.name}
          onSelectImage={setActiveImage}
        />
      </div>

      <div className="flex flex-col space-y-6 md:col-span-6">
        <div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#71717A]">
              {FEATURES.categories && <span className="font-medium">{product.category}</span>}
              {product.spuCode && (
                <>
                  {FEATURES.categories && <span>•</span>}
                  <span className="inline-flex items-center gap-0.5">
                    SPU: {product.spuCode}
                    <CopyButton value={product.spuCode} label="Salin SPU" />
                  </span>
                </>
              )}
              {activeSku?.skuCode && (
                <>
                  {(FEATURES.categories || Boolean(product.spuCode)) && <span>•</span>}
                  <span className="inline-flex items-center gap-0.5">
                    SKU: {activeSku.skuCode}
                    <CopyButton value={activeSku.skuCode} label="Salin SKU" />
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={handleShareLink}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#EFEFF1] bg-[#F8F9FA] px-2.5 py-1 text-[11px] font-medium text-[#52525B] transition-colors hover:border-[#E4E4E7] hover:bg-[#F4F4F5] hover:text-[#18181B]"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" /> Disalin
                </>
              ) : (
                <>
                  <Share2 className="h-3 w-3" /> Bagikan
                </>
              )}
            </button>
          </div>

          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#18181B] sm:text-[26px]">
            {product.name}
          </h1>
        </div>

        <div className="flex items-center gap-3 border-y border-[#EFEFF1] py-4">
          <p className="text-xl font-bold tabular-nums text-[#18181B] sm:text-2xl">
            {formatRupiah(activePrice)}
          </p>
          <span
            className={`rounded-md px-2.5 py-1 text-xs font-medium ${
              outOfStock ? "bg-red-50 text-red-700" : "bg-[#F4F4F5] text-[#52525B]"
            }`}
          >
            {outOfStock ? "Stok Habis" : `Stok tersedia (${activeStock})`}
          </span>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#18181B]">Deskripsi Produk</p>
          <p className="whitespace-pre-line text-sm leading-7 text-[#52525B]">
            {product.description}
          </p>
        </div>

        <ProductVariantPicker
          colors={colors}
          selectedColor={selectedColor}
          availableSizes={availableSizes}
          selectedSize={selectedSize}
          skus={skus}
          onSelectColor={handleSelectColor}
          onSelectSize={handleSelectSize}
        />

        <ProductPurchasePanel
          quantity={quantity}
          maxStock={activeStock}
          outOfStock={outOfStock}
          addedFeedback={addedFeedback}
          onQuantityChange={setQuantity}
          onAddToCart={handleAddToCart}
        />
      </div>
    </div>
  );
}
