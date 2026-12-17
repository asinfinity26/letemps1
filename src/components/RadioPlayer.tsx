/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Radio, Play, Pause, X } from 'lucide-react';

interface RadioPlayerProps {
  isPlaying: boolean;
  onToggle: () => void;
  onClose: () => void;
}

export function RadioPlayer({ isPlaying, onToggle, onClose }: RadioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(() => {});
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying]);

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 max-w-sm w-full bg-[#111620] text-white p-4 rounded-sm shadow-2xl border border-[#277898]/50 flex items-center justify-between gap-3">
      <audio
        ref={audioRef}
        src="https://stream.zeno.fm/f3wvbbqmdg8uv"
        preload="none"
      />

      <div className="flex items-center space-x-3 min-w-0">
        <div className="w-10 h-10 rounded-sm bg-[#277898] flex items-center justify-center flex-shrink-0">
          <Radio className="w-5 h-5 text-white" />
        </div>

        <div className="min-w-0">
          <div className="flex items-center space-x-1.5">
            <span className="text-[10px] font-bold uppercase text-[#53b4d8] tracking-[0.16em]">
              Direct Radio
            </span>
            <span className="text-[10px] text-white/50">• 98.4 FM</span>
          </div>
          <div className="font-serif text-sm font-bold truncate text-white">
            Le Temps : Journal Parlé & Débat
          </div>
          <div className="text-[10px] text-slate-400 truncate">
            En direct du studio Le Plateau, Abidjan
          </div>
        </div>
      </div>

      <div className="flex items-center space-x-2 flex-shrink-0">
        <button
          onClick={onToggle}
          className="w-10 h-10 rounded-full bg-[#277898] hover:bg-[#358cae] text-white flex items-center justify-center transition-colors cursor-pointer"
          title={isPlaying ? 'Pause' : 'Écouter en direct'}
        >
          {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white ml-0.5" />}
        </button>

        <button
          onClick={onClose}
          className="p-1.5 text-white/50 hover:text-white transition-colors cursor-pointer"
          title="Fermer le lecteur"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
