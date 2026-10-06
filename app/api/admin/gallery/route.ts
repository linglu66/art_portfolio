import { NextRequest, NextResponse } from "next/server"

import { isAuthenticated } from "@/lib/admin-auth"
import { parseGallery } from "@/lib/gallery"
import { readGalleryUncached, writeGallery } from "@/lib/gallery-store"

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 })
  }

  return NextResponse.json({
    gallery: await readGalleryUncached(),
    // The editor disables saving when storage is missing rather than letting a
    // save fail after the fact.
    storageReady: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
  })
}

export async function PUT(req: NextRequest) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }

  // Validate with the same parser the public page uses, so nothing can be
  // stored that the page would then silently drop.
  const gallery = parseGallery((body as { gallery?: unknown })?.gallery)
  if (!gallery) {
    return NextResponse.json(
      { error: "That gallery is empty or malformed, so it was not saved" },
      { status: 400 },
    )
  }

  try {
    await writeGallery(gallery)
  } catch (err) {
    console.error("Saving the gallery failed:", err)
    return NextResponse.json({ error: "Could not save. Nothing was changed." }, { status: 502 })
  }

  return NextResponse.json({ ok: true, gallery })
}
