/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Youtube,
  Plus,
  RefreshCw,
  Trash2,
  ExternalLink,
  X,
  Play
} from 'lucide-react';
import { useNewsStore, formatDateTimeFr } from '../data/store';
import {
  EMISSION_SHOW_LABELS,
  RESISTE_CHANNEL_URL,
  extractYouTubeVideoId,
  type EmissionRubricKey
} from '../data/youtubeResiste';

interface AdminResisteVideosPanelProps {
  onAskConfirm: (title: string, message: string, onConfirm: () => void) => void;
  onCloseConfirm: () => void;
}

const SHOW_OPTIONS: { key: EmissionRubricKey; label: string }[] = [
  { key: 'grand-format', label: EMISSION_SHOW_LABELS['grand-format'] },
  { key: 'cmon-crush', label: EMISSION_SHOW_LABELS['cmon-crush'] },
  { key: 'tranche-de-vie', label: EMISSION_SHOW_LABELS['tranche-de-vie'] },
  { key: 'temps-emploi', label: EMISSION_SHOW_LABELS['temps-emploi'] }
];

export function AdminResisteVideosPanel({
  onAskConfirm,
  onCloseConfirm
}: AdminResisteVideosPanelProps) {
  const {
    emissionVideos,
    resisteLiveVideos,
    isSyncingResiste,
    resisteLastSyncedAt,
    refreshResisteVideos,
    addEmissionVideo,
    deleteEmissionVideo
  } = useNewsStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState({
    youtubeUrl: '',
    title: '',
    rubricKey: 'grand-format' as EmissionRubricKey,
    guest: '',
    date: new Date().toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }),
    duration: 'YouTube RESISTE',
    description: ''
  });

  const previewVideoId = extractYouTubeVideoId(form.youtubeUrl);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = addEmissionVideo({
      youtubeUrl: form.youtubeUrl,
      title: form.title,
      rubricKey: form.rubricKey,
      guest: form.guest,
      date: form.date,
      duration: form.duration,
      description: form.description
    });
    if (!res.ok) {
      setFormError(res.error || 'Impossible d’ajouter cette vidéo.');
      return;
    }
    setForm({
      youtubeUrl: '',
      title: '',
      rubricKey: 'grand-format',
      guest: '',
      date: new Date().toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }),
      duration: 'YouTube RESISTE',
      description: ''
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#111315] dark:text-[#f4f2ed] flex items-center gap-2">
            <Youtube className="w-6 h-6 text-red-600" />
            <span>Vidéos & Chaîne YouTube RESISTE</span>
          </h1>
          <p className="text-xs text-[#525866] dark:text-[#9ea7b8]">
            Flux automatique de la chaîne officielle <strong>@resistemedia</strong> ({resisteLiveVideos.length} vidéos synchronisées) + ajout manuel d’émissions par la rédaction.
            {resisteLastSyncedAt && (
              <span className="ml-2 text-[#277898] dark:text-[#53b4d8]">
                Dernière synchro : {formatDateTimeFr(resisteLastSyncedAt)}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isSyncingResiste}
            onClick={() => void refreshResisteVideos(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm border border-black/15 dark:border-white/15 bg-white dark:bg-[#121722] hover:border-[#277898] text-xs font-bold text-[#111315] dark:text-slate-200 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingResiste ? 'animate-spin' : ''}`} />
            <span>Synchroniser RESISTE</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setModalOpen(true);
            }}
            data-testid="admin-add-video-btn"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter une vidéo</span>
          </button>
        </div>
      </div>

      {/* Sélection éditoriale (ajoutée manuellement dans le Back-Office) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#111315] dark:text-[#f4f2ed]">
            Vidéos ajoutées par la rédaction ({emissionVideos.length})
          </h2>
          <a
            href={RESISTE_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#277898] dark:text-[#53b4d8] hover:underline"
          >
            <span>Ouvrir @resistemedia</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {emissionVideos.length === 0 ? (
          <div className="p-6 text-center bg-white dark:bg-[#121722] border border-dashed border-black/15 dark:border-white/15 rounded-sm text-xs text-[#525866] dark:text-[#9ea7b8]">
            Aucune vidéo ajoutée manuellement pour l’instant. Les vidéos récentes de la chaîne YouTube RESISTE s’affichent automatiquement ci-dessous et dans la rubrique Émissions.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {emissionVideos.map(video => (
              <div
                key={video.id}
                className="bg-white dark:bg-[#121722] border border-black/10 dark:border-white/10 rounded-sm overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/9] bg-slate-950 relative overflow-hidden">
                    <img
                      src={video.thumbnail}
                      alt={video.title}
                      className="w-full h-full object-cover object-center"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-xs bg-[#277898] text-white text-[10px] font-bold">
                      {video.show}
                    </span>
                  </div>
                  <div className="p-3 space-y-1">
                    <div className="text-[11px] text-[#6e7480] dark:text-[#8b93a2]">{video.date}</div>
                    <h3 className="font-serif font-bold text-sm text-[#111315] dark:text-[#f4f2ed] line-clamp-2">
                      {video.title}
                    </h3>
                    {video.guest && (
                      <div className="text-[11px] text-[#525866] dark:text-[#9ea7b8] truncate">
                        Invité : {video.guest}
                      </div>
                    )}
                  </div>
                </div>
                <div className="px-3 py-2 border-t border-black/10 dark:border-white/10 flex items-center justify-between text-xs">
                  <a
                    href={`https://www.youtube.com/watch?v=${video.videoId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#277898] font-bold hover:underline"
                  >
                    <Play className="w-3 h-3" />
                    <span>Voir sur YouTube</span>
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      onAskConfirm(
                        'Retirer cette vidéo ?',
                        `Supprimer « ${video.title} » de la sélection éditoriale ?`,
                        () => {
                          deleteEmissionVideo(video.id);
                          onCloseConfirm();
                        }
                      )
                    }
                    className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    title="Supprimer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Flux automatique YouTube RESISTE */}
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#111315] dark:text-[#f4f2ed]">
            Flux automatique YouTube RESISTE ({resisteLiveVideos.length})
          </h2>
          <span className="text-[11px] text-[#6e7480] dark:text-[#8b93a2]">
            Classées automatiquement par émission
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {resisteLiveVideos.map(video => (
            <div
              key={video.id}
              className="bg-white dark:bg-[#121722] border border-black/10 dark:border-white/10 rounded-sm overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[16/9] bg-slate-950 relative overflow-hidden">
                  <img
                    src={video.thumbnail}
                    alt={video.title}
                    className="w-full h-full object-cover object-center"
                    loading="lazy"
                  />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-xs bg-red-600 text-white text-[10px] font-bold uppercase">
                    YouTube RESISTE
                  </span>
                </div>
                <div className="p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="font-bold uppercase text-[#277898] dark:text-[#53b4d8]">
                      {video.show}
                    </span>
                    <span className="text-[#6e7480] dark:text-[#8b93a2]">{video.date}</span>
                  </div>
                  <h3 className="font-serif font-bold text-sm text-[#111315] dark:text-[#f4f2ed] line-clamp-2">
                    {video.title}
                  </h3>
                </div>
              </div>
              <div className="px-3 py-2 border-t border-black/10 dark:border-white/10 flex items-center justify-between text-[11px]">
                <span className="font-mono text-[#6e7480] dark:text-[#8b93a2]">ID : {video.videoId}</span>
                <a
                  href={`https://www.youtube.com/watch?v=${video.videoId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-bold hover:underline"
                >
                  <span>YouTube</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modale d'ajout d'une vidéo YouTube */}
      {modalOpen && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-[#121722] border border-black/15 dark:border-white/15 rounded-sm shadow-2xl max-w-lg w-full p-4 sm:p-6 space-y-4 text-xs my-auto"
          >
            <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Youtube className="w-4 h-4 text-red-600" />
                <h2 className="font-serif text-lg font-bold text-[#111315] dark:text-[#f4f2ed]">
                  Ajouter une vidéo YouTube RESISTE
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 rounded-sm bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 font-semibold">
                {formError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Lien ou identifiant YouTube *
                </label>
                <input
                  type="text"
                  required
                  value={form.youtubeUrl}
                  onChange={e => setForm(f => ({ ...f, youtubeUrl: e.target.value }))}
                  placeholder="https://www.youtube.com/watch?v=... ou https://youtu.be/..."
                  className="w-full px-3 py-2 rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              {previewVideoId && (
                <div className="aspect-[16/9] w-full overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-950">
                  <img
                    src={`https://img.youtube.com/vi/${previewVideoId}/hqdefault.jpg`}
                    alt="Aperçu miniature YouTube"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
              )}

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Titre de l’émission *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="Ex. LE GRAND MOMENT : INTERVIEW EXCLUSIVE..."
                  className="w-full px-3 py-2 rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Émission / Rubrique *
                  </label>
                  <select
                    value={form.rubricKey}
                    onChange={e =>
                      setForm(f => ({ ...f, rubricKey: e.target.value as EmissionRubricKey }))
                    }
                    className="w-full px-3 py-2 rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    {SHOW_OPTIONS.map(opt => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Date de diffusion
                  </label>
                  <input
                    type="text"
                    value={form.date}
                    onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                    className="w-full px-3 py-2 rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Invité / Intervenant
                  </label>
                  <input
                    type="text"
                    value={form.guest}
                    onChange={e => setForm(f => ({ ...f, guest: e.target.value }))}
                    placeholder="Optionnel"
                    className="w-full px-3 py-2 rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Durée
                  </label>
                  <input
                    type="text"
                    value={form.duration}
                    onChange={e => setForm(f => ({ ...f, duration: e.target.value }))}
                    placeholder="Ex. 35:20"
                    className="w-full px-3 py-2 rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Résumé de l’émission..."
                  className="w-full px-3 py-2 rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-sm border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-sm bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Ajouter à Émissions
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
