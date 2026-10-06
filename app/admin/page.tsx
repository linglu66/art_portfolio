"use client"

import { upload } from "@vercel/blob/client"
import { useCallback, useEffect, useRef, useState } from "react"

import type { Gallery, GallerySection } from "@/lib/gallery"

/**
 * Gallery editor for the home page.
 *
 * Deliberately plain: it is used one-handed on a phone at a market table, so
 * every control is a large tap target and reordering is up/down buttons rather
 * than drag-and-drop, which is fiddly on touch. Nothing is written until "save
 * and publish" — everything before that is local state.
 */
export default function AdminPage() {
  const [signedIn, setSignedIn] = useState(false)
  const [checking, setChecking] = useState(true)
  const [gallery, setGallery] = useState<Gallery | null>(null)
  const [storageReady, setStorageReady] = useState(true)
  const [dirty, setDirty] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    // Trailing slashes are required: `trailingSlash: true` would 308-redirect
    // these away from the handler otherwise (same as the checkout call).
    const res = await fetch("/api/admin/gallery/", { cache: "no-store" })
    if (res.status === 401) {
      setSignedIn(false)
      return
    }
    if (!res.ok) {
      setError("Could not load the gallery.")
      return
    }
    const data = await res.json()
    setGallery(data.gallery)
    setStorageReady(data.storageReady)
    setSignedIn(true)
    setDirty(false)
  }, [])

  useEffect(() => {
    load().finally(() => setChecking(false))
  }, [load])

  // A half-finished edit is easy to lose on a phone when the browser reclaims
  // the tab, so warn before the page goes away with unsaved changes.
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const update = (next: Gallery) => {
    setGallery(next)
    setDirty(true)
    setStatus(null)
  }

  const save = async () => {
    if (!gallery) return
    setStatus("saving…")
    setError(null)
    const res = await fetch("/api/admin/gallery/", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gallery }),
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      setStatus(null)
      setError(data.error ?? "Could not save.")
      return
    }
    setDirty(false)
    setStatus("published — the home page is updated")
  }

  if (checking) return <Shell><p>loading…</p></Shell>
  if (!signedIn) return <Shell><LoginForm onSignedIn={load} /></Shell>

  return (
    <Shell>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-3xl font-semibold">edit home page</p>
        <button
          className="underline text-base"
          onClick={async () => {
            await fetch("/api/admin/logout/", { method: "POST" })
            setSignedIn(false)
          }}
        >
          sign out
        </button>
      </div>

      {!storageReady && (
        <Notice tone="warn">
          BLOB_READ_WRITE_TOKEN is not set, so this is showing the built-in seed content and
          saving is turned off. Connect a Blob store to the project and redeploy.
        </Notice>
      )}
      {error && <Notice tone="error">{error}</Notice>}

      {gallery?.sections.map((section, sectionIndex) => (
        <SectionEditor
          key={section.id}
          section={section}
          onChange={(next) => {
            const sections = [...gallery.sections]
            sections[sectionIndex] = next
            update({ sections })
          }}
        />
      ))}

      {/* Sticky so the save button is reachable without scrolling back up. */}
      <div className="sticky bottom-0 -mx-4 mt-8 border-t border-gray-200 bg-white px-4 py-3 md:-mx-8 md:px-8">
        <div className="flex items-center gap-4">
          <button
            onClick={save}
            disabled={!dirty || !storageReady}
            className="rounded-md border-2 border-gray-900 px-4 py-2 text-lg font-semibold disabled:cursor-not-allowed disabled:border-gray-300 disabled:text-gray-400"
          >
            save and publish
          </button>
          <span className="text-base">
            {status ?? (dirty ? "unsaved changes" : "no changes")}
          </span>
        </div>
      </div>
    </Shell>
  )
}

