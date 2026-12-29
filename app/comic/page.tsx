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

  // Filter for comic works
  const comicPieces = portfolioData.pieces.filter((piece: PortfolioPiece) =>
    piece.title.toLowerCase().includes('comic') ||
    piece.title.toLowerCase().includes('crossed') ||
    piece.title.toLowerCase().includes('featherweight') ||
    piece.id.includes('comic')
  )

  return (
    <div>
      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 max-w-[1400px]">
        {comicPieces.map((piece: PortfolioPiece) => (
          piece.hasDetailPage ? (
            <Link key={piece.id} href={`/piece/${piece.id}`} className="border border-gray-200 rounded-md p-2 relative block w-full hover:border-gray-300 hover:shadow-md transition-all duration-200 hover:-translate-y-1">
              <div className="aspect-square bg-gray-100 rounded-md flex items-center justify-center">
                <div className="relative w-[58%] h-[58%]">
                  <Image
                    src={`${base}${piece.cover}`}
                    fill
                    alt={piece.description}
                    className="object-contain"
                    sizes="(max-width: 768px) 60vw, 30vw"
                  />
                </div>
              </div>
              <div className="mt-2 flex justify-between items-center">
                <div>{piece.title}</div>
                {piece.hasArrow && <ArrowRight size={18} />}
              </div>
            </Link>
          ) : (
            <div
              key={piece.id}
              className="border border-gray-200 rounded-md p-2 relative block w-full cursor-pointer hover:border-gray-300 hover:shadow-md transition-all duration-200 hover:-translate-y-1"
              onClick={() => handlePieceClick(piece)}
            >
              <div className="aspect-square bg-gray-100 rounded-md flex items-center justify-center">
                <div className="relative w-[58%] h-[58%]">
                  <Image
                    src={`${base}${piece.cover}`}
                    fill
                    alt={piece.description}
                    className="object-contain"
                    sizes="(max-width: 768px) 60vw, 30vw"
                  />
                </div>
              </div>
              <div className="mt-2 flex justify-between items-center">
                <div>{piece.title}</div>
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