/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Menu,
  X,
  ArrowUpRight,
  Search,
  Sun,
  Moon,
  LayoutDashboard
} from 'lucide-react';
import { RUBRICS } from '../data/mockData';
import { useNewsStore } from '../data/store';

interface NavigationProps {
  currentRoute: string;
  onNavigate: (route: string) => void;
  onOpenSearch: () => void;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
}

export function Navigation({
  currentRoute,
  onNavigate,
  onOpenSearch,
  theme = 'light',
  onToggleTheme
}: NavigationProps) {
  const { categories, currentRole } = useNewsStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const accueilRubrics = categories;
  const emissionRubrics = RUBRICS.filter(r => r.section === 'Émission');
  const weekendRubrics = RUBRICS.filter(r => r.section === 'Week-end');

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNavClick = (route: string) => {
    onNavigate(route);
    setOpenDropdown(null);
    setMobileMenuOpen(false);
  };

  const getRubricRoute = (slug: string, section: string) => {
    if (section === 'Émission') {
      if (slug === 'le-grand-format') return 'emission:grand-format';
      if (slug === 'cmon-crush') return 'emission:cmon-crush';
      if (slug === 'tranche-de-vie') return 'emission:tranche-de-vie';
      if (slug === 'le-temps-de-lemploi') return 'emission:temps-emploi';
      return 'emission';
    }
    if (section === 'Week-end') {
      if (slug === 'le-temps-weekend') return 'weekend:le-temps-weekend';
      if (slug === 'enquetes-de-la-semaine') return 'weekend:enquetes-de-la-semaine';
      if (slug === 'le-temps-des-archives') return 'weekend:le-temps-des-archives';
      return 'weekend';
    }
    return `rubrique:${slug}`;
  };

  const isEditorialStaff = currentRole === 'administrateur' || currentRole === 'redacteur';

  const isAccueilActive =
    currentRoute === 'home' ||
    (currentRoute.startsWith('rubrique:') &&
      accueilRubrics.some(r => `rubrique:${r.slug}` === currentRoute));
  const isEmissionActive =
    currentRoute === 'emission' || currentRoute.startsWith('emission:');
  const isWeekendActive =
    currentRoute === 'weekend' || currentRoute.startsWith('weekend:');

  return (
    <nav
      className="sticky top-0 z-40 bg-[#faf9f6]/95 dark:bg-[#0b0e14]/95 backdrop-blur-md border-b border-[#111315]/15 dark:border-[#232a38] transition-colors duration-200"
      ref={dropdownRef}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-13">
          {/* ZONE 1 : Bouton « Abonnement » */}
          <div className="hidden lg:flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => handleNavClick('abonnement')}
              className="bg-[#277898] hover:bg-[#111315] dark:hover:bg-[#358cae] text-white px-4 py-1.5 rounded-sm text-[11px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer whitespace-nowrap active:scale-98"
            >
              Abonnement
            </button>
          </div>

          {/* ZONE 2 : Navigation éditoriale centrale */}
          <div className="hidden lg:flex items-center space-x-2 justify-center flex-1 mx-4">
            {/* 1. Le Temps 18h Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('accueil')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                onClick={() => handleNavClick('home')}
                className={`flex items-center space-x-1.5 px-3 py-3.5 text-[11px] font-bold uppercase tracking-[0.15em] transition-colors cursor-pointer border-b-2 ${
                  isAccueilActive
                    ? 'text-[#277898] dark:text-[#53b4d8] border-[#277898] dark:border-[#53b4d8]'
                    : 'border-transparent text-[#111315]/80 dark:text-slate-200 hover:text-[#277898] dark:hover:text-[#53b4d8]'
                }`}
              >
                <span>Le Temps 18h</span>
                <ChevronDown
                  className={`w-3 h-3 transition-transform duration-200 ${
                    openDropdown === 'accueil' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openDropdown === 'accueil' && (
                <div className="absolute top-full left-0 w-68 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-2 border-t-[#277898] shadow-xl py-2 z-50">
                  <div className="px-4 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#6e747c] dark:text-slate-400 border-b border-[#e3e0d6]/70 dark:border-[#232a38]">
                    Rubriques d'information
                  </div>
                  <div className="divide-y divide-[#e3e0d6]/50 dark:divide-[#232a38]/70">
                    {accueilRubrics.map(rubric => (
                      <button
                        key={rubric.slug}
                        onClick={() => handleNavClick(`rubrique:${rubric.slug}`)}
                        className="w-full flex items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-[#111315] dark:text-slate-200 hover:bg-[#f3f1ec] dark:hover:bg-[#1a2130] hover:text-[#277898] dark:hover:text-[#53b4d8] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center space-x-2.5">
                          <span
                            className="w-1.5 h-1.5 rounded-xs"
                            style={{ backgroundColor: rubric.color }}
                          />
                          <span>{rubric.name}</span>
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 2. Émission Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('emission')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                onClick={() => handleNavClick('emission')}
                className={`flex items-center space-x-1.5 px-3 py-3.5 text-[11px] font-bold uppercase tracking-[0.15em] transition-colors cursor-pointer border-b-2 ${
                  isEmissionActive
                    ? 'text-[#277898] dark:text-[#53b4d8] border-[#277898] dark:border-[#53b4d8]'
                    : 'border-transparent text-[#111315]/80 dark:text-slate-200 hover:text-[#277898] dark:hover:text-[#53b4d8]'
                }`}
              >
                <span>Émission</span>
                <ChevronDown
                  className={`w-3 h-3 transition-transform duration-200 ${
                    openDropdown === 'emission' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openDropdown === 'emission' && (
                <div className="absolute top-full left-0 w-68 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-2 border-t-[#277898] shadow-xl py-2 z-50">
                  <div className="px-4 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#6e747c] dark:text-slate-400 border-b border-[#e3e0d6]/70 dark:border-[#232a38]">
                    Formats Vidéo & Talk
                  </div>
                  <div className="divide-y divide-[#e3e0d6]/50 dark:divide-[#232a38]/70">
                    {emissionRubrics.map(rubric => (
                      <button
                        key={rubric.slug}
                        onClick={() => handleNavClick(getRubricRoute(rubric.slug, rubric.section))}
                        className="w-full flex items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-[#111315] dark:text-slate-200 hover:bg-[#f3f1ec] dark:hover:bg-[#1a2130] hover:text-[#277898] dark:hover:text-[#53b4d8] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center space-x-2.5">
                          <span
                            className="w-1.5 h-1.5 rounded-xs"
                            style={{ backgroundColor: rubric.color }}
                          />
                          <span>{rubric.name}</span>
                        </div>
                        <span className="text-[9px] uppercase tracking-[0.14em] text-[#6e747c] dark:text-slate-400 font-semibold">
                          Vidéo
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 3. Week-end Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('weekend')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                onClick={() => handleNavClick('weekend')}
                className={`flex items-center space-x-1.5 px-3 py-3.5 text-[11px] font-bold uppercase tracking-[0.15em] transition-colors cursor-pointer border-b-2 ${
                  isWeekendActive
                    ? 'text-[#277898] dark:text-[#53b4d8] border-[#277898] dark:border-[#53b4d8]'
                    : 'border-transparent text-[#111315]/80 dark:text-slate-200 hover:text-[#277898] dark:hover:text-[#53b4d8]'
                }`}
              >
                <span>Week-end</span>
                <ChevronDown
                  className={`w-3 h-3 transition-transform duration-200 ${
                    openDropdown === 'weekend' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openDropdown === 'weekend' && (
                <div className="absolute top-full left-0 w-68 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-2 border-t-[#277898] shadow-xl py-2 z-50">
                  <div className="px-4 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#6e747c] dark:text-slate-400 border-b border-[#e3e0d6]/70 dark:border-[#232a38]">
                    Magazines & Enquêtes
                  </div>
                  <div className="divide-y divide-[#e3e0d6]/50 dark:divide-[#232a38]/70">
                    {weekendRubrics.map(rubric => (
                      <button
                        key={rubric.slug}
                        onClick={() => handleNavClick(getRubricRoute(rubric.slug, rubric.section))}
                        className="w-full flex items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-[#111315] dark:text-slate-200 hover:bg-[#f3f1ec] dark:hover:bg-[#1a2130] hover:text-[#277898] dark:hover:text-[#53b4d8] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center space-x-2.5">
                          <span
                            className="w-1.5 h-1.5 rounded-xs"
                            style={{ backgroundColor: rubric.color }}
                          />
                          <span>{rubric.name}</span>
                        </div>
                        <span className="text-[9px] uppercase tracking-[0.14em] text-[#6e747c] dark:text-slate-400 font-semibold">
                          Vidéo
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 4. FYI */}
            <button
              onClick={() => handleNavClick('fyi')}
              className={`flex items-center px-3 py-3.5 text-[11px] font-bold uppercase tracking-[0.15em] transition-colors cursor-pointer border-b-2 ${
                currentRoute === 'fyi'
                  ? 'text-[#277898] dark:text-[#53b4d8] border-[#277898] dark:border-[#53b4d8]'
                  : 'border-transparent text-[#111315]/80 dark:text-slate-200 hover:text-[#277898] dark:hover:text-[#53b4d8]'
              }`}
            >
              <span>FYI</span>
            </button>

            {/* 5. Mon espace */}
            <button
              onClick={() => handleNavClick('mon-compte')}
              className={`flex items-center px-3 py-3.5 text-[11px] font-bold uppercase tracking-[0.15em] transition-colors cursor-pointer border-b-2 ${
                currentRoute === 'mon-compte'
                  ? 'text-[#277898] dark:text-[#53b4d8] border-[#277898] dark:border-[#53b4d8]'
                  : 'border-transparent text-[#111315]/80 dark:text-slate-200 hover:text-[#277898] dark:hover:text-[#53b4d8]'
              }`}
            >
              <span>Mon espace</span>
            </button>

            {/* 6. Back-Office (Admin & Rédacteur) */}
            {isEditorialStaff && (
              <button
                onClick={() => handleNavClick('redaction')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-sm text-[11px] font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                  currentRoute === 'redaction' || currentRoute === 'admin'
                    ? 'bg-[#111315] dark:bg-[#277898] text-white'
                    : 'bg-transparent text-[#111315] dark:text-[#53b4d8] border border-[#111315]/25 dark:border-[#3d9ec2]/40 hover:bg-[#111315] hover:text-white dark:hover:bg-[#277898] dark:hover:text-white'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>{currentRole === 'redacteur' ? 'Rédaction' : 'Back-Office'}</span>
              </button>
            )}
          </div>

          {/* ZONE 3 : Contrôles à droite (Desktop) */}
          <div className="hidden lg:flex items-center space-x-2 flex-shrink-0">
            {onToggleTheme && (
              <button
                onClick={onToggleTheme}
                className="p-2 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] bg-white dark:bg-[#121722] hover:border-[#277898] dark:hover:border-[#53b4d8] text-[#111315] dark:text-amber-300 transition-colors cursor-pointer"
                title={theme === 'dark' ? 'Passer en mode clair (Light)' : 'Passer en mode sombre (Dark)'}
                aria-label="Changer de thème"
              >
                {theme === 'dark' ? (
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-[#111315]" />
                )}
              </button>
            )}

            <button
              onClick={() => handleNavClick('register')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-[11px] font-bold uppercase tracking-[0.08em] border border-[#277898]/35 text-[#277898] dark:text-[#53b4d8] dark:border-[#3d9ec2]/40 hover:bg-[#277898] hover:text-white dark:hover:bg-[#277898] dark:hover:text-white transition-colors cursor-pointer"
              title="Créer mon compte lecteur"
              aria-label="Créer mon compte"
            >
              <svg
                className="w-3.5 h-3.5 shrink-0 fill-none stroke-current stroke-2"
                viewBox="0 0 24 24"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <line x1="19" y1="8" x2="19" y2="14" />
                <line x1="22" y1="11" x2="16" y2="11" />
              </svg>
              <span className="hidden xl:inline">Créer mon compte</span>
            </button>

            <button
              onClick={onOpenSearch}
              className="flex items-center space-x-2 bg-white dark:bg-[#121722] hover:border-[#277898] dark:hover:border-[#53b4d8] text-[#111315] dark:text-slate-200 px-3.5 py-1.5 rounded-sm text-[11px] font-semibold tracking-wide transition-colors border border-[#e3e0d6] dark:border-[#232a38] cursor-pointer"
              aria-label="Rechercher sur le site"
            >
              <Search className="w-3.5 h-3.5 text-[#575c63] dark:text-slate-400" />
              <span>Rechercher</span>
            </button>
          </div>

          {/* Mobile Navigation Header */}
          <div className="flex lg:hidden items-center justify-between w-full">
            <button
              onClick={() => handleNavClick('abonnement')}
              className="bg-[#277898] text-white px-3.5 py-1.5 rounded-sm text-[11px] font-bold uppercase tracking-[0.12em] cursor-pointer active:scale-98 whitespace-nowrap"
            >
              Abonnement
            </button>

            <div className="flex items-center space-x-1">
              {onToggleTheme && (
                <button
                  onClick={onToggleTheme}
                  className="p-2 text-[#111315] dark:text-amber-300 hover:text-[#277898] rounded-sm cursor-pointer"
                  title="Changer de thème"
                  aria-label="Changer de thème"
                >
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-amber-300" />
                  ) : (
                    <Moon className="w-4 h-4 text-[#111315]" />
                  )}
                </button>
              )}

              <button
                onClick={() => handleNavClick('register')}
                className="p-2 text-[#277898] dark:text-[#53b4d8] rounded-sm cursor-pointer"
                title="Créer mon compte"
                aria-label="Créer mon compte"
              >
                <svg
                  className="w-4 h-4 shrink-0 fill-none stroke-current stroke-2"
                  viewBox="0 0 24 24"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <line x1="19" y1="8" x2="19" y2="14" />
                  <line x1="22" y1="11" x2="16" y2="11" />
                </svg>
              </button>

              <button
                onClick={onOpenSearch}
                className="p-2 text-[#111315] dark:text-slate-300 hover:text-[#277898] rounded-sm cursor-pointer"
                aria-label="Rechercher"
              >
                <Search className="w-4 h-4" />
              </button>

              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 text-[#111315] dark:text-slate-300 hover:text-[#277898] rounded-sm cursor-pointer"
                aria-label="Menu de navigation"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#faf9f6] dark:bg-[#0b0e14] border-b border-[#e3e0d6] dark:border-[#232a38] px-4 py-5 space-y-5">
          <div className="grid grid-cols-2 gap-2 text-[11px] font-bold uppercase tracking-[0.12em]">
            <button
              onClick={() => handleNavClick('home')}
              className={`p-2.5 rounded-sm text-left cursor-pointer border ${
                currentRoute === 'home'
                  ? 'bg-[#277898] border-[#277898] text-white'
                  : 'bg-white dark:bg-[#121722] border-[#e3e0d6] dark:border-[#232a38] text-[#111315] dark:text-slate-200'
              }`}
            >
              Le Temps 18h
            </button>
            <button
              onClick={() => handleNavClick('emission')}
              className={`p-2.5 rounded-sm text-left cursor-pointer border ${
                isEmissionActive
                  ? 'bg-[#277898] border-[#277898] text-white'
                  : 'bg-white dark:bg-[#121722] border-[#e3e0d6] dark:border-[#232a38] text-[#111315] dark:text-slate-200'
              }`}
            >
              Émissions
            </button>
            <button
              onClick={() => handleNavClick('weekend')}
              className={`p-2.5 rounded-sm text-left cursor-pointer border ${
                isWeekendActive
                  ? 'bg-[#277898] border-[#277898] text-white'
                  : 'bg-white dark:bg-[#121722] border-[#e3e0d6] dark:border-[#232a38] text-[#111315] dark:text-slate-200'
              }`}
            >
              Week-End
            </button>
            <button
              onClick={() => handleNavClick('fyi')}
              className={`p-2.5 rounded-sm text-left cursor-pointer border ${
                currentRoute === 'fyi'
                  ? 'bg-[#277898] border-[#277898] text-white'
                  : 'bg-white dark:bg-[#121722] border-[#e3e0d6] dark:border-[#232a38] text-[#111315] dark:text-slate-200'
              }`}
            >
              FYI
            </button>
            <button
              onClick={() => handleNavClick('mon-compte')}
              className={`p-2.5 rounded-sm text-left cursor-pointer border ${
                currentRoute === 'mon-compte'
                  ? 'bg-[#277898] border-[#277898] text-white'
                  : 'bg-white dark:bg-[#121722] border-[#e3e0d6] dark:border-[#232a38] text-[#111315] dark:text-slate-200'
              }`}
            >
              Mon espace
            </button>
            <button
              onClick={() => handleNavClick('abonnement')}
              className="p-2.5 rounded-sm bg-[#277898] text-left text-white cursor-pointer"
            >
              Abonnement
            </button>
            {isEditorialStaff && (
              <button
                onClick={() => handleNavClick('redaction')}
                className="col-span-2 p-2.5 rounded-sm bg-[#111315] text-[#53b4d8] border border-[#3d9ec2]/40 text-left cursor-pointer flex items-center gap-2"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>{currentRole === 'redacteur' ? 'Espace Rédacteur' : 'Back-Office Rédaction'}</span>
              </button>
            )}
          </div>

          <div className="pt-2 border-t border-[#e3e0d6] dark:border-[#232a38]">
            <h4 className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#6e747c] dark:text-slate-400 mb-3">
              Toutes les rubriques
            </h4>
            <div className="grid grid-cols-2 gap-y-2.5 gap-x-3">
              {accueilRubrics.map(r => (
                <button
                  key={r.slug}
                  onClick={() => handleNavClick(`rubrique:${r.slug}`)}
                  className="flex items-center space-x-2 text-xs font-semibold text-[#111315] dark:text-slate-300 hover:text-[#277898] text-left cursor-pointer"
                >
                  <span className="w-1.5 h-1.5 rounded-xs shrink-0" style={{ backgroundColor: r.color }} />
                  <span className="truncate">{r.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
