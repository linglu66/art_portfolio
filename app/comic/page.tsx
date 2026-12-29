"use client"

import Image from "next/image"
import { ArrowRight } from "lucide-react"
import portfolioData from "@/content/portfolio.yaml"
import Link from "next/link"
import ImagePreviewModal from "@/components/image-preview-modal"
import { useState } from "react"

interface PortfolioPiece {
  id: string;
  title: string;
  cover: string;
  /** Square image for the comic page: the cover sitting on a background. */
  card?: string;
  /** Same background with the zine open. Shown on hover. */
  cardOpen?: string;
  tagline?: string;
  zine?: boolean;
  images: string[];
  description: string;
  category: string;
  hasArrow: boolean;
  aspectRatio: string;
  backgroundColor: string;
  hasDetailPage: boolean;
}

const base = '';

export default function ComicPage() {
  const [selectedPiece, setSelectedPiece] = useState<PortfolioPiece | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const handlePieceClick = (piece: PortfolioPiece) => {
    setSelectedPiece(piece)
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setSelectedPiece(null)
  }

  // Mark a piece `zine: true` in content/portfolio.yaml to show it here.
  const zinePieces = portfolioData.pieces.filter((piece: PortfolioPiece) => piece.zine)

  return (
    <div>
      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 max-w-[1400px]">
        {zinePieces.map((piece: PortfolioPiece) => (
          piece.hasDetailPage ? (
            <Link key={piece.id} href={`/piece/${piece.id}`} className="group border border-gray-200 rounded-md p-2 relative block w-full hover:border-gray-300">
              <div className="relative aspect-square bg-gray-100 rounded-md overflow-hidden">
                <Image
                  src={`${base}${piece.card ?? piece.cover}`}
                  fill
                  alt={`${piece.title} cover`}
                  className={piece.card ? "object-cover" : "object-contain p-[20%]"}
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
                {piece.cardOpen && (
                  <Image
                    src={`${base}${piece.cardOpen}`}
                    fill
                    alt=""
                    className="object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                )}
              </div>
              <div className="mt-2 flex justify-between items-center">
                <div>
                  <p>{piece.title}</p>
                  {piece.tagline && <p className="text-sm text-gray-600 mt-1">{piece.tagline}</p>}
                </div>
                {piece.hasArrow && <ArrowRight size={18} />}
              </div>
            </Link>
          ) : (
            <div
              key={piece.id}
              className="group border border-gray-200 rounded-md p-2 relative block w-full cursor-pointer hover:border-gray-300"
              onClick={() => handlePieceClick(piece)}
            >
              <div className="relative aspect-square bg-gray-100 rounded-md overflow-hidden">
                <Image
                  src={`${base}${piece.card ?? piece.cover}`}
                  fill
                  alt={`${piece.title} cover`}
                  className={piece.card ? "object-cover" : "object-contain p-[20%]"}
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
                {piece.cardOpen && (
                  <Image
                    src={`${base}${piece.cardOpen}`}
                    fill
                    alt=""
                    className="object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                )}
              </div>
              <div className="mt-2 flex justify-between items-center">
                <div>
                  <p>{piece.title}</p>
                  {piece.tagline && <p className="text-sm text-gray-600 mt-1">{piece.tagline}</p>}
                </div>
                {piece.hasArrow && <ArrowRight size={18} />}
              </div>
            </div>
          )
        ))}
      </div>

      <ImagePreviewModal
        piece={selectedPiece}
        isOpen={isModalOpen}
        onClose={closeModal}
      />
    </div>
  )
}