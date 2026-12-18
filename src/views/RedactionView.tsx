/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShieldAlert, ArrowLeft, LogIn } from 'lucide-react';
import { useNewsStore } from '../data/store';
import { AdminDashboardView } from './AdminDashboardView';

interface RedactionViewProps {
  onNavigate: (route: string) => void;
  onSelectArticle: (id: string) => void;
}

export function RedactionView({ onNavigate, onSelectArticle }: RedactionViewProps) {
  const { currentRole, currentUser } = useNewsStore();

  if (currentRole !== 'administrateur' && currentRole !== 'redacteur') {
    return (
      <div className="w-full sm:max-w-xl sm:mx-auto sm:my-12 p-6 sm:p-10 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] border-t-4 border-t-red-600 text-center space-y-5">
        <div className="w-14 h-14 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-[#111315] dark:text-white">
          Accès réservé à la rédaction
        </h1>
        <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-300 leading-relaxed">
          {currentUser
            ? `Votre compte (${currentUser.email} · rôle ${currentUser.role}) ne dispose pas des droits Administrateur ou Rédacteur nécessaires pour accéder au back-office éditorial.`
            : 'Vous devez être connecté avec un compte Administrateur ou Rédacteur pour accéder au back-office éditorial.'}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="w-full sm:w-auto px-5 py-2.5 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] text-xs font-bold uppercase tracking-[0.12em] text-[#111315] dark:text-slate-200 hover:bg-[#f3f1ec] dark:hover:bg-[#1a2130] transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour au site</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="w-full sm:w-auto px-5 py-2.5 rounded-sm bg-[#277898] hover:bg-[#111315] text-white text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
          >
            <LogIn className="w-4 h-4" />
            <span>Connexion Équipe</span>
          </button>
        </div>
      </div>
    );
  }

  return <AdminDashboardView onNavigate={onNavigate} onSelectArticle={onSelectArticle} />;
}
