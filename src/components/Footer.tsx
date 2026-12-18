/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Mail, Check, Phone, MapPin, ArrowUpRight } from 'lucide-react';
import { BRAND_ASSETS } from '../data/mockData';
import { useNewsStore } from '../data/store';

interface FooterProps {
  onNavigate: (route: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { categories, currentRole, currentUser, addToast } = useNewsStore();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setSubscribed(true);
    addToast('Inscription à la newsletter matinale confirmée.', 'success');
    setTimeout(() => {
      setEmail('');
      setSubscribed(false);
    }, 4000);
  };

  return (
    <footer className="bg-[#111620] text-[#f4f2ed] mt-16 border-t-2 border-[#277898]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-16 grid gap-10 md:grid-cols-12">
        {/* Identité éditoriale */}
        <div className="md:col-span-5 space-y-5">
          <div
            onClick={() => onNavigate('home')}
            className="cursor-pointer inline-flex items-center gap-4 group"
            title="Le Temps — Le Temps 18h"
          >
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white border border-white/20 flex items-center justify-center p-2.5 transition-transform duration-300 group-hover:scale-105 shrink-0">
              <img
                src="/assets/aistudio/CRRRR2__1__ed472774.png"
                alt="Le Temps — Quotidien ivoirien : informer, notre devoir"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#53b4d8] font-bold block">
                Quotidien ivoirien
              </span>
              <span className="font-serif text-2xl font-bold tracking-tight text-white">
                Le Temps
              </span>
            </div>
          </div>

          <p className="text-slate-300/85 text-sm leading-relaxed max-w-md">
            L’information en temps réel, le décryptage et l’enquête indépendante. Le Temps accompagne les lecteurs en Côte d’Ivoire et dans la diaspora avec exigence et rigueur journalistique.
          </p>

          <div className="pt-2 space-y-2 text-xs text-slate-300/80 border-t border-white/10">
            <div className="flex items-center space-x-2.5 pt-2">
              <MapPin className="w-3.5 h-3.5 text-[#53b4d8] shrink-0" />
              <span>{BRAND_ASSETS.address}</span>
            </div>
            <div className="flex items-center space-x-2.5">
              <Mail className="w-3.5 h-3.5 text-[#53b4d8] shrink-0" />
              <a href={`mailto:${BRAND_ASSETS.contactEmail}`} className="hover:text-white transition-colors">
                {BRAND_ASSETS.contactEmail}
              </a>
            </div>
            <div className="flex items-center space-x-2.5">
              <Phone className="w-3.5 h-3.5 text-[#53b4d8] shrink-0" />
              <span>{BRAND_ASSETS.phone}</span>
            </div>
          </div>
        </div>

        {/* Rubriques */}
        <div className="md:col-span-3 md:border-l md:border-white/10 md:pl-8">
          <h3 className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-400 mb-4">
            Rubriques
          </h3>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5">
            {categories.map(rubric => (
              <li key={rubric.slug}>
                <button
                  onClick={() => onNavigate(`rubrique:${rubric.slug}`)}
                  className="text-slate-300 hover:text-white transition-colors text-xs font-medium inline-flex items-center gap-1 text-left cursor-pointer group"
                >
                  <span>{rubric.name}</span>
                  <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity text-[#53b4d8] shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Services & Newsletter */}
        <div className="md:col-span-4 md:border-l md:border-white/10 md:pl-8 space-y-7">
          <div>
            <h3 className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-400 mb-4">
              Services & Abonnement
            </h3>
            <ul className="space-y-2.5 text-xs font-medium">
              <li>
                <button
                  onClick={() => onNavigate('editions')}
                  className="text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  Éditions PDF & Kiosque
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('abonnement')}
                  className="text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  Formules d’abonnement
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('mon-compte')}
                  className="text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  Mon espace lecteur
                </button>
              </li>
              {currentRole === 'administrateur' ? (
                <li>
                  <button
                    onClick={() => onNavigate('redaction')}
                    className="text-[#53b4d8] hover:underline font-bold cursor-pointer"
                  >
                    Back-Office Rédaction
                  </button>
                </li>
              ) : (
                !currentUser && (
                  <li>
                    <button
                      onClick={() => onNavigate('login')}
                      className="text-slate-300 hover:text-white transition-colors cursor-pointer"
                    >
                      Connexion lecteur
                    </button>
                  </li>
                )
              )}
            </ul>
          </div>

          <div className="pt-4 border-t border-white/10">
            <h3 className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-400 mb-2">
              Lettre matinale
            </h3>
            <p className="text-xs text-slate-400 mb-3 leading-relaxed">
              L’essentiel de la rédaction livré chaque matin à 6h.
            </p>

            {subscribed ? (
              <div className="bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs p-2.5 rounded-sm flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Inscription confirmée. Merci.</span>
              </div>
            ) : (
              <form onSubmit={handleNewsletter} className="flex gap-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Votre adresse e-mail"
                  className="flex-1 min-w-0 bg-white/5 border border-white/15 rounded-sm px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#53b4d8]"
                />
                <button
                  type="submit"
                  className="bg-[#277898] hover:bg-[#358cae] text-white font-bold text-[11px] uppercase tracking-[0.14em] px-4 py-2 rounded-sm transition-colors cursor-pointer"
                >
                  Valider
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Colophon / Copyright */}
      <div className="bg-[#090c12] border-t border-white/10 py-5 text-xs text-slate-400 px-4">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-3">
          <span>© 2026 Les Éditions Le Temps — Le Temps (Édition 18H). Tous droits réservés.</span>
          <nav
            aria-label="Liens légaux et contact"
            className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 text-[11px]"
          >
            <button
              type="button"
              onClick={() => onNavigate('mentions-legales')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Mentions légales
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onNavigate('confidentialite')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Politique de confidentialité
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onNavigate('charte-deontologique')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Charte déontologique
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onNavigate('cgv')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Conditions générales de vente
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Contact
            </button>
          </nav>
        </div>
      </div>
    </footer>
  );
}
