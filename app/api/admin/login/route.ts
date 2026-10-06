import { NextRequest, NextResponse } from "next/server"

import {
  ADMIN_COOKIE,
  checkPassword,
  createSessionToken,
  isAdminConfigured,
  sessionCookieOptions,
} from "@/lib/admin-auth"

/** Slows down repeated guesses without needing any shared state. */
const WRONG_PASSWORD_DELAY_MS = 750

export async function POST(req: NextRequest) {
  if (!isAdminConfigured()) {
    console.error("ADMIN_PASSWORD is not set; /admin cannot be used")
    return NextResponse.json({ error: "Admin is not configured" }, { status: 500 })
  }

  let body: { password?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }

  if (!checkPassword(body.password)) {
    await new Promise((resolve) => setTimeout(resolve, WRONG_PASSWORD_DELAY_MS))
    return NextResponse.json({ error: "Wrong password" }, { status: 401 })
  }

  const res = NextResponse.json({ ok: true })
  res.cookies.set(ADMIN_COOKIE, createSessionToken(), sessionCookieOptions)
  return res
}
