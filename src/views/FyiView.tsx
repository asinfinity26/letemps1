/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Heart, 
  Share2, 
  Volume2, 
  VolumeX, 
  Maximize2, 
  Minimize2, 
  Check, 
  Play, 
  Pause,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import { FYI_STORIES } from '../data/mockData';

export function FyiView() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [likes, setLikes] = useState<{ [key: string]: number }>(() => {
    const initial: { [key: string]: number } = {};
    FYI_STORIES.forEach(s => {
      initial[s.id] = s.likes;
    });
    return initial;
  });
  const [isLiked, setIsLiked] = useState<{ [key: string]: boolean }>({});
  const [isMuted, setIsMuted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [showTapFeedback, setShowTapFeedback] = useState<'play' | 'pause' | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ y: number; x: number; time: number } | null>(null);
  const pointerStartRef = useRef<{ y: number; x: number; time: number } | null>(null);
  const wheelCooldown = useRef(false);

  const total = FYI_STORIES.length;

  const handleNext = useCallback(() => {
    setCurrentIndex(prev => (prev < total - 1 ? prev + 1 : prev));
    setIsPlaying(true);
    setDragY(0);
    setIsDragging(false);
  }, [total]);

  const handlePrev = useCallback(() => {
    setCurrentIndex(prev => (prev > 0 ? prev - 1 : prev));
    setIsPlaying(true);
    setDragY(0);
    setIsDragging(false);
  }, []);

  // Keyboard navigation (ArrowUp, ArrowDown)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === ' ' || e.key === 'k') {
        e.preventDefault();
        setIsPlaying(p => !p);
      } else if (e.key === 'm') {
        e.preventDefault();
        setIsMuted(m => !m);
      } else if (e.key === 'f') {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrev]);

  // Touch Handling for exact TikTok-style continuous vertical drag
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    touchStartRef.current = {
      y: touch.clientY,
      x: touch.clientX,
      time: Date.now()
    };
    setIsDragging(true);
    setDragY(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dy = touch.clientY - touchStartRef.current.y;

    // Boundary elastic resistance at the top and bottom of the reel
    if ((currentIndex === 0 && dy > 0) || (currentIndex === total - 1 && dy < 0)) {
      setDragY(dy * 0.22);
    } else {
      setDragY(dy);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) {
      setIsDragging(false);
      setDragY(0);
      return;
    }

    const touch = e.changedTouches[0];
    const dy = touch.clientY - touchStartRef.current.y;
    const dx = touch.clientX - touchStartRef.current.x;
    const dt = Math.max(Date.now() - touchStartRef.current.time, 1);
    const absY = Math.abs(dy);
    const absX = Math.abs(dx);
    const velocityY = absY / dt;

    touchStartRef.current = null;
    setIsDragging(false);
    setDragY(0);

    // Tap detection: short click (< 12px, < 250ms) toggles play/pause
    if (absY < 12 && absX < 12 && dt < 250) {
      setIsPlaying(prev => {
        const next = !prev;
        setShowTapFeedback(next ? 'play' : 'pause');
        setTimeout(() => setShowTapFeedback(null), 550);
        return next;
      });
      return;
    }

    // Scroll snap calculation (TikTok physics)
    const containerHeight = containerRef.current?.clientHeight || 650;
    const threshold = Math.min(containerHeight * 0.14, 75);
    const isQuickFlick = velocityY > 0.32 && absY > 25;

    if (dy < -threshold || (dy < -25 && isQuickFlick)) {
      // Swiped UP (gesture from bottom towards top) -> Next video
      if (currentIndex < total - 1) {
        setCurrentIndex(prev => prev + 1);
        setIsPlaying(true);
      }
    } else if (dy > threshold || (dy > 25 && isQuickFlick)) {
      // Swiped DOWN (gesture from top towards bottom) -> Previous video
      if (currentIndex > 0) {
        setCurrentIndex(prev => prev - 1);
        setIsPlaying(true);
      }
    }
  };

  // Pointer drag handling for desktop/stylus testing
  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    pointerStartRef.current = {
      y: e.clientY,
      x: e.clientX,
      time: Date.now()
    };
    setIsDragging(true);
    setDragY(0);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!pointerStartRef.current) return;
    const dy = e.clientY - pointerStartRef.current.y;
    if ((currentIndex === 0 && dy > 0) || (currentIndex === total - 1 && dy < 0)) {
      setDragY(dy * 0.22);
    } else {
      setDragY(dy);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!pointerStartRef.current) return;
    const dy = e.clientY - pointerStartRef.current.y;
    const dx = e.clientX - pointerStartRef.current.x;
    const dt = Math.max(Date.now() - pointerStartRef.current.time, 1);
    const absY = Math.abs(dy);
    const absX = Math.abs(dx);
    const velocityY = absY / dt;

    pointerStartRef.current = null;
    setIsDragging(false);
    setDragY(0);

    if (absY < 12 && absX < 12 && dt < 250) {
      setIsPlaying(prev => {
        const next = !prev;
        setShowTapFeedback(next ? 'play' : 'pause');
        setTimeout(() => setShowTapFeedback(null), 550);
        return next;
      });
      return;
    }

    const containerHeight = containerRef.current?.clientHeight || 650;
    const threshold = Math.min(containerHeight * 0.14, 75);
    const isQuickFlick = velocityY > 0.32 && absY > 25;

    if (dy < -threshold || (dy < -25 && isQuickFlick)) {
      if (currentIndex < total - 1) {
        setCurrentIndex(prev => prev + 1);
        setIsPlaying(true);
      }
    } else if (dy > threshold || (dy > 25 && isQuickFlick)) {
      if (currentIndex > 0) {
        setCurrentIndex(prev => prev - 1);
        setIsPlaying(true);
      }
    }
  };

  // Wheel handling with smooth debounce
  const handleWheel = (e: React.WheelEvent) => {
    if (wheelCooldown.current) return;
    if (Math.abs(e.deltaY) > 25) {
      wheelCooldown.current = true;
      if (e.deltaY > 0) {
        if (currentIndex < total - 1) {
          setCurrentIndex(prev => prev + 1);
          setIsPlaying(true);
        }
      } else {
        if (currentIndex > 0) {
          setCurrentIndex(prev => prev - 1);
          setIsPlaying(true);
        }
      }
      setTimeout(() => {
        wheelCooldown.current = false;
      }, 420);
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().then(() => {
        setIsFullscreen(true);
      }).catch(() => {
        setIsFullscreen(prev => !prev);
      });
    } else {
      document.exitFullscreen?.().then(() => {
        setIsFullscreen(false);
      }).catch(() => {
        setIsFullscreen(false);
      });
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleToggleLike = (id: string, e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    if (isLiked[id]) {
      setLikes(prev => ({ ...prev, [id]: (prev[id] || 1) - 1 }));
      setIsLiked(prev => ({ ...prev, [id]: false }));
    } else {
      setLikes(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
      setIsLiked(prev => ({ ...prev, [id]: true }));
    }
  };

  const handleShare = (youtubeId: string, e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    const shareUrl = `https://www.youtube.com/watch?v=${youtubeId}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div 
      className={`w-full flex items-center justify-center select-none ${
        isFullscreen ? 'fixed inset-0 z-50 bg-black p-0 m-0' : 'min-h-[82vh] py-0 sm:py-4'
      }`}
    >
      <div className="relative flex items-center justify-center w-full sm:max-w-[480px]">
        {/* Desktop Quick Nav Floaters (discreet, hidden on mobile) */}
        {!isFullscreen && (
          <div className="hidden md:flex flex-col gap-3 absolute -right-16 top-1/2 -translate-y-1/2 z-20">
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className={`w-10 h-10 rounded-full bg-[#111620]/85 border border-white/15 text-white flex items-center justify-center shadow-lg transition active:scale-90 ${
                currentIndex === 0 ? 'opacity-30 cursor-not-allowed' : 'hover:bg-[#277898] cursor-pointer'
              }`}
              title="Vidéo précédente (Flèche Haut)"
              aria-label="Vidéo précédente"
            >
              <ChevronUp className="w-5 h-5" />
            </button>
            <button
              onClick={handleNext}
              disabled={currentIndex === total - 1}
              className={`w-10 h-10 rounded-full bg-[#111620]/85 border border-white/15 text-white flex items-center justify-center shadow-lg transition active:scale-90 ${
                currentIndex === total - 1 ? 'opacity-30 cursor-not-allowed' : 'hover:bg-[#277898] cursor-pointer'
              }`}
              title="Vidéo suivante (Flèche Bas)"
              aria-label="Vidéo suivante"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Vertical Short Container (TikTok Style 9:16) */}
        <div 
          ref={containerRef}
          onWheel={handleWheel}
          className={`relative overflow-hidden bg-black flex items-center justify-center shadow-none sm:shadow-2xl transition-all ${
            isFullscreen 
              ? 'w-full h-full max-w-none rounded-none' 
              : 'w-full sm:max-w-[420px] aspect-[9/16] max-h-[86vh] rounded-none sm:rounded-sm border-y sm:border border-black/20 dark:border-white/15'
          }`}
        >
          {/* Top Segmented Story Indicators (10 segments) */}
          <div className="absolute top-2.5 left-3 right-3 z-30 flex items-center gap-1 pointer-events-none">
            {FYI_STORIES.map((_, idx) => (
              <div 
                key={idx} 
                className="h-1 flex-1 rounded-full overflow-hidden bg-white/30 backdrop-blur-sm"
              >
                <div 
                  className={`h-full transition-all duration-300 ${
                    idx === currentIndex 
                      ? 'bg-[#277898]' 
                      : idx < currentIndex 
                        ? 'bg-white/80' 
                        : 'bg-transparent'
                  }`}
                />
              </div>
            ))}
          </div>

          {/* 
            CONTINUOUS VERTICAL REEL TRACK (Exact TikTok Scroll Architecture):
            The track holds all shorts vertically. As the user drags upward from the bottom,
            the current short moves up and the next short simultaneously enters smoothly from below.
          */}
          <div
            className="w-full h-full flex flex-col will-change-transform"
            style={{
              transform: `translate3d(0, calc(-${currentIndex * 100}% + ${dragY}px), 0)`,
              transition: isDragging ? 'none' : 'transform 0.38s cubic-bezier(0.22, 1, 0.36, 1)'
            }}
          >
            {FYI_STORIES.map((short, idx) => {
              const isActive = idx === currentIndex;
              return (
                <div
                  key={short.id}
                  className="w-full h-full flex-shrink-0 relative overflow-hidden bg-black flex items-center justify-center"
                >
                  {/* Video Presentation */}
                  {isActive ? (
                    isPlaying ? (
                      <iframe
                        key={`${short.id}-${isMuted}`}
                        src={`https://www.youtube-nocookie.com/embed/${short.youtube_id}?autoplay=1&mute=${isMuted ? 1 : 0}&loop=1&playlist=${short.youtube_id}&controls=0&modestbranding=1&rel=0&playsinline=1&enablejsapi=1`}
                        title={short.title}
                        className="w-full h-full object-cover pointer-events-none border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    ) : (
                      <div 
                        className="w-full h-full bg-slate-950 flex flex-col items-center justify-center text-white"
                      >
                        <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
                          <Play className="w-8 h-8 fill-white ml-1" />
                        </div>
                        <span className="text-xs text-white/70 mt-3 font-bold">Vidéo en pause • Touchez pour reprendre</span>
                      </div>
                    )
                  ) : (
                    /* High-fidelity Thumbnail for adjacent videos while scrolling */
                    <div className="w-full h-full relative bg-black flex items-center justify-center overflow-hidden">
                      <img
                        src={`https://img.youtube.com/vi/${short.youtube_id}/hqdefault.jpg`}
                        alt={short.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                        <div className="w-14 h-14 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white/80">
                          <Play className="w-7 h-7 fill-white/80 ml-0.5" />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Right Action Icons Column (TikTok Style) - Attached to each card as in the reference video */}
                  <div 
                    className="absolute right-3 bottom-20 z-30 flex flex-col items-center space-y-4 pointer-events-auto"
                    onTouchStart={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    {/* Like Button */}
                    <button 
                      onClick={(e) => handleToggleLike(short.id, e)}
                      className="flex flex-col items-center group cursor-pointer focus:outline-none"
                      aria-label="J'aime"
                    >
                      <div className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md transition-transform group-hover:scale-110 active:scale-90 ${
                        isLiked[short.id] ? 'bg-red-600 text-white shadow-lg shadow-red-600/40' : 'bg-black/60 text-white hover:bg-black/80'
                      }`}>
                        <Heart className={`w-5 h-5 ${isLiked[short.id] ? 'fill-white' : ''}`} />
                      </div>
                      <span className="text-[11px] font-bold mt-1 text-white drop-shadow-md">
                        {likes[short.id] || 0}
                      </span>
                    </button>

                    {/* Share Button */}
                    <button 
                      onClick={(e) => handleShare(short.youtube_id, e)}
                      className="flex flex-col items-center group cursor-pointer focus:outline-none"
                      aria-label="Partager"
                    >
                      <div className="w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-md transition-transform group-hover:scale-110 active:scale-90">
                        {copied ? <Check className="w-5 h-5 text-emerald-400" /> : <Share2 className="w-5 h-5" />}
                      </div>
                      <span className="text-[10px] font-bold mt-1 text-white drop-shadow-md">
                        {copied ? 'Copié' : 'Partager'}
                      </span>
                    </button>

                    {/* Mute/Sound Toggle */}
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsMuted(!isMuted);
                      }}
                      className="w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-md transition-transform hover:scale-110 active:scale-90 cursor-pointer focus:outline-none"
                      title={isMuted ? "Activer le son" : "Couper le son"}
                      aria-label={isMuted ? "Activer le son" : "Couper le son"}
                    >
                      {isMuted ? <VolumeX className="w-5 h-5 text-amber-400" /> : <Volume2 className="w-5 h-5" />}
                    </button>

                    {/* Play / Pause Toggle */}
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsPlaying(!isPlaying);
                      }}
                      className="w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-md transition-transform hover:scale-110 active:scale-90 cursor-pointer focus:outline-none"
                      title={isPlaying ? "Mettre en pause" : "Lire"}
                      aria-label={isPlaying ? "Mettre en pause" : "Lire"}
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white ml-0.5" />}
                    </button>

                    {/* Fullscreen Toggle */}
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFullscreen();
                      }}
                      className="w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-md transition-transform hover:scale-110 active:scale-90 cursor-pointer focus:outline-none"
                      title={isFullscreen ? "Quitter le plein écran" : "Mode plein écran"}
                      aria-label={isFullscreen ? "Quitter le plein écran" : "Mode plein écran"}
                    >
                      {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Bottom Overlay Info - Attached to each card as in the reference video */}
                  <div className="absolute left-0 right-16 bottom-0 z-20 p-4 bg-gradient-to-t from-black via-black/75 to-transparent space-y-1.5 pointer-events-none">
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 rounded-sm bg-[#277898] text-white text-[10px] font-black uppercase tracking-wider">
                        {short.tag}
                      </span>
                      <span className="text-[11px] text-white/90 font-bold drop-shadow">
                        {short.author}
                      </span>
                    </div>

                    <h3 className="font-serif text-white font-bold text-base sm:text-lg leading-snug drop-shadow-lg line-clamp-2">
                      {short.title}
                    </h3>

                    <div className="text-[10px] text-white/75 font-mono flex items-center gap-1.5 tabular-nums">
                      <span>{idx + 1} / {total}</span>
                      <span>·</span>
                      <span className="font-sans">Faites glisser vers le haut</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tap Feedback Animation Overlay */}
          {showTapFeedback && (
            <div className="absolute inset-0 z-25 pointer-events-none flex items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-black/70 border border-white/25 backdrop-blur-md text-white flex items-center justify-center transition-transform duration-300 scale-105">
                {showTapFeedback === 'play' ? (
                  <Play className="w-8 h-8 fill-white ml-1" />
                ) : (
                  <Pause className="w-8 h-8" />
                )}
              </div>
            </div>
          )}

          {/* 
            TRANSPARENT GESTURE CAPTURE OVERLAY:
            Catches single-finger touch moves and pointer events across the player viewport.
            Transfers smooth continuous drag coordinates to the vertical track.
          */}
          <div
            className="absolute inset-0 z-20 cursor-grab active:cursor-grabbing touch-none select-none"
            style={{ touchAction: 'none' }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={() => {
              touchStartRef.current = null;
              setIsDragging(false);
              setDragY(0);
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
              pointerStartRef.current = null;
              setIsDragging(false);
              setDragY(0);
            }}
          />
        </div>
      </div>
    </div>
  );
}
