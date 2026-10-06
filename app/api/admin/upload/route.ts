import { handleUpload, type HandleUploadBody } from "@vercel/blob/client"
import { NextRequest, NextResponse } from "next/server"

import { isAuthenticated } from "@/lib/admin-auth"

/**
 * Issues short-lived tokens so the browser can upload straight to Vercel Blob.
 *
 * The file never passes through this route, which matters: Ling's photos come
 * off a camera at several MB each and a serverless function body caps out at
 * 4.5MB. The browser talks to Blob directly and only the resulting URL comes
 * back to us.
 */
export async function POST(req: NextRequest) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 })
  }

  let body: HandleUploadBody
  try {
    body = (await req.json()) as HandleUploadBody
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }

  try {
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"],
        // Two uploads of `IMG_0001.jpg` must not overwrite each other.
        addRandomSuffix: true,
        maximumSizeInBytes: 25 * 1024 * 1024,
      }),
      // Fires from Blob, not the browser, so it cannot run against localhost.
      // Nothing depends on it — the client stores the URL it gets back.
      onUploadCompleted: async () => {},
    })

    return NextResponse.json(result)
  } catch (err) {
    console.error("Blob upload token request failed:", err)
    return NextResponse.json({ error: (err as Error).message }, { status: 400 })
  }
}
