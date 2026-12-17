/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BookOpen, UserCheck } from 'lucide-react';
import { useNewsStore } from '../data/store';

interface HeaderProps {
  onNavigate: (route: string) => void;
}

export function Header({ onNavigate }: HeaderProps) {
  const { currentUser, guestAccess } = useNewsStore();

  const formattedToday = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());

  const capitalizedDate =
    formattedToday.charAt(0).toUpperCase() + formattedToday.slice(1);

  return (
    <header className="w-full m-0 p-0 overflow-hidden bg-[#277898] border-b border-[#e3e0d6] dark:border-[#212735]">
      {/* Bannière éditoriale officielle préservée */}
      <div
        onClick={() => onNavigate('home')}
        className="w-full block cursor-pointer select-none m-0 p-0 relative group"
        title="Le Temps — Le Temps 18h"
      >
        <img
          src="/assets/aistudio/eee_ec1e55e0.png"
          alt="Le Temps — Quotidien ivoirien : informer, notre devoir"
          className="w-full h-auto block object-cover object-center m-0 p-0 lg:h-[180px] xl:h-[200px]"
        />
      </div>

      {/* Filet typographique d'édition quotidienne (Manchette presse) */}
      <div className="bg-[#faf9f6] dark:bg-[#0b0e14] border-t border-[#e3e0d6] dark:border-[#212735] transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-8 flex items-center justify-between text-[11px] text-[#575c63] dark:text-slate-400">
          <div className="flex items-center gap-2.5 truncate">
            <span className="font-semibold text-[#111315] dark:text-[#f4f2ed] tracking-wide">
              {capitalizedDate}
            </span>
            <span className="hidden sm:inline text-[#c8c3b8] dark:text-slate-600">•</span>
            <span className="hidden sm:inline uppercase tracking-[0.16em] text-[10px] font-medium">
              Abidjan · Côte d’Ivoire
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {(currentUser || guestAccess) && (
              <button
                type="button"
                onClick={() => onNavigate('mon-compte')}
                className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#277898] dark:text-[#53b4d8] hover:underline cursor-pointer"
              >
                <UserCheck className="w-3 h-3" />
                <span>
                  {currentUser
                    ? currentUser.name
                    : `Accès Invité : ${guestAccess?.pseudo}`}
                </span>
              </button>
            )}
            <span className="hidden md:inline font-serif italic text-xs text-[#277898] dark:text-[#53b4d8]">
              « Informer, notre devoir »
            </span>
            <button
              type="button"
              onClick={() => onNavigate('editions')}
              className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#111315] dark:text-[#f4f2ed] hover:text-[#277898] dark:hover:text-[#53b4d8] transition-colors cursor-pointer"
            >
              <BookOpen className="w-3 h-3 text-[#277898] dark:text-[#53b4d8]" />
              <span>Kiosque PDF</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
