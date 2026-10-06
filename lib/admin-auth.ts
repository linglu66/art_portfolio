import { createHmac, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"

/**
 * Authentication for /admin.
 *
 * One person edits this site, so there are no accounts: a single password in
 * `ADMIN_PASSWORD` is exchanged for a signed, expiring cookie. The cookie
 * carries only an expiry timestamp and its signature — there is no session
 * store to keep, and nothing useful in the cookie if it leaks after expiry.
 */

export const ADMIN_COOKIE = "fl_admin"

/** Long enough to survive a day of tabling without re-entering a password. */
const SESSION_SECONDS = 60 * 60 * 24 * 14

function signingKey(): string | null {
  // A dedicated secret is preferred, but deriving one from the password keeps
  // the setup to a single env var. Rotating the password invalidates sessions,
  // which is the desirable behaviour anyway.
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD
  return secret || null
}

export function isAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD)
}

function sign(payload: string, key: string): string {
  return createHmac("sha256", key).update(payload).digest("hex")
}

/** Constant-time compare that tolerates length mismatches without throwing. */
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) {
    // Still burn a comparison so the timing does not reveal the length.
    timingSafeEqual(bufA, bufA)
    return false
  }
  return timingSafeEqual(bufA, bufB)
}

export function checkPassword(candidate: unknown): boolean {
  const expected = process.env.ADMIN_PASSWORD
  if (!expected || typeof candidate !== "string") return false
  return safeEqual(candidate, expected)
}

export function createSessionToken(): string {
  const key = signingKey()
  if (!key) throw new Error("ADMIN_PASSWORD is not set; cannot create a session")
  const expiresAt = String(Date.now() + SESSION_SECONDS * 1000)
  return `${expiresAt}.${sign(expiresAt, key)}`
}

export function verifySessionToken(token: unknown): boolean {
  const key = signingKey()
  if (!key || typeof token !== "string") return false

  const separator = token.indexOf(".")
  if (separator === -1) return false

  const expiresAt = token.slice(0, separator)
  const signature = token.slice(separator + 1)
  if (!safeEqual(signature, sign(expiresAt, key))) return false

  const expiry = Number(expiresAt)
  return Number.isFinite(expiry) && expiry > Date.now()
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  // Vercel always serves this site over HTTPS; plain `next dev` does not.
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_SECONDS,
}

/** Server-side guard for admin route handlers. */
export async function isAuthenticated(): Promise<boolean> {
  const store = await cookies()
  return verifySessionToken(store.get(ADMIN_COOKIE)?.value)
}
