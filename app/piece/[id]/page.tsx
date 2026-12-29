// Detail page for a portfolio piece: title and description on top, images in a
// two column grid underneath.
import Image from "next/image";
import Link from "next/link";
import portfolioData from "@/content/portfolio.yaml";
import { notFound } from "next/navigation";
import AutoImage from "@/components/auto-image";
import LoopClip from "@/components/loop-clip";

interface PieceSection {
  title?: string;
  text?: string;
  /** Full paths, with the file extension. An .mp4 plays as a silent loop. */
  images: string[];
}

interface PortfolioPiece {
  id: string;
  title: string;
  images: string[];
  description: string;
  category: string;
  hasArrow: boolean;
  aspectRatio: string;
  backgroundColor: string;
  useFrameAnimation?: boolean;
  hasDetailPage: boolean;
  tagline?: string;
  sections?: PieceSection[];
  zine?: boolean;
  /** First image is portrait next to landscape ones, so let it span two rows. */
  tallFirst?: boolean;
}

export function generateStaticParams() {
  return portfolioData.pieces.map((piece: PortfolioPiece) => ({ id: piece.id }));
}

export default async function PieceDetail({ params }: { params: { id: string } }) {
  const { id } = await params;
  const piece = portfolioData.pieces.find((p: PortfolioPiece) => p.id === id);
  if (!piece) return notFound();

  return (
    <div className="p-6 md:p-10 max-w-[1300px]">
      <div className="mb-10 max-w-[640px] text-base">
        <h1 className="text-2xl font-semibold">{piece.title}</h1>
        {piece.tagline && <p className="mt-2">{piece.tagline}</p>}
        <p className="mt-2 whitespace-pre-line">{piece.description}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 md:gap-10 items-start">
        {piece.images.map((img: string, idx: number) => (
          <div key={img} className={piece.tallFirst && idx === 0 ? "md:row-span-2" : undefined}>
            <AutoImage
              baseSrc={img}
              width={600}
              height={400}
              alt={`${piece.title} image ${idx + 1}`}
              className="w-full h-auto"
            />
          </div>
        ))}
      </div>

      {piece.sections?.map((section, i) => (
        <section
          key={section.title ?? i}
          className={section.title ? "mt-16" : "mt-6 md:mt-10"}
        >
          {section.title && (
            <div className="max-w-[640px] text-base">
              <h2 className="text-xl font-semibold">{section.title}</h2>
              {section.text && <p className="mt-2">{section.text}</p>}
            </div>
          )}
          <div
            className={
              section.images.length > 1
                ? `mt-6 grid gap-6 items-start ${section.images.length % 3 === 0 ? "md:grid-cols-3" : "md:grid-cols-2 md:gap-10"}`
                : undefined
            }
          >
            {section.images.map((src) =>
              src.endsWith(".mp4") ? (
                <LoopClip key={src} src={src} label={`${piece.title}, flip through`} />
              ) : (
                <Image
                  key={src}
                  src={src}
                  width={1200}
                  height={800}
                  alt={[piece.title, section.title].filter(Boolean).join(", ")}
                  sizes={section.images.length > 1 ? "(max-width: 768px) 100vw, 600px" : "(max-width: 768px) 100vw, 1300px"}
                  className="w-full h-auto"
                />
              )
            )}
          </div>
        </section>
      ))}

      {piece.zine && (
        <Link href="/comic" className="inline-block mt-12 text-base underline">
          ← back to zines
        </Link>
      )}
    </div>
  );
}
