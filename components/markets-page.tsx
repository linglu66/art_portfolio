import Image from "next/image"
import Link from "next/link"

import ImageLightbox, { ZoomButton } from "@/components/image-lightbox"
import { COLUMN_CLASSES } from "@/lib/gallery"
import { readGallery } from "@/lib/gallery-store"

const base = '';

const marketFocus = {
  src: "/images/markets/renegade_nyc_2026_tall.jpg",
  alt: "ling at the fishlooker booth at renegade craft fair nyc 2026",
  label: "nyc renegade 2026",
}

const marketShots: { src: string; alt: string; label?: string; position?: string }[] = [
  { src: "/images/markets/renegade_2026.jpg", alt: "ling at the fishlooker booth at renegade craft fair chicago 2026", label: "chicago renegade 2026", position: "object-[50%_42%]" },
  { src: "/images/markets/tcaf_2026.jpg", alt: "fishlooker booth at toronto comic arts festival 2026", label: "tcaf 2026", position: "object-[31%_50%]" },
  { src: "/images/markets/booth1.jpg", alt: "ling tabling at jersey art book fair 2026", label: "jersey art book fair 2026", position: "object-[50%_35%]" },
  // scaled up so the crop matches the tighter square it had before
  { src: "/images/markets/table2.jpg", alt: "table spread of prints, zines, and stickers", position: "scale-[1.33]" },
]

