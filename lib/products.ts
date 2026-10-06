import productsData from "@/content/products.json"

export type StripeMode = "test" | "live"

export interface Product {
  slug: string
  /**
   * Stripe Price IDs, one per mode. Test and live are separate catalogs, so a
   * price created in one is invisible to the other and the IDs differ. Stripe
   * is the source of truth for the amount charged — `price` below is only what
   * the page displays.
   */
  priceIds: Record<StripeMode, string>
  title: string
  price: string
  inventory: number
  /** Print size bucket for the shop filter. Omitted for non-prints (e.g. zines). */
  size?: ProductSize
  /** Shows a "new" badge on the shop card. */
  new?: boolean
  image: string
  description: string
}

export const PRODUCT_SIZES = ["small", "medium", "large"] as const
export type ProductSize = (typeof PRODUCT_SIZES)[number]

export const products = productsData as Product[]

/**
 * Flat shipping, US only. Shared by the cart display and the Checkout Session
 * so the total shown can never disagree with the amount charged.
 */
export const SHIPPING_CENTS = 700

/**
 * Codes that waive shipping. Add or remove entries here and redeploy.
 * Stripe coupons discount line items rather than shipping, so this is handled
 * when the Checkout Session is built instead.
 */
const FREE_SHIPPING_CODES = ["FREESHIP", "MARKET"]

/** Case- and whitespace-insensitive. Returns false for anything unrecognised. */
export function isFreeShippingCode(code: unknown): boolean {
  if (typeof code !== "string") return false
  return FREE_SHIPPING_CODES.includes(code.trim().toUpperCase())
}

export function shippingCentsFor(code: unknown): number {
  return isFreeShippingCode(code) ? 0 : SHIPPING_CENTS
}

export function getProduct(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug)
}

/** Which catalog a secret key addresses. Restricted keys use an rk_ prefix. */
export function stripeModeForKey(key: string): StripeMode {
  return key.startsWith("sk_test_") || key.startsWith("rk_test_") ? "test" : "live"
}

export function priceIdFor(product: Product, mode: StripeMode): string {
  return product.priceIds?.[mode] ?? ""
}

/** True when a product has no Price ID in any mode, so it is not sellable at all. */
export function isUnlisted(product: Product): boolean {
  return !product.priceIds?.test && !product.priceIds?.live
}

/**
 * Parses the display price into cents for the cart subtotal. Strict on
 * purpose — a malformed price should fail loudly rather than quietly show a
 * wrong total.
 */
export function priceToCents(price: string): number {
  const match = /^\$(\d+)\.(\d{2})$/.exec(price.trim())
  if (!match) {
    throw new Error(`Unparseable price ${JSON.stringify(price)} — expected a form like "$25.00"`)
  }
  return Number(match[1]) * 100 + Number(match[2])
}
