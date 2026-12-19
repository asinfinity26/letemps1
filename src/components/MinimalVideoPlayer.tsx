/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Play, Volume2, VolumeX, Maximize2, RotateCcw, ExternalLink } from 'lucide-react';

interface MinimalVideoPlayerProps {
  videoId?: string;
  videoUrl?: string;
  title?: string;
  customThumbnail?: string;
  externalUrl?: string;
  className?: string;
  aspectRatio?: string;
  badge?: string;
  onFullscreen?: () => void;
}

export function MinimalVideoPlayer({
  videoId,
  videoUrl,
  title = "Vidéo Le Temps",
  customThumbnail,
  externalUrl,
  className = "",
  aspectRatio = "aspect-[16/9]",
  badge,
  onFullscreen
}: MinimalVideoPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Extract clean YouTube ID from videoId or videoUrl
  const cleanVideoId = React.useMemo(() => {
    if (videoId && videoId.trim()) return videoId.trim();
    if (!videoUrl) return '';
    const match = videoUrl.match(/(?:embed\/|v=|vi\/|youtu\.be\/|\/v\/|^)([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : videoUrl.trim();
  }, [videoId, videoUrl]);

  const hasVideoStream = Boolean(cleanVideoId);

  // Detect touch device on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      setIsTouchDevice(hasTouch);
    }
  }, []);

  // Thumbnail fallback: customThumbnail -> YouTube hqdefault
  const defaultThumbnail = hasVideoStream
    ? `https://img.youtube.com/vi/${cleanVideoId}/hqdefault.jpg`
    : '';
  const thumbnail = customThumbnail || defaultThumbnail;

  // Clean embed URL with minimal chrome
  const embedUrl = hasVideoStream
    ? `https://www.youtube.com/embed/${cleanVideoId}?autoplay=1&mute=${isMuted ? 1 : 0}&controls=1&modestbranding=1&rel=0&showinfo=0&iv_load_policy=3&playsinline=1&enablejsapi=1`
    : '';

  // Desktop hover handler (only when a playable YouTube video exists)
  const handleMouseEnter = () => {
    if (!hasVideoStream) return;
    if (!isTouchDevice) {
      setIsHovered(true);
      setIsPlaying(true);
    }
  };

  const handleMouseLeave = () => {
    if (!hasVideoStream) return;
    if (!isTouchDevice) {
      setIsHovered(false);
      setIsPlaying(false);
    }
  };

  // Click / touch toggle
  const handleClick = () => {
    if (!hasVideoStream) {
      if (onFullscreen) onFullscreen();
      return;
    }
    setIsPlaying(prev => !prev);
  };

  if (!hasVideoStream) {
    const channelHref = externalUrl || 'https://www.youtube.com/@resistemedia';
    return (
      <div
        ref={containerRef}
        onClick={handleClick}
        className={`relative w-full ${aspectRatio} rounded-none sm:rounded-sm overflow-hidden bg-slate-950 shadow-lg border border-black/15 dark:border-white/10 group select-none cursor-pointer transition-all ${className}`}
        aria-label={title}
      >
        <img
          src={thumbnail}
          alt={title}
          className="w-full h-full object-cover object-center bg-slate-950"
          loading="lazy"
        />

        {/* Top badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10 pointer-events-none">
          {badge && (
            <span className="px-2.5 py-1 rounded-none sm:rounded bg-[#277898] text-white text-[10px] font-black uppercase tracking-wider shadow">
              {badge}
            </span>
          )}
          <div className="ml-auto flex items-center gap-1.5 pointer-events-auto">
            {onFullscreen && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onFullscreen();
                }}
                className="px-2.5 py-1 rounded-none sm:rounded bg-black/75 hover:bg-black backdrop-blur-md text-white text-[10px] font-bold flex items-center gap-1 transition shadow cursor-pointer"
                title="Agrandir l’affiche"
              >
                <Maximize2 className="w-3 h-3" />
                <span className="hidden sm:inline">Agrandir</span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom CTA bar */}
        <div className="absolute bottom-0 inset-x-0 p-3 sm:p-4 bg-gradient-to-t from-black/95 via-black/70 to-transparent flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="font-serif text-white text-sm sm:text-base font-bold line-clamp-1">
            {title}
          </p>
          <a
            href={channelHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold uppercase tracking-wider shrink-0 transition-colors self-start sm:self-auto"
          >
            <span>Voir sur YouTube Résiste</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      className={`relative w-full ${aspectRatio} rounded-none sm:rounded-sm overflow-hidden bg-black shadow-lg border border-black/15 dark:border-white/10 group select-none cursor-pointer transition-all ${className}`}
      aria-label={title}
    >
      {isPlaying ? (
        <div className="w-full h-full relative bg-black">
          <iframe
            src={embedUrl}
            title={title}
            className="w-full h-full border-0 pointer-events-auto"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
          
          {/* Subtle overlay controls toolbar on top-right */}
          <div 
            onClick={(e) => e.stopPropagation()} 
            className="absolute top-3 right-3 flex items-center space-x-1.5 z-20 opacity-0 group-hover:opacity-100 transition-opacity bg-black/75 backdrop-blur-md px-2 py-1 rounded-none sm:rounded-full text-white text-[10px]"
          >
            <button
              onClick={() => setIsMuted(prev => !prev)}
              className="p-1 hover:text-red-400 transition cursor-pointer"
              title={isMuted ? "Activer le son" : "Couper le son"}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => {
                if (onFullscreen) {
                  onFullscreen();
                } else if (containerRef.current?.requestFullscreen) {
                  containerRef.current.requestFullscreen();
                }
              }}
              className="p-1 hover:text-red-400 transition cursor-pointer"
              title="Plein écran"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setIsPlaying(false)}
              className="p-1 hover:text-red-400 transition cursor-pointer"
              title="Arrêter la lecture"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full h-full relative">
          {/* High-quality cover thumbnail */}
          <img
            src={thumbnail}
            alt={title}
            className="w-full h-full object-cover transform transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />

          {/* Clean gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30 group-hover:from-black/60 transition-colors" />

          {/* Minimal, elegant Play Button badge */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="relative flex items-center justify-center">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-red-600/90 text-white flex items-center justify-center shadow-2xl backdrop-blur-sm group-hover:bg-red-600 group-hover:scale-110 transition-all duration-300">
                <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-white ml-0.5" />
              </div>
              <div className="absolute -inset-2 rounded-full border border-white/20 scale-90 group-hover:scale-100 group-hover:opacity-100 opacity-0 transition-all duration-300" />
            </div>
          </div>

          {/* Top badges */}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10 pointer-events-none">
            {badge && (
              <span className="px-2.5 py-1 rounded-none sm:rounded bg-red-600 text-white text-[10px] font-black uppercase tracking-wider shadow">
                {badge}
              </span>
            )}
            <div className="ml-auto flex items-center gap-1.5 pointer-events-auto">
              {onFullscreen && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onFullscreen();
                  }}
                  className="px-2 py-1 rounded-none sm:rounded bg-black/75 hover:bg-black backdrop-blur-md text-white text-[10px] font-bold flex items-center gap-1 transition shadow cursor-pointer"
                  title="Plein écran"
                >
                  <Maximize2 className="w-3 h-3" />
                  <span className="hidden sm:inline">Plein écran</span>
                </button>
              )}
              <span className="px-2 py-0.5 rounded-none sm:rounded-full bg-black/60 backdrop-blur-md text-white/90 text-[10px] font-medium hidden sm:inline-flex items-center gap-1">
                {isTouchDevice ? 'Toucher pour lire' : 'Survoler pour lire'}
              </span>
            </div>
          </div>

          {/* Bottom Title bar (minimalist) */}
          {title && (
            <div className="absolute bottom-0 inset-x-0 p-3 sm:p-4 bg-gradient-to-t from-black/90 via-black/50 to-transparent pointer-events-none">
              <p className="font-serif text-white text-sm sm:text-base font-bold line-clamp-1 group-hover:text-cyan-300 transition-colors">
                {title}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
