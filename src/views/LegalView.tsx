/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileText,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ReceiptText,
  Scale,
  Send,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { BRAND_ASSETS } from '../data/mockData';
import { SINGLE_ARTICLE_PRICE, fcfaToEur, useNewsStore } from '../data/store';

export type LegalPageSlug =
  | 'mentions-legales'
  | 'confidentialite'
  | 'charte-deontologique'
  | 'cgv'
  | 'contact';

interface LegalViewProps {
  page: LegalPageSlug;
  onNavigate: (route: string) => void;
}

const LEGAL_TABS: { id: LegalPageSlug; label: string; icon: React.ReactNode }[] = [
  {
    id: 'mentions-legales',
    label: 'Mentions légales',
    icon: <Building2 className="w-3.5 h-3.5" />
  },
  {
    id: 'confidentialite',
    label: 'Confidentialité',
    icon: <ShieldCheck className="w-3.5 h-3.5" />
  },
  {
    id: 'charte-deontologique',
    label: 'Charte déontologique',
    icon: <Scale className="w-3.5 h-3.5" />
  },
  {
    id: 'cgv',
    label: 'CGV',
    icon: <ReceiptText className="w-3.5 h-3.5" />
  },
  {
    id: 'contact',
    label: 'Contact',
    icon: <MessageSquare className="w-3.5 h-3.5" />
  }
];

const MENTIONS_LEGALES_ROWS: { label: string; value: string }[] = [
  { label: 'Titre', value: 'Le Temps — quotidien ivoirien d’informations générales' },
  { label: 'Édition', value: '18H' },
  { label: 'Société éditrice', value: 'Les Éditions Le Temps, capital social 5 000 000 FCFA' },
  { label: 'Adresse', value: '06 BP 1441 Abidjan 06' },
  { label: 'Téléphone', value: '05 06 33 65 10' },
  { label: 'Directeur de publication et représentant légal', value: 'Yacouba Gbané — 01 40 00 81 70' },
  { label: 'Rédacteur en chef', value: 'Yacouba Gbané — 07 77 02 41 77' },
  { label: 'Secrétaire général', value: 'Guéhi Brence — 07 04 14 94 32' },
  { label: 'Impression', value: 'Sud - Action-Média' },
  { label: 'Distribution', value: 'Edipresse — Tél./Fax : 20 30 41 80' },
  { label: 'Dépôt légal', value: 'N° 7148 du 17 avril 2003, 2e trimestre' },
  { label: 'Récépissé de déclaration', value: 'N° 100/D du 28/09/2001' },
  { label: 'Tirage', value: '5 000 exemplaires' },
  {
    label: 'Hébergeur du site',
    value: 'Vercel Inc. — 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis (vercel.com)'
  }
];

