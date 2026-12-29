"use client"

import { useEffect, useRef } from "react"

/**
 * A short silent clip that loops like a GIF. Click or tap to pause.
 * The poster is the same path with .jpg. Files should have no audio track.
 */
export default function LoopClip({ src, label }: { src: string; label: string }) {
  const video = useRef<HTMLVideoElement>(null)

  const play = () => {
    const el = video.current
    if (!el) return
    // React does not reliably set `muted` in the HTML, and phones need it to autoplay.
    el.muted = true
    el.play().catch(() => {})
  }

  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) play()
  }, [])

  return (
    <button
      type="button"
      aria-label={`${label}, play or pause`}
      onClick={() => (video.current?.paused ? play() : video.current?.pause())}
      className="block w-full"
    >
      <video
        ref={video}
        src={src}
        poster={src.replace(/\.mp4$/, ".jpg")}
        muted
        loop
        playsInline
        preload="metadata"
        width={652}
        height={920}
        className="w-full h-auto"
      />
    </button>
  )
}