function SectionEditor({
  section,
  onChange,
}: {
  section: GallerySection
  onChange: (next: GallerySection) => void
}) {
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const addFiles = async (files: FileList) => {
    setUploading(true)
    setUploadError(null)
    const added: GallerySection["images"] = []
    try {
      for (const file of Array.from(files)) {
        // Uploads go browser → Blob directly; see app/api/admin/upload.
        const blob = await upload(cleanFilename(file.name), file, {
          access: "public",
          handleUploadUrl: "/api/admin/upload/",
        })
        added.push({ src: blob.url, alt: altFromFilename(file.name) })
      }
      onChange({ ...section, images: [...section.images, ...added] })
    } catch (err) {
      // Anything already uploaded in this batch is still worth keeping.
      if (added.length > 0) onChange({ ...section, images: [...section.images, ...added] })
      setUploadError((err as Error).message || "Upload failed.")
    } finally {
      setUploading(false)
      if (fileInput.current) fileInput.current.value = ""
    }
  }

  const move = (from: number, to: number) => {
    if (to < 0 || to >= section.images.length) return
    const images = [...section.images]
    const [moved] = images.splice(from, 1)
    images.splice(to, 0, moved)
    onChange({ ...section, images })
  }

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-dotted border-gray-900 pb-2">
        <input
          value={section.title}
          onChange={(e) => onChange({ ...section, title: e.target.value })}
          aria-label="section title"
          className="min-w-0 flex-1 bg-transparent text-2xl font-bold tracking-tight outline-none focus:bg-yellow-50"
        />
        <label className="text-base">
          up to{" "}
          <select
            value={section.maxColumns}
            onChange={(e) =>
              onChange({ ...section, maxColumns: Number(e.target.value) as 2 | 3 | 4 })
            }
            className="border border-gray-300 rounded px-1 py-0.5"
          >
            <option value={2}>2</option>
            <option value={3}>3</option>
            <option value={4}>4</option>
          </select>{" "}
          columns
        </label>
      </div>

      <ul className="mt-3">
        {section.images.map((image, index) => (
          <li key={`${image.src}-${index}`} className="flex items-start gap-3 border-b border-gray-100 py-2">
            {/* A plain <img>: these are arbitrary Blob URLs and this is an
                internal tool, so the optimizer buys nothing here. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image.src} alt="" className="h-16 w-16 flex-none rounded object-cover" />
            <input
              value={image.alt}
              placeholder="describe the image"
              onChange={(e) => {
                const images = [...section.images]
                images[index] = { ...image, alt: e.target.value }
                onChange({ ...section, images })
              }}
              className="min-w-0 flex-1 border-b border-gray-300 bg-transparent py-2 text-base outline-none focus:border-gray-900"
            />
            <div className="flex flex-none gap-1">
              <SmallButton label="move up" onClick={() => move(index, index - 1)}>↑</SmallButton>
              <SmallButton label="move down" onClick={() => move(index, index + 1)}>↓</SmallButton>
              <SmallButton
                label="remove"
                onClick={() =>
                  onChange({ ...section, images: section.images.filter((_, i) => i !== index) })
                }
              >
                ✕
              </SmallButton>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-3">
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          disabled={uploading}
          onChange={(e) => e.target.files?.length && addFiles(e.target.files)}
          className="text-base"
        />
        {uploading && <p className="mt-1 text-base">uploading…</p>}
        {uploadError && <p className="mt-1 text-base text-red-700">{uploadError}</p>}
      </div>
    </section>
  )
}

function LoginForm({ onSignedIn }: { onSignedIn: () => void }) {
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  return (
    <form
      className="max-w-sm"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setError(null)
        const res = await fetch("/api/admin/login/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password }),
        })
        setBusy(false)
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          setError(data.error ?? "Could not sign in.")
          return
        }
        setPassword("")
        onSignedIn()
      }}
    >
      <p className="text-3xl font-semibold">sign in</p>
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="current-password"
        aria-label="password"
        className="mt-4 w-full border-b-2 border-gray-900 bg-transparent py-2 text-lg outline-none"
      />
      <button
        type="submit"
        disabled={busy}
        className="mt-4 rounded-md border-2 border-gray-900 px-4 py-2 text-lg font-semibold disabled:border-gray-300 disabled:text-gray-400"
      >
        {busy ? "…" : "sign in"}
      </button>
      {error && <p className="mt-3 text-base text-red-700">{error}</p>}
    </form>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-[900px] p-4 md:p-8">{children}</div>
}

function Notice({ tone, children }: { tone: "warn" | "error"; children: React.ReactNode }) {
  const styles = tone === "error" ? "border-red-700 text-red-700" : "border-gray-900"
  return <p className={`mt-4 rounded-md border-2 border-dotted p-3 text-base ${styles}`}>{children}</p>
}

function SmallButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="h-9 w-9 rounded border border-gray-300 text-base leading-none hover:border-gray-900"
    >
      {children}
    </button>
  )
}

/**
 * Blob paths are case-sensitive and Ling's files arrive named things like
 * `Talisman Combo——2A.png`, so they get normalised on the way in — the same
 * rule the repo's `public/images` files follow.
 */
function cleanFilename(name: string): string {
  const dot = name.lastIndexOf(".")
  const stem = dot === -1 ? name : name.slice(0, dot)
  const ext = dot === -1 ? "" : name.slice(dot).toLowerCase()
  const slug =
    stem
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "image"
  return `gallery/${slug}${ext}`
}

function altFromFilename(name: string): string {
  const dot = name.lastIndexOf(".")
  const stem = dot === -1 ? name : name.slice(0, dot)
  return stem.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
}
