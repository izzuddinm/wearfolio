/**
 * Centralized feature flags configurable per client via environment variables (.env / Vercel).
 * Flip any flag to "true" in Environment Variables and redeploy to activate the add-on.
 */
export const FEATURES = {
  /**
   * Add-on: Upload custom image per SKU + auto-switch product image when selecting color/SKU.
   * Default: false (SPU-level multi-photo gallery only).
   */
  skuImages: process.env.NEXT_PUBLIC_ENABLE_SKU_IMAGES === "true",

  /**
   * Dynamic Category Management in Admin + Category Filter Pills & Popular Category Hints on Storefront.
   * Default: true (included in Base Package; set "false" in env to hide for single-category stores).
   */
  categories: process.env.NEXT_PUBLIC_ENABLE_CATEGORIES !== "false",
} as const;
