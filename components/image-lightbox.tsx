"use client"

import Image from "next/image"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"

interface LightboxImage {
  src: string
  alt: string
}

/**
 * Click-to-enlarge for every image inside it.
 *
 * Thumbnails are `ZoomButton`s, which only carry data attributes, so the page
 * itself can stay a server component. The set of images is read from the DOM
 * when one is opened, which keeps prev/next in the same order as the page.
 *
 * Saving is discouraged, not prevented: no right-click menu, no dragging, no
 * long-press save. Anything a browser can show can still be screenshotted.
 */
export default function ImageLightbox({ children }: { children: ReactNode }) {
  const [images, setImages] = useState<LightboxImage[]>([])
  const [index, setIndex] = useState<number | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  const isOpen = index !== null

  const close = useCallback(() => {
    setIndex(null)
    opener.current?.focus({ preventScroll: true })
  }, [])

  const step = useCallback(
    (by: number) =>
      setIndex((i) => (i === null ? i : (i + by + images.length) % images.length)),
    [images.length],
  )

  useEffect(() => {
    if (!isOpen) return
    closeButton.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close()
      if (e.key === "ArrowLeft") step(-1)
      if (e.key === "ArrowRight") step(1)
      if (e.key === "Tab") {
        // Keep focus on the three controls while the page behind is covered.
        const controls = Array.from(
          document.querySelectorAll<HTMLElement>("[data-lightbox] button"),
        )
        const at = controls.indexOf(document.activeElement as HTMLElement)
        const next = (at + (e.shiftKey ? -1 : 1) + controls.length) % controls.length
        e.preventDefault()
        controls[next]?.focus()
      }
    }
    const { overflow } = document.documentElement.style
    document.documentElement.style.overflow = "hidden"
    window.addEventListener("keydown", onKey)
    return () => {
      document.documentElement.style.overflow = overflow
      window.removeEventListener("keydown", onKey)
    }
  }, [isOpen, close, step])

  const current = index === null ? null : images[index]

  return (
    <div
      ref={root}
      onClick={(e) => {
        const button = (e.target as HTMLElement).closest<HTMLElement>("[data-zoom-src]")
        if (!button || !root.current) return
        const all = Array.from(root.current.querySelectorAll<HTMLElement>("[data-zoom-src]"))
        opener.current = button
        setImages(all.map((el) => ({ src: el.dataset.zoomSrc ?? "", alt: el.dataset.zoomAlt ?? "" })))
        setIndex(all.indexOf(button))
      }}
      onContextMenu={(e) => {
        if ((e.target as HTMLElement).closest("[data-zoom-src]")) e.preventDefault()
      }}
      onDragStart={(e) => {
        if ((e.target as HTMLElement).closest("[data-zoom-src]")) e.preventDefault()
      }}
    >
      {children}

      {current &&
        createPortal(
          <div
            data-lightbox
            role="dialog"
            aria-modal="true"
            aria-label={current.alt || "image"}
            className="fixed inset-0 z-[100] bg-white select-none font-mono text-gray-900 touch-pinch-zoom [-webkit-touch-callout:none]"
            // React bubbles portal events to the wrapper above; keep them here.
            onClick={(e) => {
              e.stopPropagation()
              close()
            }}
            onContextMenu={(e) => e.preventDefault()}
            onTouchStart={(e) => {
              touchStart.current =
                e.touches.length === 1
                  ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
                  : null
            }}
            onTouchEnd={(e) => {
              const start = touchStart.current
              touchStart.current = null
              // Ignore swipes while pinch-zoomed in: that is panning.
              if (!start || (window.visualViewport?.scale ?? 1) > 1.05) return
              const dx = e.changedTouches[0].clientX - start.x
              const dy = e.changedTouches[0].clientY - start.y
              if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1)
            }}
          >
            {/* The image ignores the pointer, so there is nothing to save or drag. */}
            <div className="absolute inset-x-4 top-16 bottom-20 md:inset-x-20 md:top-12 md:bottom-12 pointer-events-none">
              <span className="absolute inset-0 flex items-center justify-center text-base">loading…</span>
              <Image
                key={current.src}
                src={current.src}
                alt={current.alt}
                fill
                sizes="100vw"
                draggable={false}
                className="object-contain"
              />
            </div>

            <button
              ref={closeButton}
              type="button"
              aria-label="close"
              onClick={(e) => {
                e.stopPropagation()
                close()
              }}
              className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-md border border-gray-300 bg-white hover:border-gray-900"
            >
              <X size={22} />
            </button>
            <button
              type="button"
              aria-label="previous image"
              onClick={(e) => {
                e.stopPropagation()
                step(-1)
              }}
              className="absolute bottom-4 left-4 flex h-11 w-11 items-center justify-center rounded-md border border-gray-300 bg-white hover:border-gray-900 md:bottom-auto md:top-1/2 md:-translate-y-1/2"
            >
              <ChevronLeft size={22} />
            </button>
            <button
              type="button"
              aria-label="next image"
              onClick={(e) => {
                e.stopPropagation()
                step(1)
              }}
              className="absolute bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-md border border-gray-300 bg-white hover:border-gray-900 md:bottom-auto md:top-1/2 md:-translate-y-1/2"
            >
              <ChevronRight size={22} />
            </button>
          </div>,
          document.body,
        )}
    </div>
  )
}

/** A thumbnail that opens in the surrounding `ImageLightbox`. */
export function ZoomButton({
  src,
  alt,
  className = "",
  children,
}: {
  src: string
  alt: string
  className?: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      data-zoom-src={src}
      data-zoom-alt={alt}
      aria-label={`enlarge: ${alt || "image"}`}
      className={`relative block w-full cursor-zoom-in text-left select-none [-webkit-touch-callout:none] ${className}`}
    >
      {children}
    </button>
  )
}
