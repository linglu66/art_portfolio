"use client"

import { useState } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { useCart } from "@/components/cart-context"
import { isUnlisted, PRODUCT_SIZES, products, type ProductSize } from "@/lib/products"

type SizeFilter = "all" | ProductSize

const SIZE_FILTERS: SizeFilter[] = ["all", ...PRODUCT_SIZES]

export default function ShopPage() {
  const { add, lines } = useCart()
  const [sizeFilter, setSizeFilter] = useState<SizeFilter>("all")

  const visibleProducts =
    sizeFilter === "all" ? products : products.filter((p) => p.size === sizeFilter)

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-center mb-6">Shop</h1>

      <div className="flex flex-wrap justify-center gap-2 mb-8" role="group" aria-label="Filter by size">
        {SIZE_FILTERS.map((size) => {
          const active = sizeFilter === size
          return (
            <button
              key={size}
              type="button"
              aria-pressed={active}
              onClick={() => setSizeFilter(size)}
              className={`rounded-full border border-black px-4 py-1.5 text-sm transition-colors ${
                active ? "bg-black text-white" : "bg-white text-black hover:bg-gray-100"
              }`}
            >
              {size}
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
        {visibleProducts.map((product) => {
          const inCart = lines.find((l) => l.slug === product.slug)?.quantity ?? 0
          const soldOut = product.inventory === 0
          const maxedOut = inCart >= product.inventory
          // No Stripe Price ID means checkout would reject it, so don't let it
          // into the cart in the first place.
          const notListed = isUnlisted(product)

          return (
            <div
              key={product.slug}
              className="border border-gray-300 rounded-lg p-4 flex flex-col h-full"
            >
              {/* Portrait container filled edge to edge — no letterboxing. */}
              <div className="aspect-[3/4] relative mb-4 bg-gray-50 rounded overflow-hidden">
                <Image
                  src={product.image}
                  alt={product.title}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                  className="object-cover rounded"
                />
                {product.new && (
                  <span className="absolute top-2 left-2 rounded-full bg-black px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">
                    new
                  </span>
                )}
              </div>

              <div className="flex flex-col flex-grow">
                <h3 className="font-semibold text-lg mb-2">{product.title}</h3>
                <p className="text-gray-600 text-sm mb-4 flex-grow">{product.description}</p>

                <div className="mt-auto">
                  <p className="text-xl font-bold mb-4">{product.price}</p>

                  {notListed ? (
                    <Button className="w-full bg-gray-200 text-gray-900 hover:bg-gray-300" disabled>
                      coming soon
                    </Button>
                  ) : soldOut ? (
                    <Button className="w-full bg-gray-200 text-gray-900 hover:bg-gray-300" disabled>
                      sold out
                    </Button>
                  ) : (
                    <Button
                      className="w-full border border-black bg-white text-black hover:bg-black hover:text-white"
                      disabled={maxedOut}
                      onClick={() => add(product.slug)}
                    >
                      {maxedOut ? "all in cart" : "add to cart"}
                    </Button>
                  )}

                  {inCart > 0 && (
                    <p className="text-xs text-gray-500 mt-2 text-center">{inCart} in cart</p>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