export default async function MarketsPage() {
  // Editable from /admin; falls back to the seed in lib/gallery.ts.
  const gallery = await readGallery()

  return (
    <ImageLightbox>
    <div className="p-4 md:p-8 max-w-[2000px] mx-auto">
      {/* intro: text left, art gallery right */}
      <div className="grid md:grid-cols-[1fr_5fr] gap-6 md:gap-8">
        <div className="text-sm md:text-base md:sticky md:top-8 md:self-start">
          <p className="text-3xl font-semibold">hello!</p>
          <p className="mt-4 mb-4">
            i&apos;m ling (fishlooker), an illustrator and comic artist in
            new york.
          </p>
          <p className="mb-4">
            i make risograph prints, handmade comics, and zines full of odd
            little animals, tangled plants, and patterns inspired by the folk
            art and textiles i grew up with. i like making things that feel
            bright, warm, and a little nostalgic.
          </p>
          <p className="font-semibold mb-2">merch</p>
          <ul className="mb-6 list-disc list-inside">
            <li>risograph prints</li>
            <li>comics &amp; zines</li>
            <li>stationery</li>
          </ul>
          <ul className="mb-6">
            <li>
              shop: <Link href="/shop" className="underline">fishlooker.com/shop</Link>
            </li>
            <li>
              instagram: <a href="https://instagram.com/fishlooker" className="underline" target="_blank" rel="noopener noreferrer">@fishlooker</a>
            </li>
            <li>
              email: <a href="mailto:hello@fishlooker.com" className="underline">hello@fishlooker.com</a>
            </li>
          </ul>
          <p className="font-semibold mb-1">wholesale</p>
          <p className="mb-1 text-sm">order my prints and zines wholesale on faire:</p>
          <a href="https://fishlooker.faire.com" className="underline text-sm" target="_blank" rel="noopener noreferrer">fishlooker.faire.com</a>
        </div>

        <div>
          {gallery.sections.map((section, i) => (
            <div key={section.id} className="mb-8">
              {/* risograph prints needs no heading when it leads the page */}
              {!(i === 0 && section.id === "risograph-prints") && (
                <p className="text-3xl font-bold tracking-tight border-b-2 border-dotted border-gray-900 pb-2 mb-5">{section.title}</p>
              )}
              <div className={`${COLUMN_CLASSES[section.maxColumns]} gap-4`}>
                {section.images.map((img) => (
                  <div key={img.src} className="border border-gray-200 rounded-md p-2 mb-4 break-inside-avoid inline-block w-full">
                    <ZoomButton src={img.src} alt={img.alt}>
                      <Image
                        src={img.src.startsWith("/") ? `${base}${img.src}` : img.src}
                        width={400}
                        height={400}
                        alt={img.alt}
                        className="w-full h-auto rounded-md"
                      />
                      {img.label && (
                        <span className="absolute bottom-2 left-2 rounded-md bg-white/90 px-2 py-1 text-xs md:text-sm">
                          {img.label}
                        </span>
                      )}
                    </ZoomButton>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* markets: photos left (one tall in focus, the rest 2x2), text right */}
      <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1200px)_minmax(220px,1fr)] lg:items-start">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-[1fr_0.8fr_0.8fr] md:grid-rows-2 md:aspect-[1200/930]">
          <div className="col-span-2 aspect-[1/2] md:col-span-1 md:row-span-2 md:aspect-auto border border-gray-200 rounded-md p-2">
            <ZoomButton src={marketFocus.src} alt={marketFocus.alt} className="h-full overflow-hidden rounded-md">
              <Image
                src={`${base}${marketFocus.src}`}
                fill
                alt={marketFocus.alt}
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 460px"
              />
              <span className="absolute left-2 top-2 rounded-md bg-white/90 px-2 py-1 text-xs md:text-sm">
                {marketFocus.label}
              </span>
            </ZoomButton>
          </div>
          {marketShots.map((img) => (
            <div key={img.src} className="aspect-[3/4] md:aspect-auto border border-gray-200 rounded-md p-2">
              <ZoomButton src={img.src} alt={img.alt} className="h-full overflow-hidden rounded-md">
                <Image
                  src={`${base}${img.src}`}
                  fill
                  alt={img.alt}
                  className={`object-cover ${img.position ?? ""}`}
                  sizes="(max-width: 768px) 50vw, 370px"
                />
                {img.label && (
                  <span className="absolute bottom-2 left-2 rounded-md bg-white/90 px-2 py-1 text-xs md:text-sm">
                    {img.label}
                  </span>
                )}
              </ZoomButton>
            </div>
          ))}
        </div>

        <div>
          <p className="text-2xl font-semibold">markets i&apos;ve vended at</p>
          <p className="text-base mt-2">
            i love meeting people at illustration, art book, anime, and craft
            markets. most of my work is $15 to $30.
          </p>
          <p className="font-semibold mt-6">2026</p>
          <ul className="text-base mt-1">
            <li>renegade craft fair chicago</li>
            <li>renegade craft fair nyc</li>
            <li>nyc mid-autumn festival</li>
            <li>toronto comic arts festival</li>
            <li>jersey art book fair</li>
            <li>newark art book fair</li>
            <li>tiny arts market</li>
          </ul>
          <p className="font-semibold mt-4">prior</p>
          <ul className="text-base mt-1">
            <li>newark zine fest</li>
            <li>SVA print slam</li>
            <li>nyc zine fest</li>
          </ul>
        </div>
      </div>

      {/* workshops */}
      <div className="mt-12">
        <p className="text-3xl font-semibold">workshops</p>
        <p className="text-lg mt-2">
          i run workshops on my own and with caffeine.garden, my art collective.
        </p>
        <div className="grid md:grid-cols-2 gap-8 mt-4">
          <div>
            <div className="border border-gray-200 rounded-md p-2">
              <ZoomButton src="/images/workshops/accordion_zine/cover.png" alt="cut + connected: making your own accordion zine, at jersey art book fair">
                <Image
                  src={`${base}/images/workshops/accordion_zine/cover.png`}
                  width={480}
                  height={270}
                  alt="cut + connected: making your own accordion zine, at jersey art book fair"
                  className="w-full h-auto rounded-md"
                />
              </ZoomButton>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-4">
              {["/images/workshops/accordion_zine/photo2.jpg", "/images/workshops/accordion_zine/photo3.jpg"].map((src) => (
                <div key={src} className="border border-gray-200 rounded-md p-2">
                  <ZoomButton src={src} alt="accordion zines made at the workshop" className="aspect-square">
                    <Image
                      src={`${base}${src}`}
                      fill
                      alt="accordion zines made at the workshop"
                      className="object-cover rounded-md"
                      sizes="(max-width: 768px) 50vw, 25vw"
                    />
                  </ZoomButton>
                </div>
              ))}
            </div>
            <p className="text-xl font-semibold mt-3">cut + connected: accordion zine making</p>
            <p className="text-lg mt-1">
              a hands-on workshop on folding, cutting, and filling your own
              accordion zine, co-hosted with lucy huo at jersey art book fair —
              no experience needed, everyone leaves with a finished zine.
            </p>
          </div>
          <div>
            <div className="border border-gray-200 rounded-md p-2">
              <ZoomButton src="/images/workshops/cyberdeck/cover.png" alt="build your own cyberdeck, presented by aci-d club">
                <Image
                  src={`${base}/images/workshops/cyberdeck/cover.png`}
                  width={480}
                  height={270}
                  alt="build your own cyberdeck, presented by aci-d club"
                  className="w-full h-auto rounded-md"
                />
              </ZoomButton>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-4">
              {["/images/workshops/cyberdeck/photo1.png", "/images/workshops/cyberdeck/recap.png"].map((src) => (
                <div key={src} className="border border-gray-200 rounded-md p-2">
                  <ZoomButton src={src} alt="cyberdeck workshop: circuit prototyping with sensors and screens" className="aspect-square">
                    <Image
                      src={`${base}${src}`}
                      fill
                      alt="cyberdeck workshop: circuit prototyping with sensors and screens"
                      className="object-cover rounded-md"
                      sizes="(max-width: 768px) 50vw, 25vw"
                    />
                  </ZoomButton>
                </div>
              ))}
            </div>
            <p className="text-xl font-semibold mt-3">build your own cyberdeck</p>
            <p className="text-lg mt-1">
              a hardware workshop presented with aci-d club — hardware basics,
              circuit prototyping, sensors and screens, and sourcing materials.
              everyone takes home their first cyberdeck.
            </p>
          </div>
        </div>
      </div>
    </div>
    </ImageLightbox>
  )
}
