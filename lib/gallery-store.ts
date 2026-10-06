import { head, put } from "@vercel/blob"
import { revalidateTag, unstable_cache } from "next/cache"

import { Gallery, SEED_GALLERY, parseGallery } from "@/lib/gallery"

/**
 * Blob-backed storage for the home page gallery.
 *
 * One JSON object under a fixed pathname, overwritten on every save. There is
 * exactly one editor (Ling), so last-write-wins is the right amount of
 * concurrency control — no locking, no revisions.
 */

const GALLERY_PATHNAME = "gallery/gallery.json"
export const GALLERY_CACHE_TAG = "gallery"

function isConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN)
}

/**
 * Reads straight from Blob with no caching. Used by /admin, which must always
 * see the true current state before it writes it back.
 */
export async function readGalleryUncached(): Promise<Gallery> {
  if (!isConfigured()) return SEED_GALLERY

  try {
    // `head` gives the current URL for the pathname; fetching the public URL
    // directly avoids pulling the whole object through the Blob SDK.
    const meta = await head(GALLERY_PATHNAME)
    const res = await fetch(meta.url, { cache: "no-store" })
    if (!res.ok) throw new Error(`Blob fetch failed with ${res.status}`)
    return parseGallery(await res.json()) ?? SEED_GALLERY
  } catch (err) {
    // A missing blob is the normal first-run state, not an error worth shouting
    // about; anything else is worth a log line but still falls back to the seed
    // so the home page always renders something.
    if (!isNotFound(err)) {
      console.error("Could not read the gallery from Blob; falling back to the seed:", err)
    }
    return SEED_GALLERY
  }
}

/**
 * Cached read for public pages. Invalidated by tag on every save, so the site
 * updates the moment /admin saves rather than on a timer.
 */
export const readGallery = unstable_cache(readGalleryUncached, ["gallery"], {
  tags: [GALLERY_CACHE_TAG],
})

export async function writeGallery(gallery: Gallery): Promise<void> {
  if (!isConfigured()) {
    throw new Error("BLOB_READ_WRITE_TOKEN is not set; the gallery is read-only")
  }

  await put(GALLERY_PATHNAME, JSON.stringify(gallery, null, 2), {
    access: "public",
    contentType: "application/json",
    // A fixed pathname that we overwrite is what makes this a single document
    // rather than an ever-growing pile of versions.
    addRandomSuffix: false,
    allowOverwrite: true,
    // The URL is stable, so the CDN must not serve a stale copy back to us.
    cacheControlMaxAge: 0,
  })

  revalidateTag(GALLERY_CACHE_TAG)
}

function isNotFound(err: unknown): boolean {
  return err instanceof Error && /not ?found/i.test(err.message)
}
