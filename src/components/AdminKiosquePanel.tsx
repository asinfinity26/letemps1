/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import {
  Newspaper,
  Plus,
  Edit,
  Trash2,
  Upload,
  FileText,
  ExternalLink,
  CheckCircle2,
  Clock,
  X
} from 'lucide-react';
import type { Edition } from '../data/mockData';
import { formatDateFr, useNewsStore } from '../data/store';
import { isSafeEditionPdfUrl } from '../data/youtubeResiste';

interface AdminKiosquePanelProps {
  onAskConfirm: (title: string, message: string, onConfirm: () => void) => void;
  onCloseConfirm: () => void;
}

function readCoverFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (!rawUrl) {
        reject(new Error('Fichier image vide.'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxDim = 1000;
        const needsResize = img.width > maxDim || img.height > maxDim || rawUrl.length > 260000;
        if (!needsResize) {
          resolve(rawUrl);
          return;
        }
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * ratio));
        const height = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function AdminKiosquePanel({ onAskConfirm, onCloseConfirm }: AdminKiosquePanelProps) {
  const { editions, addEdition, updateEdition, deleteEdition, addToast } = useNewsStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Edition | null>(null);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const nextDefaultNumber = editions.length > 0 ? Math.max(...editions.map(e => Number(e.number) || 0)) + 1 : 6562;

  const [form, setForm] = useState({
    title: '',
    number: String(nextDefaultNumber),
    date: new Date().toISOString().split('T')[0],
    page_count: '12',
    summary: '',
    cover_image_url: '',
    pdf_url: ''
  });

  const openCreateModal = () => {
    setEditing(null);
    setFormError(null);
    setForm({
      title: '',
      number: String(nextDefaultNumber),
      date: new Date().toISOString().split('T')[0],
      page_count: '12',
      summary: '',
      cover_image_url: '',
      pdf_url: ''
    });
    setModalOpen(true);
  };

  const openEditModal = (ed: Edition) => {
    setEditing(ed);
    setFormError(null);
    setForm({
      title: ed.title,
      number: String(ed.number),
      date: ed.date,
      page_count: String(ed.page_count),
      summary: ed.summary,
      cover_image_url: ed.cover_image_url,
      pdf_url: ed.pdf_url || ''
    });
    setModalOpen(true);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      addToast('Veuillez sélectionner une image JPG, PNG ou WebP.', 'error');
      return;
    }
    setIsUploadingCover(true);
    try {
      const dataUrl = await readCoverFileAsDataUrl(file);
      setForm(prev => ({ ...prev, cover_image_url: dataUrl }));
      addToast('Couverture chargée.', 'success');
    } catch {
      addToast('Impossible de charger cette image.', 'error');
    } finally {
      setIsUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedPdf = form.pdf_url.trim();
    if (trimmedPdf && !isSafeEditionPdfUrl(trimmedPdf)) {
      setFormError('Le lien PDF doit être une URL HTTPS valide (ex. lien Google Drive partagé).');
      return;
    }

    const payload = {
      title: form.title.trim(),
      number: Number(form.number),
      date: form.date.trim() || new Date().toISOString().split('T')[0],
      page_count: Number(form.page_count) || 12,
      summary: form.summary.trim(),
      cover_image_url: form.cover_image_url.trim(),
      pdf_url: trimmedPdf || undefined
    };

    const result = editing ? updateEdition(editing.id, payload) : addEdition(payload);
    if (!result.ok) {
      setFormError(result.error || 'Veuillez vérifier les champs obligatoires.');
      return;
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#111315] dark:text-[#f4f2ed]">
            Kiosque & Éditions PDF ({editions.length})
          </h1>
          <p className="text-xs text-[#525866] dark:text-[#9ea7b8]">
            Ajoutez les Unes du journal et associez ultérieurement leurs liens PDF (Google Drive ou lien direct HTTPS).
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          data-testid="admin-add-edition-btn"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#277898] hover:bg-[#1e5f78] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Nouvelle édition</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {editions.map(ed => (
          <div
            key={ed.id}
            className="bg-white dark:bg-[#121722] border border-black/10 dark:border-white/10 rounded-sm overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="aspect-[3/4] bg-[#ece8df] dark:bg-[#171d2a] relative overflow-hidden border-b border-black/10 dark:border-white/10">
                <img
                  src={ed.cover_image_url}
                  alt={ed.title}
                  className="w-full h-full object-cover object-top"
                />
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-xs bg-[#111620]/90 text-white text-[10px] font-mono font-bold">
                  N° {ed.number}
                </span>
                {ed.pdf_url ? (
                  <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-emerald-600 text-white text-[10px] font-bold">
                    <CheckCircle2 className="w-3 h-3" />
                    PDF lié
                  </span>
                ) : (
                  <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-amber-600/95 text-white text-[10px] font-bold">
                    <Clock className="w-3 h-3" />
                    Sans PDF
                  </span>
                )}
              </div>

              <div className="p-3.5 space-y-1.5">
                <div className="text-[11px] font-mono text-[#6e7480] dark:text-[#8b93a2]">
                  {formatDateFr(ed.date)} · {ed.page_count} pages
                </div>
                <h3 className="font-serif font-bold text-sm text-[#111315] dark:text-[#f4f2ed] line-clamp-2">
                  {ed.title}
                </h3>
                {ed.summary && (
                  <p className="text-[11px] text-[#525866] dark:text-[#9ea7b8] line-clamp-2">
                    {ed.summary}
                  </p>
                )}
              </div>
            </div>

            <div className="px-3.5 py-2.5 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-2 bg-[#faf9f6] dark:bg-[#0f141e]">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditModal(ed)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xs bg-white dark:bg-[#171d29] border border-black/10 dark:border-white/10 hover:border-[#277898] text-[11px] font-bold text-[#111315] dark:text-slate-200 cursor-pointer"
                >
                  <Edit className="w-3 h-3" />
                  <span>Modifier</span>
                </button>
                {ed.pdf_url && (
                  <a
                    href={ed.pdf_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-xs text-[#277898] hover:bg-[#277898]/10"
                    title="Ouvrir le lien PDF"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  onAskConfirm(
                    'Supprimer cette édition ?',
                    `Retirer « ${ed.title} » (N° ${ed.number}) du Kiosque ?`,
                    () => {
                      deleteEdition(ed.id);
                      onCloseConfirm();
                    }
                  )
                }
                className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                title="Supprimer l’édition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-[#121722] border border-black/15 dark:border-white/15 rounded-sm shadow-2xl max-w-xl w-full p-4 sm:p-6 space-y-4 text-xs my-auto"
          >
            <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Newspaper className="w-4 h-4 text-[#277898]" />
                <h2 className="font-serif text-lg font-bold text-[#111315] dark:text-[#f4f2ed]">
                  {editing ? `Modifier l’édition N° ${editing.number}` : 'Ajouter une édition au Kiosque'}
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Titre de l’édition *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="Ex. Le Temps — Édition du lundi 21 décembre 2026"
                  className="w-full px-3 py-2 rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Numéro (N°) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={form.number}
                  onChange={e => setForm(f => ({ ...f, number: e.target.value }))}
                  className="w-full px-3 py-2 rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Date de parution *
                </label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                  className="w-full px-3 py-2 rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nombre de pages
                </label>
                <input
                  type="number"
                  min={1}
                  max={400}
                  value={form.page_count}
                  onChange={e => setForm(f => ({ ...f, page_count: e.target.value }))}
                  className="w-full px-3 py-2 rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-[#277898]" />
                  <span>Lien PDF (optionnel)</span>
                </label>
                <input
                  type="url"
                  value={form.pdf_url}
                  onChange={e => setForm(f => ({ ...f, pdf_url: e.target.value }))}
                  placeholder="https://drive.google.com/file/d/..."
                  className="w-full px-3 py-2 rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="sm:col-span-2 p-3 rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-bold text-slate-700 dark:text-slate-200">
                    Image de couverture (Une) *
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isUploadingCover}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#277898] hover:bg-[#1e5f78] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingCover ? 'Chargement...' : 'Importer un fichier'}</span>
                  </button>
                </div>

                {form.cover_image_url && (
                  <div className="w-32 aspect-[3/4] mx-auto overflow-hidden border border-slate-300 dark:border-slate-600 bg-slate-900">
                    <img
                      src={form.cover_image_url}
                      alt="Aperçu couverture"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                )}

                <input
                  type="text"
                  required
                  value={form.cover_image_url}
                  onChange={e => setForm(f => ({ ...f, cover_image_url: e.target.value }))}
                  placeholder="URL de la couverture (https://... ou /assets/...)"
                  className="w-full px-3 py-1.5 rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-[11px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Sommaire / Résumé de la Une
                </label>
                <textarea
                  rows={3}
                  value={form.summary}
                  onChange={e => setForm(f => ({ ...f, summary: e.target.value }))}
                  placeholder="Principaux titres et dossiers de cette édition..."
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
                className="px-5 py-2 rounded-sm bg-[#277898] hover:bg-[#1e5f78] text-white text-xs font-extrabold cursor-pointer"
              >
                {editing ? 'Enregistrer' : 'Publier au Kiosque'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
