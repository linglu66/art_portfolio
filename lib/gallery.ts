/**
 * The home page / markets gallery.
 *
 * The gallery used to be a hardcoded `artSections` array inside
 * `components/markets-page.tsx`. It now lives in Vercel Blob so it can be
 * edited from `/admin` on the live site without a redeploy. The array below is
 * kept as the seed: it is what `/admin` starts from the first time it is
 * opened, and what the site falls back to if Blob is unreachable or not
 * configured (local dev without a token, for instance). Keeping a real fallback
 * means a storage outage degrades to "slightly out of date" rather than "blank
 * home page".
 */

export interface GalleryImage {
  /** Either a repo path (`/images/foo.png`) or an absolute Blob URL. */
  src: string
  alt: string
  /** Optional small caption shown on the image, like the market photos. */
  label?: string
}

export interface GallerySection {
  /** Stable key. Used for React keys and for addressing a section from /admin. */
  id: string
  title: string
  /**
   * How many columns the section may grow to on a wide screen. The actual
   * Tailwind classes are literal strings in `markets-page.tsx` — Tailwind can
   * only emit classes it can see in the source, so this is deliberately a
   * number and never a class name typed in by hand.
   */
  maxColumns: 2 | 3 | 4
  images: GalleryImage[]
}

export interface Gallery {
  sections: GallerySection[]
}

export const SEED_GALLERY: Gallery = {
  sections: [
    {
      id: "risograph-prints",
      title: "risograph prints",
      maxColumns: 3,
      images: [
        { src: "/images/duckstack.png", alt: "duck stack print" },
        { src: "/images/acnl.png", alt: "fish of animal crossing print" },
        { src: "/images/katamari.jpg", alt: "katamari cousins risograph print" },
        { src: "/images/roadside.png", alt: "roadside risograph landscape print" },
        { src: "/images/nishiki.png", alt: "nishiki print" },
        { src: "/images/frogs.png", alt: "frogs illustration" },
        { src: "/images/tiger.jpg", alt: "tiger risograph print" },
        { src: "/images/angel.png", alt: "angel print" },
        { src: "/images/blueberries.png", alt: "blueberries illustration" },
        { src: "/images/duckduckduck.png", alt: "duck duck duck print" },
        { src: "/images/apple_worm.png", alt: "apple worm illustration" },
      ],
    },
    {
      id: "folk-flora",
      title: "folk + flora",
      maxColumns: 3,
      images: [
        { src: "/images/double_blossom_light.png", alt: "double blossom print" },
        { src: "/images/heron.jpg", alt: "heron at dusk risograph print" },
        { src: "/images/talisman_combo_2a.png", alt: "talisman prints combo" },
        { src: "/images/walk4.png", alt: "autumn walk print" },
        { src: "/images/double_clover_light.png", alt: "double clover print" },
        { src: "/images/talisman_combo_2b.png", alt: "talisman prints combo" },
      ],
    },
    {
      id: "comics-zines",
      title: "handmade comics and zines",
      maxColumns: 3,
      images: [
        { src: "/images/tomorrow/tomorrow_cover.jpg", alt: "tomorrow, a breakup memoir, risograph comic cover", label: "tomorrow: a breakup memoir" },
        { src: "/images/tomorrow/tomorrow_wip.jpg", alt: "stacks of tomorrow comics being assembled" },
        { src: "/images/tomorrow/tomorrow_spreads_1_flat.jpg", alt: "three staggered spreads from the tomorrow comic" },
        { src: "/images/figures_of_speech.jpg", alt: "front and back covers of the figures of speech sketch zine" },
        { src: "/images/p8.jpg", alt: "crossed wires comic spread" },
        { src: "/images/crossed_wires.png", alt: "crossed wires risograph minicomic cover", label: "crossed wires: a coming of age comic" },
        { src: "/images/comic2.jpg", alt: "comic page" },
        { src: "/images/p6.jpg", alt: "crossed wires comic spread" },
        { src: "/images/comic3.jpg", alt: "comic page" },
        { src: "/images/comic.png", alt: "comic page", label: "comic dailies: little diary comics" },
      ],
    },
  ],
}

/**
 * Every column class as a literal string so Tailwind emits all of them.
 * Tablets (768–1023px) always get 2 columns; see CLAUDE.md.
 */
export const COLUMN_CLASSES: Record<GallerySection["maxColumns"], string> = {
  2: "columns-1 md:columns-2",
  3: "columns-1 md:columns-2 lg:columns-3",
  4: "columns-1 md:columns-2 lg:columns-3 xl:columns-4",
}

/**
 * Narrows arbitrary parsed JSON to a Gallery, dropping anything malformed.
 * The stored blob is the only untrusted input the home page renders, so it is
 * validated here rather than trusted because we wrote it.
 */
export function parseGallery(input: unknown): Gallery | null {
  if (typeof input !== "object" || input === null) return null
  const sections = (input as { sections?: unknown }).sections
  if (!Array.isArray(sections)) return null

  const clean: GallerySection[] = []
  for (const raw of sections) {
    if (typeof raw !== "object" || raw === null) continue
    const s = raw as Record<string, unknown>
    if (typeof s.id !== "string" || typeof s.title !== "string") continue

    const maxColumns = Number(s.maxColumns)
    if (maxColumns !== 2 && maxColumns !== 3 && maxColumns !== 4) continue

    const images: GalleryImage[] = []
    if (Array.isArray(s.images)) {
      for (const rawImg of s.images) {
        if (typeof rawImg !== "object" || rawImg === null) continue
        const img = rawImg as Record<string, unknown>
        if (typeof img.src !== "string" || !isAllowedSrc(img.src)) continue
        images.push({
          src: img.src,
          alt: typeof img.alt === "string" ? img.alt : "",
          ...(typeof img.label === "string" && img.label ? { label: img.label } : {}),
        })
      }
    }

    clean.push({ id: s.id, title: s.title, maxColumns, images })
  }

  return clean.length > 0 ? { sections: clean } : null
}

/**
 * Only repo-relative image paths and Vercel Blob URLs may be rendered. This
 * stops a stored value from pointing `next/image` at an arbitrary host.
 */
export function isAllowedSrc(src: string): boolean {
  if (src.startsWith("/images/")) return true
  try {
    const url = new URL(src)
    return url.protocol === "https:" && url.hostname.endsWith(".public.blob.vercel-storage.com")
  } catch {
    return false
  }
}