export function LegalView({ page, onNavigate }: LegalViewProps) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-0 py-6 sm:py-8 space-y-6">
      {/* Top navigation & document switcher */}
      <div className="flex flex-col gap-3 border-b border-[#e3e0d6] dark:border-[#232a38] pb-4">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#277898] dark:text-[#53b4d8] hover:text-[#111315] dark:hover:text-white transition-colors cursor-pointer self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour à la Une</span>
        </button>

        <nav
          aria-label="Pages légales et contact"
          className="flex flex-wrap items-center gap-1.5"
        >
          {LEGAL_TABS.map(tab => {
            const active = page === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#111620] dark:bg-[#277898] text-white'
                    : 'border border-[#e3e0d6] dark:border-[#232a38] bg-white dark:bg-[#121722] text-[#4b5159] dark:text-slate-300 hover:border-[#277898] hover:text-[#277898]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Document paper container */}
      <article className="bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] rounded-sm p-6 sm:p-10 space-y-8">
        {page === 'mentions-legales' && <MentionsLegalesContent />}
        {page === 'confidentialite' && <ConfidentialiteContent />}
        {page === 'charte-deontologique' && <CharteDeontologiqueContent />}
        {page === 'cgv' && <CgvContent onNavigate={onNavigate} />}
        {page === 'contact' && <ContactContent />}

        {/* Institutional footer sign-off */}
        <footer className="border-t border-[#e3e0d6] dark:border-[#232a38] pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#575c63] dark:text-slate-400">
          <span>Les Éditions Le Temps · 06 BP 1441 Abidjan 06, Côte d’Ivoire</span>
          <span>Dernière mise à jour : Décembre 2026</span>
        </footer>
      </article>
    </div>
  );
}

function MentionsLegalesContent() {
  return (
    <>
      <header className="space-y-3 border-b border-[#e3e0d6] dark:border-[#232a38] pb-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#277898] dark:text-[#53b4d8]">
          Informations réglementaires
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#111315] dark:text-[#f4f2ed] tracking-tight">
          Mentions légales
        </h1>
        <p className="font-serif italic text-base text-[#4b5159] dark:text-slate-300 leading-relaxed">
          Conformément aux dispositions légales régissant la presse écrite et les services de communication numérique en République de Côte d’Ivoire.
        </p>
      </header>

      {/* Official legal identity table */}
      <section aria-labelledby="identite-legale-heading" className="space-y-4">
        <h2
          id="identite-legale-heading"
          className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]"
        >
          1. Fiche légale et ours officiel du journal
        </h2>

        <div className="border border-[#e3e0d6] dark:border-[#232a38] rounded-sm overflow-hidden">
          <dl className="divide-y divide-[#e3e0d6] dark:divide-[#232a38]">
            {MENTIONS_LEGALES_ROWS.map((row, idx) => (
              <div
                key={row.label}
                className={`grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 px-4 py-3 text-sm ${
                  idx % 2 === 0
                    ? 'bg-[#faf9f6] dark:bg-[#0d111a]'
                    : 'bg-white dark:bg-[#121722]'
                }`}
              >
                <dt className="sm:col-span-5 text-[11px] font-bold uppercase tracking-[0.1em] text-[#575c63] dark:text-slate-400 sm:pt-0.5">
                  {row.label}
                </dt>
                <dd className="sm:col-span-7 font-medium text-[#111315] dark:text-[#f4f2ed] tabular-nums">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="space-y-2.5 text-sm leading-relaxed text-[#2b3038] dark:text-slate-300">
        <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
          2. Responsabilité éditoriale
        </h2>
        <p>
          Le présent site constitue l’édition numérique officielle de <strong>Le Temps — quotidien ivoirien d’informations générales</strong> (Édition <strong>18H</strong>), publié par <strong>Les Éditions Le Temps</strong>, société au capital social de <strong>5 000 000 FCFA</strong>, enregistrée sous le récépissé de déclaration <strong>N° 100/D du 28/09/2001</strong> et le dépôt légal <strong>N° 7148 du 17 avril 2003 (2e trimestre)</strong>.
        </p>
        <p>
          La direction de la publication, la représentation légale et la rédaction en chef sont assurées par <strong>M. Yacouba Gbané</strong>, assisté au secrétariat général par <strong>M. Guéhi Brence</strong>. L’édition papier, tirée à <strong>5 000 exemplaires</strong>, est imprimée par <strong>Sud - Action-Média</strong> et distribuée par <strong>Edipresse</strong> (Tél./Fax : 20 30 41 80).
        </p>
      </section>

      <section className="space-y-2.5 text-sm leading-relaxed text-[#2b3038] dark:text-slate-300">
        <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
          3. Hébergement technique
        </h2>
        <p>
          L’infrastructure web de la plateforme numérique est hébergée par <strong>Vercel Inc.</strong>, dont le siège est situé au <strong>440 N Barranca Ave #4133, Covina, CA 91723, États-Unis</strong> (site officiel :{' '}
          <a
            href="https://vercel.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#277898] dark:text-[#53b4d8] hover:underline"
          >
            vercel.com
          </a>
          ).
        </p>
      </section>

      <section className="space-y-2.5 text-sm leading-relaxed text-[#2b3038] dark:text-slate-300">
        <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
          4. Propriété intellectuelle et droit de réponse
        </h2>
        <p>
          Tous les articles, éditoriaux, éditions PDF, photographies de la rédaction, vidéos, émissions, logos et éléments graphiques présents sur le site sont la propriété exclusive de <strong>Les Éditions Le Temps</strong> ou font l’objet d’autorisations d’exploitation. Toute reproduction totale ou partielle sans autorisation écrite préalable est interdite, hors courtes citations mentionnant explicitement la source <em>« Le Temps — Les Éditions Le Temps »</em>.
        </p>
        <p>
          Conformément à la législation ivoirienne sur la presse, toute demande de droit de réponse ou de rectificatif peut être adressée au Directeur de publication par courrier postal à <strong>Les Éditions Le Temps — 06 BP 1441 Abidjan 06</strong> ou par courriel à <strong>{BRAND_ASSETS.contactEmail}</strong>.
        </p>
      </section>
    </>
  );
}

function ConfidentialiteContent() {
  return (
    <>
      <header className="space-y-3 border-b border-[#e3e0d6] dark:border-[#232a38] pb-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#277898] dark:text-[#53b4d8]">
          Protection des données personnelles
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#111315] dark:text-[#f4f2ed] tracking-tight">
          Politique de confidentialité
        </h1>
        <p className="font-serif italic text-base text-[#4b5159] dark:text-slate-300 leading-relaxed">
          Comment Les Éditions Le Temps collectent, utilisent et protègent les données personnelles des lecteurs, abonnés et contributeurs de Le Temps (Édition 18H).
        </p>
      </header>

      <div className="space-y-6 text-sm leading-relaxed text-[#2b3038] dark:text-slate-300">
        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
            1. Responsable du traitement
          </h2>
          <p>
            Le traitement des données personnelles collectées sur ce site est assuré par <strong>Les Éditions Le Temps</strong> (capital social 5 000 000 FCFA — <strong>06 BP 1441 Abidjan 06</strong> — Tél. : <strong>05 06 33 65 10</strong>), représentée légalement par <strong>M. Yacouba Gbané</strong>, dans le respect de la loi ivoirienne n° 2013-450 relative à la protection des données à caractère personnel.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
            2. Données collectées et finalités
          </h2>
          <p>
            Nous collectons uniquement les données strictement nécessaires à la fourniture de nos services éditoriaux :
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Compte lecteur et abonnements</strong> : nom, prénom, adresse e-mail, numéro de téléphone, formule souscrite et justificatifs de paiement.
            </li>
            <li>
              <strong>Accès invité (achat à l’unité)</strong> : pseudonyme et numéro de téléphone pour permettre la restauration de l’accès aux articles débloqués sans création de compte.
            </li>
            <li>
              <strong>Interactions et préférences</strong> : articles sauvegardés, historique de lecture, inscription à la lettre matinale et commentaires soumis à modération.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
            3. Sécurité, confidentialité et absence de revente
          </h2>
          <p>
            <strong>Les Éditions Le Temps</strong> ne vendent, ne louent et ne cèdent jamais les données personnelles de leurs lecteurs à des fins commerciales. Les mots de passe sont stockés sous forme chiffrée irréversible, les accès administrateurs sont vérifiés côté serveur et les échanges transitent via des protocoles chiffrés HTTPS.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
            4. Durée de conservation et droits des utilisateurs
          </h2>
          <p>
            Les données liées au compte lecteur sont conservées pendant toute la durée d’activité du compte et conformément aux obligations comptables légales pour les transactions d’abonnement. Vous disposez à tout moment d’un droit d’accès, de rectification, d’opposition et de suppression de vos données (notamment via la suppression directe dans <em>Mon espace</em>) ou sur simple demande à <strong>{BRAND_ASSETS.contactEmail}</strong> ou au <strong>05 06 33 65 10</strong>.
          </p>
        </section>

        <div className="bg-[#faf9f6] dark:bg-[#0d111a] border border-[#e3e0d6] dark:border-[#232a38] rounded-sm p-4 flex items-start gap-3 text-xs">
          <FileText className="w-4 h-4 text-[#277898] shrink-0 mt-0.5" />
          <p className="text-[#4b5159] dark:text-slate-300">
            Toute question relative à la protection de vos données personnelles peut être adressée à{' '}
            <a
              href={`mailto:${BRAND_ASSETS.contactEmail}`}
              className="font-bold text-[#277898] dark:text-[#53b4d8] hover:underline"
            >
              {BRAND_ASSETS.contactEmail}
            </a>{' '}
            ou par courrier à <strong>Les Éditions Le Temps — 06 BP 1441 Abidjan 06</strong>.
          </p>
        </div>
      </div>
    </>
  );
}

function CharteDeontologiqueContent() {
  return (
    <>
      <header className="space-y-3 border-b border-[#e3e0d6] dark:border-[#232a38] pb-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#277898] dark:text-[#53b4d8]">
          Engagements de la rédaction
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#111315] dark:text-[#f4f2ed] tracking-tight">
          Charte déontologique
        </h1>
        <p className="font-serif italic text-base text-[#4b5159] dark:text-slate-300 leading-relaxed">
          « Informer, notre devoir » — Les règles d’éthique, d’indépendance et de rigueur journalistique qui engagent la rédaction de Le Temps (Édition 18H) et des Éditions Le Temps.
        </p>
      </header>

      <div className="space-y-6 text-sm leading-relaxed text-[#2b3038] dark:text-slate-300">
        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
            Article 1 — Exactitude, vérification et vérité des faits
          </h2>
          <p>
            Les journalistes de <strong>Le Temps</strong> s’engagent à rechercher, vérifier et recouper toute information avant publication. Les faits rapportés s’appuient sur des sources identifiées, des documents probants ou des constats directs. La frontière entre information factuelle, analyse éditoriale et tribune d’opinion est clairement marquée pour le lecteur.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
            Article 2 — Indépendance rédactionnelle et refus des conflits d’intérêts
          </h2>
          <p>
            La rédaction travaille en toute indépendance vis-à-vis des pressions politiques, économiques ou financières. Les journalistes refusent tout avantage ou gratification susceptible de compromettre leur impartialité. Les contenus publicitaires ou partenariats commerciaux sont explicitement distingués des articles rédactionnels.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
            Article 3 — Pluralisme et principe du contradictoire
          </h2>
          <p>
            Lorsqu’un article ou une enquête met en cause une personne physique ou morale, la rédaction s’attache à recueillir sa version des faits avant publication et à restituer fidèlement ses réponses. Le pluralisme d’expression demeure une exigence fondamentale de notre ligne éditoriale.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
            Article 4 — Protection des sources et respect de la dignité humaine
          </h2>
          <p>
            La rédaction protège de manière absolue le secret de ses sources lorsque l’anonymat est requis. Elle veille au respect de la présomption d’innocence, de la vie privée et de la protection des mineurs, et proscrit tout propos diffamatoire, injurieux ou incitant à la haine et à la violence.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
            Article 5 — Honnêteté des images et rectification des erreurs
          </h2>
          <p>
            Aucune photographie ni vidéo n’est manipulée pour dénaturer les faits. Toute erreur factuelle signalée à la rédaction et vérifiée fait l’objet d’une correction transparente et rapide. Les commentaires publiés sur le site sont soumis à une modération préalable afin de préserver un débat respectueux.
          </p>
        </section>
      </div>
    </>
  );
}

function CgvContent({ onNavigate }: { onNavigate: (route: string) => void }) {
  return (
    <>
      <header className="space-y-3 border-b border-[#e3e0d6] dark:border-[#232a38] pb-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#277898] dark:text-[#53b4d8]">
          Abonnements & Achats numériques
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#111315] dark:text-[#f4f2ed] tracking-tight">
          Conditions générales de vente
        </h1>
        <p className="font-serif italic text-base text-[#4b5159] dark:text-slate-300 leading-relaxed">
          Applicables à l’ensemble des abonnements numériques, achats d’articles à l’unité et accès au Kiosque PDF commercialisés par Les Éditions Le Temps.
        </p>
      </header>

      <div className="space-y-6 text-sm leading-relaxed text-[#2b3038] dark:text-slate-300">
        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
            Article 1 — Objet et vendeur
          </h2>
          <p>
            Les présentes Conditions Générales de Vente (CGV) régissent les relations contractuelles entre la société <strong>Les Éditions Le Temps</strong> (capital social 5 000 000 FCFA, <strong>06 BP 1441 Abidjan 06</strong>, Tél. : <strong>05 06 33 65 10</strong>, représentée par <strong>M. Yacouba Gbané</strong>) et tout lecteur souscrivant un abonnement numérique ou achetant un article à l’unité sur la plateforme numérique de <strong>Le Temps — Édition 18H</strong>.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
            Article 2 — Formules d’accès et tarifs
          </h2>
          <p>
            Les tarifs sont affichés toutes taxes comprises en <strong>Francs CFA (FCFA)</strong>, avec conversion indicative en <strong>Euros (€)</strong> au taux fixe officiel (1 € = 655,957 FCFA) pour les paiements internationaux :
          </p>
          <div className="border border-[#e3e0d6] dark:border-[#232a38] rounded-sm overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#faf9f6] dark:bg-[#0d111a] text-[10px] font-bold uppercase tracking-wider text-[#575c63] dark:text-slate-400 border-b border-[#e3e0d6] dark:border-[#232a38]">
                <tr>
                  <th className="px-4 py-2.5">Formule</th>
                  <th className="px-4 py-2.5">Durée / Périmètre</th>
                  <th className="px-4 py-2.5 text-right">Tarif FCFA</th>
                  <th className="px-4 py-2.5 text-right">Équivalent EUR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3e0d6] dark:divide-[#232a38] tabular-nums">
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-[#111315] dark:text-[#f4f2ed]">
                    Achat à l’unité (Invité ou Compte)
                  </td>
                  <td className="px-4 py-2.5">Accès permanent à l’article choisi</td>
                  <td className="px-4 py-2.5 text-right font-bold">{SINGLE_ARTICLE_PRICE.toLocaleString('fr-FR')} FCFA</td>
                  <td className="px-4 py-2.5 text-right">{fcfaToEur(SINGLE_ARTICLE_PRICE).toFixed(2)} €</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-[#111315] dark:text-[#f4f2ed]">
                    Abonnement Hebdomadaire
                  </td>
                  <td className="px-4 py-2.5">Accès intégral 7 jours (articles + kiosque)</td>
                  <td className="px-4 py-2.5 text-right font-bold">1 200 FCFA</td>
                  <td className="px-4 py-2.5 text-right">{fcfaToEur(1200).toFixed(2)} €</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-[#111315] dark:text-[#f4f2ed]">
                    Abonnement Mensuel
                  </td>
                  <td className="px-4 py-2.5">Accès intégral 30 jours (articles + kiosque)</td>
                  <td className="px-4 py-2.5 text-right font-bold">4 000 FCFA</td>
                  <td className="px-4 py-2.5 text-right">{fcfaToEur(4000).toFixed(2)} €</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-[#111315] dark:text-[#f4f2ed]">
                    Abonnement Trimestriel
                  </td>
                  <td className="px-4 py-2.5">Accès intégral 90 jours (articles + kiosque)</td>
                  <td className="px-4 py-2.5 text-right font-bold">10 000 FCFA</td>
                  <td className="px-4 py-2.5 text-right">{fcfaToEur(10000).toFixed(2)} €</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-[#575c63] dark:text-slate-400">
            Les Éditions Le Temps se réservent le droit de modifier leurs tarifs à tout moment ; les commandes validées restent facturées au tarif affiché lors de la souscription.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
            Article 3 — Modalités de paiement et activation
          </h2>
          <p>
            Le règlement s’effectue comptant au moment de la commande via les moyens proposés sur le site :
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>En FCFA (Mobile Money Côte d’Ivoire)</strong> : Wave, Orange Money et MTN Mobile Money.
            </li>
            <li>
              <strong>En Euros (International & Diaspora)</strong> : PayPal, Apple Pay et Carte bancaire.
            </li>
          </ul>
          <p>
            L’accès aux articles abonnés, aux éditions PDF ou à l’article acheté à l’unité est activé immédiatement après confirmation du paiement, et un récapitulatif comportant la référence de transaction est conservé dans <em>Mon espace</em>.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
            Article 4 — Accès Invité et Compte Abonné
          </h2>
          <p>
            L’achat à l’unité peut être effectué sans création de compte grâce à l’<strong>Accès Invité</strong> (identification par pseudonyme et numéro de téléphone). Les formules d’abonnement (Hebdomadaire, Mensuel, Trimestriel) sont rattachées à un <strong>Compte Lecteur</strong> personnel, nominatif et non cessible. Le lecteur s’engage à préserver la confidentialité de ses identifiants de connexion.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
            Article 5 — Durée, rétractation et résiliation
          </h2>
          <p>
            Les abonnements sont souscrits pour une durée ferme correspondant à la période choisie (7, 30 ou 90 jours) sans reconduction tacite abusive. S’agissant de contenus numériques de presse fournis et accessibles immédiatement après validation du paiement, le lecteur accepte l’exécution immédiate du service dès la commande. L’abonné peut supprimer son compte à tout moment depuis <em>Mon espace</em>.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">
            Article 6 — Réclamations et droit applicable
          </h2>
          <p>
            Les présentes CGV sont soumises au droit de la République de Côte d’Ivoire. En cas de difficulté liée à une commande ou à un accès abonné, le lecteur est invité à contacter en priorité le service lecteurs au <strong>05 06 33 65 10</strong> ou via la page{' '}
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="font-bold text-[#277898] dark:text-[#53b4d8] hover:underline cursor-pointer"
            >
              Contact
            </button>
            . À défaut de règlement amiable, tout litige relève de la compétence des juridictions d’Abidjan.
          </p>
        </section>
      </div>
    </>
  );
}

function ContactContent() {
  const { addToast, submitContactMessage } = useNewsStore();
  const [name, setName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [subject, setSubject] = useState('Rédaction / Information');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!name.trim() || contactInfo.trim().length < 3 || message.trim().length < 5) {
      const err = 'Veuillez renseigner votre nom, vos coordonnées et un message d’au moins 5 caractères.';
      setErrorMessage(err);
      addToast(err, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await submitContactMessage({
        name: name.trim(),
        contactInfo: contactInfo.trim(),
        subject,
        message: message.trim()
      });
      if (result.ok) {
        setSubmitted(true);
      } else {
        setErrorMessage(result.error || 'Impossible d’enregistrer votre message pour le moment.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <header className="space-y-3 border-b border-[#e3e0d6] dark:border-[#232a38] pb-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#277898] dark:text-[#53b4d8]">
          Rédaction & Service lecteurs
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#111315] dark:text-[#f4f2ed] tracking-tight">
          Contact
        </h1>
        <p className="font-serif italic text-base text-[#4b5159] dark:text-slate-300 leading-relaxed">
          Joignez directement la direction de publication, la rédaction en chef, le secrétariat général ou le service abonnements de Le Temps — Édition 18H.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Official directory */}
        <section aria-labelledby="annuaire-contact-heading" className="lg:col-span-5 space-y-4">
          <h2
            id="annuaire-contact-heading"
            className="font-serif text-lg font-bold text-[#111315] dark:text-[#f4f2ed]"
          >
            Coordonnées officielles
          </h2>

          <div className="bg-[#faf9f6] dark:bg-[#0d111a] border border-[#e3e0d6] dark:border-[#232a38] rounded-sm p-4 space-y-3.5 text-xs">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#575c63] dark:text-slate-400 block">
                Siège & Société éditrice
              </span>
              <p className="font-bold text-sm text-[#111315] dark:text-[#f4f2ed]">
                Les Éditions Le Temps
              </p>
              <p className="flex items-center gap-2 text-[#4b5159] dark:text-slate-300">
                <MapPin className="w-3.5 h-3.5 text-[#277898] shrink-0" />
                <span>06 BP 1441 Abidjan 06 — Côte d’Ivoire</span>
              </p>
              <p className="flex items-center gap-2 text-[#4b5159] dark:text-slate-300 tabular-nums">
                <Phone className="w-3.5 h-3.5 text-[#277898] shrink-0" />
                <span>Standard : 05 06 33 65 10</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#277898] shrink-0" />
                <a
                  href={`mailto:${BRAND_ASSETS.contactEmail}`}
                  className="text-[#277898] dark:text-[#53b4d8] font-semibold hover:underline"
                >
                  {BRAND_ASSETS.contactEmail}
                </a>
              </p>
            </div>

            <div className="border-t border-[#e3e0d6] dark:border-[#232a38] pt-3 space-y-2.5">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#575c63] dark:text-slate-400 flex items-center gap-1">
                  <UserCheck className="w-3 h-3 text-[#277898]" />
                  Directeur de publication & Représentant légal
                </span>
                <p className="font-semibold text-[#111315] dark:text-[#f4f2ed] tabular-nums mt-0.5">
                  Yacouba Gbané — 01 40 00 81 70
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#575c63] dark:text-slate-400 block">
                  Rédacteur en chef
                </span>
                <p className="font-semibold text-[#111315] dark:text-[#f4f2ed] tabular-nums mt-0.5">
                  Yacouba Gbané — 07 77 02 41 77
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#575c63] dark:text-slate-400 block">
                  Secrétaire général
                </span>
                <p className="font-semibold text-[#111315] dark:text-[#f4f2ed] tabular-nums mt-0.5">
                  Guéhi Brence — 07 04 14 94 32
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#575c63] dark:text-slate-400 block">
                  Distribution (Edipresse)
                </span>
                <p className="font-semibold text-[#111315] dark:text-[#f4f2ed] tabular-nums mt-0.5">
                  Tél./Fax : 20 30 41 80
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Contact Form */}
        <section aria-labelledby="formulaire-contact-heading" className="lg:col-span-7 space-y-4">
          <h2
            id="formulaire-contact-heading"
            className="font-serif text-lg font-bold text-[#111315] dark:text-[#f4f2ed]"
          >
            Écrire à la rédaction
          </h2>

          {submitted ? (
            <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-600/30 rounded-sm p-6 space-y-3">
              <div className="flex items-center gap-2.5 text-emerald-800 dark:text-emerald-300 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
                <span>Message envoyé avec succès</span>
              </div>
              <p className="text-xs text-emerald-900/80 dark:text-emerald-200/80 leading-relaxed">
                Merci <strong>{name}</strong>. Votre demande concernant « <strong>{subject}</strong> » a bien été enregistrée et transmise à l’équipe de <strong>Les Éditions Le Temps</strong>. Nous vous répondrons dans les meilleurs délais.
              </p>
              <button
                type="button"
                onClick={() => {
                  setName('');
                  setContactInfo('');
                  setMessage('');
                  setErrorMessage(null);
                  setSubmitted(false);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#277898] dark:text-[#53b4d8] hover:underline cursor-pointer"
              >
                Envoyer un autre message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {errorMessage && (
                <div
                  role="alert"
                  className="p-3 rounded-sm bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs font-medium"
                >
                  {errorMessage}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-[11px] font-bold uppercase tracking-wider text-[#4b5159] dark:text-slate-300 mb-1.5"
                  >
                    Nom et prénom *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Ex. Kouassi Yao"
                    className="w-full px-3 py-2.5 rounded-sm border border-[#d8d4c8] dark:border-slate-700 bg-[#faf9f6] dark:bg-[#0d111a] text-[#111315] dark:text-[#f4f2ed] focus:outline-none focus:border-[#277898]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-info"
                    className="block text-[11px] font-bold uppercase tracking-wider text-[#4b5159] dark:text-slate-300 mb-1.5"
                  >
                    E-mail ou téléphone *
                  </label>
                  <input
                    id="contact-info"
                    type="text"
                    required
                    value={contactInfo}
                    onChange={e => setContactInfo(e.target.value)}
                    placeholder="Ex. nom@exemple.ci ou 07..."
                    className="w-full px-3 py-2.5 rounded-sm border border-[#d8d4c8] dark:border-slate-700 bg-[#faf9f6] dark:bg-[#0d111a] text-[#111315] dark:text-[#f4f2ed] focus:outline-none focus:border-[#277898]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#4b5159] dark:text-slate-300 mb-1.5"
                >
                  Objet
                </label>
                <select
                  id="contact-subject"
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-sm border border-[#d8d4c8] dark:border-slate-700 bg-[#faf9f6] dark:bg-[#0d111a] text-[#111315] dark:text-[#f4f2ed]"
                >
                  <option value="Rédaction / Information">Rédaction / Proposer une information</option>
                  <option value="Abonnement & Paiement">Service lecteurs — Abonnement & Paiement</option>
                  <option value="Droit de réponse / Rectificatif">Droit de réponse / Rectificatif</option>
                  <option value="Publicité & Partenariat">Publicité, annonces & partenariats</option>
                  <option value="Autre demande">Autre demande</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#4b5159] dark:text-slate-300 mb-1.5"
                >
                  Votre message *
                </label>
                <textarea
                  id="contact-message"
                  required
                  minLength={5}
                  rows={5}
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="Rédigez votre message à l’attention de la rédaction..."
                  className="w-full px-3 py-2.5 rounded-sm border border-[#d8d4c8] dark:border-slate-700 bg-[#faf9f6] dark:bg-[#0d111a] text-[#111315] dark:text-[#f4f2ed] leading-relaxed focus:outline-none focus:border-[#277898]"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-sm bg-[#277898] hover:bg-[#111620] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Envoi en cours...' : 'Envoyer le message'}</span>
              </button>
            </form>
          )}
        </section>
      </div>
    </>
  );
}
