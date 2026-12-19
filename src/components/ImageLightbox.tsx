/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ImageLightboxProps {
  src: string | null;
  alt: string;
  caption?: string;
  onClose: () => void;
}

export function ImageLightbox({ src, alt, caption, onClose }: ImageLightboxProps) {
  useEffect(() => {
    if (!src) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt || 'Aperçu plein écran'}
      data-testid="image-lightbox"
      className="fixed inset-0 z-[100] bg-black/92 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer l’aperçu plein écran"
        data-testid="lightbox-close-btn"
        className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-sans font-bold uppercase tracking-wider transition-colors backdrop-blur-sm border border-white/20"
      >
        <X className="w-4 h-4" />
        Fermer
      </button>

      <figure
        className="relative max-w-6xl max-h-[90vh] w-full flex flex-col items-center justify-center"
        onClick={e => e.stopPropagation()}
      >
        <img
          src={src}
          alt={alt}
          data-testid="lightbox-image"
          className="max-w-full max-h-[82vh] w-auto h-auto object-contain rounded shadow-2xl bg-black/40"
        />
        {(caption || alt) && (
          <figcaption className="mt-4 max-w-3xl text-center text-xs sm:text-sm font-sans text-white/85 px-4">
            {caption || alt}
          </figcaption>
        )}
      </figure>
    </div>
  );
}
