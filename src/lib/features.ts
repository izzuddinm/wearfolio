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
   * Add-on: Dynamic Category Management in Admin + Category Filter Pills & Popular Category Hints on Storefront.
   * Default: false (clean uncategorized product catalog + search & price/newest sorting).
   */
  categories: process.env.NEXT_PUBLIC_ENABLE_CATEGORIES === "true",
} as const;
