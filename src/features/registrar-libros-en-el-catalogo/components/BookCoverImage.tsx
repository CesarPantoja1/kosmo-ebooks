"use client";

import { useEffect, useState } from "react";

import { DEFAULT_BOOK_COVER } from "@/domain";
import { cn } from "@/lib/utils";

export interface BookCoverImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

export function BookCoverImage({ src, alt, className }: BookCoverImageProps) {
  const resolvedInitial = src && src.trim().length > 0 ? src : DEFAULT_BOOK_COVER;
  const [currentSrc, setCurrentSrc] = useState<string>(resolvedInitial);

  useEffect(() => {
    setCurrentSrc(src && src.trim().length > 0 ? src : DEFAULT_BOOK_COVER);
  }, [src]);

  return (
    <div
      className={cn("position-relative w-100 overflow-hidden", className)}
      style={{
        aspectRatio: "2 / 3",
        backgroundColor: "var(--app-muted-bg)",
      }}
    >
      <img
        src={currentSrc}
        alt={alt}
        className="w-100 h-100 d-block"
        style={{ objectFit: "cover" }}
        onError={() => {
          if (currentSrc !== DEFAULT_BOOK_COVER) {
            setCurrentSrc(DEFAULT_BOOK_COVER);
          }
        }}
      />
    </div>
  );
}
