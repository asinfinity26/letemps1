/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  Link2,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  AlertCircle
} from 'lucide-react';
import { formatDateTimeFr, useNewsStore } from '../data/store';
import { parseFacebookPostContent, isSafeMediaUrl } from '../data/facebookParser';

interface FacebookSyncPanelProps {
  onSelectArticle: (id: string) => void;
}

function readCompressedImageFile(file: File): Promise<string> {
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
        const maxDim = 1280;
        const needsResize = img.width > maxDim || img.height > maxDim || rawUrl.length > 360000;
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
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

const SOURCE_LABELS: Record<string, string> = {
  meta_graph: 'API Meta Graph',
  rss_feed: 'Flux RSS / JSON',
  manual_import: 'Import rapide'
};

export function FacebookSyncPanel({ onSelectArticle }: FacebookSyncPanelProps) {
  const {
    categories,
    facebookSyncConfig,
    metaGraphConfigured,
    isSyncingFacebook,
    saveFacebookSyncConfig,
    triggerFacebookSync,
    previewFacebookLink,
    importFacebookPost,
    addToast
  } = useNewsStore();

  // Automation settings form state
  const [pageUrl, setPageUrl] = useState(facebookSyncConfig?.pageUrl || 'https://www.facebook.com/');
  const [feedUrl, setFeedUrl] = useState(facebookSyncConfig?.feedUrl || '');
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(facebookSyncConfig?.autoSyncEnabled ?? true);
  const [intervalMinutes, setIntervalMinutes] = useState(facebookSyncConfig?.intervalMinutes ?? 10);
  const [autoPublish, setAutoPublish] = useState(facebookSyncConfig?.autoPublish ?? true);
  const [markAsFeatured, setMarkAsFeatured] = useState(facebookSyncConfig?.markAsFeatured ?? true);
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  // Quick import form state
  const [postUrl, setPostUrl] = useState('');
  const [rawText, setRawText] = useState('');
  const [categoryOverride, setCategoryOverride] = useState('');
  const [authorName, setAuthorName] = useState('La Rédaction · Facebook');
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [photoUrlDraft, setPhotoUrlDraft] = useState('');
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [quickFeatured, setQuickFeatured] = useState(true);
  const [quickPremium, setQuickPremium] = useState(false);
  const [isPreviewingLink, setIsPreviewingLink] = useState(false);
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const [lastImportedArticleId, setLastImportedArticleId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!facebookSyncConfig) return;
    setPageUrl(facebookSyncConfig.pageUrl || 'https://www.facebook.com/');
    setFeedUrl(facebookSyncConfig.feedUrl || '');
    setAutoSyncEnabled(facebookSyncConfig.autoSyncEnabled);
    setIntervalMinutes(facebookSyncConfig.intervalMinutes || 10);
    setAutoPublish(facebookSyncConfig.autoPublish);
    setMarkAsFeatured(facebookSyncConfig.markAsFeatured);
    setPublishImmediately(facebookSyncConfig.autoPublish);
    setQuickFeatured(facebookSyncConfig.markAsFeatured);
  }, [facebookSyncConfig]);

  const livePreview = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseFacebookPostContent(rawText, {
      categoryOverride: categoryOverride || undefined
    });
  }, [rawText, categoryOverride]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingConfig(true);
    try {
      await saveFacebookSyncConfig({
        pageUrl: pageUrl.trim(),
        feedUrl: feedUrl.trim(),
        autoSyncEnabled,
        intervalMinutes,
        autoPublish,
        markAsFeatured
      });
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handlePreviewLink = async () => {
    if (!postUrl.trim()) {
      addToast('Collez d’abord le lien de la publication Facebook.', 'error');
      return;
    }
    setIsPreviewingLink(true);
    try {
      const preview = await previewFacebookLink(postUrl.trim());
      if (preview.ok) {
        const fetchedText = [preview.title, preview.description].filter(Boolean).join('\n\n');
        if (fetchedText && !rawText.trim()) {
          setRawText(fetchedText);
        }
        if (preview.imageUrl) {
          setPhotoUrls(prev => (prev.includes(preview.imageUrl!) ? prev : [preview.imageUrl!, ...prev]));
        }
      }
    } finally {
      setIsPreviewingLink(false);
    }
  };

  const handlePhotoFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsUploadingPhotos(true);
    try {
      const added: string[] = [];
      for (const file of files.slice(0, 8)) {
        if (!file.type.startsWith('image/')) continue;
        if (file.size > 10 * 1024 * 1024) {
          addToast(`Image ignorée (> 10 Mo) : ${file.name}`, 'error');
          continue;
        }
        const dataUrl = await readCompressedImageFile(file);
        added.push(dataUrl);
      }
      if (added.length > 0) {
        setPhotoUrls(prev => [...prev, ...added]);
        addToast(`${added.length} photo(s) ajoutée(s) à la publication.`, 'success');
      }
    } catch {
      addToast('Impossible de charger une ou plusieurs photos.', 'error');
    } finally {
      setIsUploadingPhotos(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddPhotoUrl = () => {
    const candidate = photoUrlDraft.trim();
    if (!candidate) return;
    if (!isSafeMediaUrl(candidate)) {
      addToast('Utilisez une adresse photo HTTPS publique ou un chemin /assets/.', 'error');
      return;
    }
    setPhotoUrls(prev => (prev.includes(candidate) ? prev : [...prev, candidate]));
    setPhotoUrlDraft('');
  };

  const handleRemovePhoto = (idx: number) => {
    setPhotoUrls(prev => prev.filter((_, i) => i !== idx));
  };

  const handleQuickImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim()) {
      addToast('Collez le texte de la publication Facebook avant d’importer.', 'error');
      return;
    }

    const res = await importFacebookPost({
      sourceUrl: postUrl.trim() || undefined,
      rawText: rawText.trim(),
      categoryOverride: categoryOverride || undefined,
      author: authorName.trim() || 'La Rédaction · Facebook',
      photoUrls,
      publishImmediately,
      markAsFeatured: quickFeatured,
      isPremium: quickPremium
    });

    if (res.ok && res.importedArticle) {
      setLastImportedArticleId(res.importedArticle.id);
      setPostUrl('');
      setRawText('');
      setCategoryOverride('');
      setPhotoUrls([]);
      setPhotoUrlDraft('');
    }
  };

  const logs = facebookSyncConfig?.recentLogs || [];

  return (
    <div className="space-y-6 px-3 sm:px-0">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-black/10 dark:border-white/10 pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#277898] dark:text-[#53b4d8]">
            Flux éditorial connecté
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#111315] dark:text-[#f4f2ed] tracking-tight mt-1">
            Synchronisation Facebook
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Importez automatiquement vos publications et photos libres de droits depuis la page officielle Le Temps vers la Une, les rubriques et la Médiathèque.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void triggerFacebookSync()}
          disabled={isSyncingFacebook}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm bg-[#277898] hover:bg-[#1f627d] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${isSyncingFacebook ? 'animate-spin' : ''}`} />
          <span>{isSyncingFacebook ? 'Synchronisation...' : 'Synchroniser maintenant'}</span>
        </button>
      </div>

      {/* Status strip (single-elevation hairline cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#121722] border border-black/10 dark:border-white/10 rounded-sm p-4">
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            Source principale
          </div>
          <div className="mt-2 flex items-center gap-2">
            {metaGraphConfigured ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-sm font-bold text-[#111315] dark:text-[#f4f2ed]">
                  API Meta connectée
                </span>
              </>
            ) : feedUrl.trim() ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#277898] shrink-0" />
                <span className="text-sm font-bold text-[#111315] dark:text-[#f4f2ed]">
                  Flux RSS / JSON actif
                </span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="text-sm font-bold text-[#111315] dark:text-[#f4f2ed]">
                  Import rapide prêt
                </span>
              </>
            )}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {metaGraphConfigured
              ? 'Clés serveur détectées'
              : 'Configurez Meta ou un flux RSS/JSON'}
          </p>
        </div>

        <div className="bg-white dark:bg-[#121722] border border-black/10 dark:border-white/10 rounded-sm p-4">
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            Cadence automatique
          </div>
          <div className="mt-2 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#277898] shrink-0" />
            <span className="text-sm font-bold text-[#111315] dark:text-[#f4f2ed] tabular-nums">
              {autoSyncEnabled ? `Toutes les ${intervalMinutes} min` : 'Désactivée (manuel)'}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Alignée sur la rotation À la une
          </p>
        </div>

        <div className="bg-white dark:bg-[#121722] border border-black/10 dark:border-white/10 rounded-sm p-4">
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            Publication par défaut
          </div>
          <div className="mt-2 text-sm font-bold text-[#111315] dark:text-[#f4f2ed]">
            {autoPublish ? 'Publication immédiate' : 'En attente de relecture'}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {markAsFeatured ? 'Ajout auto à la Une (10 min)' : 'Rubrique uniquement'}
          </p>
        </div>

        <div className="bg-white dark:bg-[#121722] border border-black/10 dark:border-white/10 rounded-sm p-4">
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            Dernière synchro
          </div>
          <div className="mt-2 text-sm font-bold text-[#111315] dark:text-[#f4f2ed] tabular-nums">
            {facebookSyncConfig?.lastSyncedAt
              ? formatDateTimeFr(facebookSyncConfig.lastSyncedAt)
              : 'Aucune exécution'}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
            {facebookSyncConfig?.lastMessage || 'Prêt pour l’importation'}
          </p>
        </div>
      </div>

      {/* Main 2-column editorial workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT (7 cols): Quick Import by Link + Text + Multi-Photos */}
        <section className="xl:col-span-7 bg-white dark:bg-[#121722] border border-black/10 dark:border-white/10 rounded-sm p-5 space-y-5">
          <div className="flex items-start justify-between gap-3 border-b border-black/10 dark:border-white/10 pb-3">
            <div>
              <h2 className="font-serif text-lg font-bold text-[#111315] dark:text-[#f4f2ed]">
                Import rapide depuis un lien Facebook
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Collez le lien et le texte d’un post (même avec police grasse 𝐅𝐋𝐀𝐒𝐇 𝐈𝐍𝐅𝐎) puis ajoutez les photos. La rubrique est détectée automatiquement.
              </p>
            </div>
            {lastImportedArticleId && (
              <button
                type="button"
                onClick={() => onSelectArticle(lastImportedArticleId)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#277898] dark:text-[#53b4d8] hover:underline shrink-0 cursor-pointer"
              >
                <span>Ouvrir l’article importé</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <form onSubmit={handleQuickImportSubmit} className="space-y-4">
            {/* Post link + preview */}
            <div>
              <label
                htmlFor="fb-post-url"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Lien de la publication Facebook (optionnel)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="fb-post-url"
                    type="url"
                    value={postUrl}
                    onChange={e => setPostUrl(e.target.value)}
                    placeholder="https://www.facebook.com/LeTempsCI/posts/..."
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0d111a] text-[#111315] dark:text-[#f4f2ed] focus:outline-none focus:border-[#277898]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handlePreviewLink()}
                  disabled={isPreviewingLink || !postUrl.trim()}
                  className="px-3.5 py-2 rounded-sm border border-[#277898] text-[#277898] dark:text-[#53b4d8] hover:bg-[#277898]/10 disabled:opacity-50 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shrink-0"
                >
                  {isPreviewingLink ? 'Analyse...' : 'Précharger le lien'}
                </button>
              </div>
            </div>

            {/* Raw Facebook Text */}
            <div>
              <label
                htmlFor="fb-raw-text"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Texte de la publication Facebook *
              </label>
              <textarea
                id="fb-raw-text"
                required
                rows={5}
                value={rawText}
                onChange={e => setRawText(e.target.value)}
                placeholder="Collez ici le texte complet de la publication Facebook (ex. 𝐅𝐋𝐀𝐒𝐇 𝐈𝐍𝐅𝐎 : ...)"
                className="w-full px-3 py-2.5 text-xs leading-relaxed rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0d111a] text-[#111315] dark:text-[#f4f2ed] focus:outline-none focus:border-[#277898]"
              />
            </div>

            {/* Live Editorial Detection Preview */}
            {livePreview && (
              <div
                data-testid="fb-live-preview"
                className="border border-[#277898]/30 bg-[#277898]/5 dark:bg-[#277898]/10 rounded-sm p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#277898] dark:text-[#53b4d8]">
                  <span>Détection automatique</span>
                  <span>Rubrique : {livePreview.category}</span>
                </div>
                <div className="font-serif text-base font-bold text-[#111315] dark:text-[#f4f2ed] leading-snug">
                  {livePreview.title}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                  {livePreview.excerpt}
                </p>
              </div>
            )}

            {/* Category override & Author */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="fb-category-override"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Rubrique
                </label>
                <select
                  id="fb-category-override"
                  value={categoryOverride}
                  onChange={e => setCategoryOverride(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0d111a] text-[#111315] dark:text-[#f4f2ed]"
                >
                  <option value="">
                    Détection automatique{livePreview ? ` (${livePreview.category})` : ''}
                  </option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="fb-author"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Signature / Auteur
                </label>
                <input
                  id="fb-author"
                  type="text"
                  value={authorName}
                  onChange={e => setAuthorName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0d111a] text-[#111315] dark:text-[#f4f2ed]"
                />
              </div>
            </div>

            {/* Multi-Photo Uploader + URL Adder */}
            <div className="space-y-2.5 border-t border-black/10 dark:border-white/10 pt-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#277898]" />
                  Photos associées (ajoutées aussi dans la Médiathèque)
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingPhotos}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[#111315] dark:text-[#f4f2ed] text-[11px] font-bold transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploadingPhotos ? 'Chargement...' : 'Importer des photos'}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoFilesSelected}
                  className="hidden"
                  aria-label="Sélectionner des photos depuis votre appareil"
                />
              </div>

              <div className="flex gap-2">
                <input
                  id="fb-photo-url"
                  type="text"
                  value={photoUrlDraft}
                  onChange={e => setPhotoUrlDraft(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPhotoUrl();
                    }
                  }}
                  placeholder="Ou collez l’adresse HTTPS d’une photo (ex. https://... ou /assets/...)"
                  aria-label="Adresse HTTPS d’une photo"
                  className="flex-1 px-3 py-2 text-xs rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0d111a] text-[#111315] dark:text-[#f4f2ed]"
                />
                <button
                  type="button"
                  onClick={handleAddPhotoUrl}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-sm border border-slate-300 dark:border-slate-700 hover:border-[#277898] text-xs font-bold text-[#111315] dark:text-[#f4f2ed] cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Ajouter photo</span>
                </button>
              </div>

              {photoUrls.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  {photoUrls.map((url, idx) => (
                    <div
                      key={`${url.slice(0, 32)}_${idx}`}
                      className="relative group border border-black/10 dark:border-white/10 rounded-sm overflow-hidden bg-[#111620] aspect-[4/3]"
                    >
                      <img
                        src={url}
                        alt={`Photo Facebook ${idx + 1}`}
                        className="w-full h-full object-cover object-center"
                      />
                      {idx === 0 && (
                        <span className="absolute left-1.5 bottom-1.5 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-[#111620]/90 text-white rounded-xs">
                          Couverture
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(idx)}
                        aria-label={`Retirer la photo ${idx + 1}`}
                        className="absolute right-1.5 top-1.5 p-1 rounded-xs bg-black/75 text-white hover:bg-red-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Publish options */}
            <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-xs text-slate-700 dark:text-slate-300">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={publishImmediately}
                  onChange={e => setPublishImmediately(e.target.checked)}
                  className="accent-[#277898]"
                />
                <span>Publier immédiatement</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={quickFeatured}
                  onChange={e => setQuickFeatured(e.target.checked)}
                  className="accent-[#277898]"
                />
                <span>Inclure dans À la une (10 min)</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={quickPremium}
                  onChange={e => setQuickPremium(e.target.checked)}
                  className="accent-[#277898]"
                />
                <span>Article abonnés (Premium)</span>
              </label>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSyncingFacebook || !rawText.trim()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-sm bg-[#111620] dark:bg-[#277898] hover:bg-[#277898] dark:hover:bg-[#1f627d] disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {publishImmediately ? 'Importer et publier' : 'Importer en relecture'}
                </span>
              </button>
            </div>
          </form>
        </section>

        {/* RIGHT (5 cols): Automated 10-min Sync Config & Feed Link */}
        <section className="xl:col-span-5 space-y-4">
          <form
            onSubmit={handleSaveConfig}
            className="bg-white dark:bg-[#121722] border border-black/10 dark:border-white/10 rounded-sm p-5 space-y-4"
          >
            <div className="border-b border-black/10 dark:border-white/10 pb-3">
              <h2 className="font-serif text-lg font-bold text-[#111315] dark:text-[#f4f2ed]">
                Synchronisation automatique
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Paramétrez le lien de votre page et le flux automatique relevé toutes les 10 minutes.
              </p>
            </div>

            <div>
              <label
                htmlFor="fb-page-url"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Lien de la page Facebook Le Temps
              </label>
              <input
                id="fb-page-url"
                type="url"
                value={pageUrl}
                onChange={e => setPageUrl(e.target.value)}
                placeholder="https://www.facebook.com/LeTempsCoteDIvoire"
                className="w-full px-3 py-2 text-xs rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0d111a] text-[#111315] dark:text-[#f4f2ed]"
              />
            </div>

            <div>
              <label
                htmlFor="fb-feed-url"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Lien de flux RSS ou JSON (secours public HTTPS)
              </label>
              <input
                id="fb-feed-url"
                type="url"
                value={feedUrl}
                onChange={e => setFeedUrl(e.target.value)}
                placeholder="https://rss.app/feeds/votre-flux-facebook.xml"
                className="w-full px-3 py-2 text-xs rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0d111a] text-[#111315] dark:text-[#f4f2ed]"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Utilisé automatiquement si l’API Meta Graph n’est pas encore renseignée côté serveur.
              </p>
            </div>

            <div>
              <label
                htmlFor="fb-interval"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Fréquence de vérification
              </label>
              <select
                id="fb-interval"
                value={intervalMinutes}
                onChange={e => setIntervalMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0d111a] text-[#111315] dark:text-[#f4f2ed]"
              >
                <option value={5}>Toutes les 5 minutes</option>
                <option value={10}>Toutes les 10 minutes (Recommandé)</option>
                <option value={15}>Toutes les 15 minutes</option>
                <option value={30}>Toutes les 30 minutes</option>
                <option value={60}>Toutes les heures</option>
              </select>
            </div>

            <div className="space-y-2 pt-1 text-xs text-slate-700 dark:text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSyncEnabled}
                  onChange={e => setAutoSyncEnabled(e.target.checked)}
                  className="accent-[#277898]"
                />
                <span>Activer la synchronisation automatique en arrière-plan</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoPublish}
                  onChange={e => setAutoPublish(e.target.checked)}
                  className="accent-[#277898]"
                />
                <span>Publier automatiquement les nouveaux posts (sinon en relecture)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={markAsFeatured}
                  onChange={e => setMarkAsFeatured(e.target.checked)}
                  className="accent-[#277898]"
                />
                <span>Ajouter les nouveaux articles à la rotation À la une</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isSavingConfig}
              className="w-full py-2.5 px-4 rounded-sm bg-[#277898] hover:bg-[#1f627d] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              {isSavingConfig ? 'Enregistrement...' : 'Enregistrer la configuration'}
            </button>
          </form>

          {/* Secure Meta Graph guidance box (no token input in UI!) */}
          <div className="bg-[#f5f3ee] dark:bg-[#101520] border border-black/10 dark:border-white/10 rounded-sm p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111315] dark:text-[#f4f2ed]">
              <ShieldCheck className="w-4 h-4 text-[#277898] shrink-0" />
              <span>Connexion directe Meta (côté serveur)</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
              Pour connecter directement votre page officielle sans intermédiaire, ajoutez{' '}
              <strong className="text-[#111315] dark:text-slate-200">FACEBOOK_PAGE_ID</strong> et{' '}
              <strong className="text-[#111315] dark:text-slate-200">
                FACEBOOK_PAGE_ACCESS_TOKEN
              </strong>{' '}
              dans les paramètres <em>Secrets</em> de l’application. Les jetons ne sont jamais exposés dans le navigateur.
            </p>
          </div>
        </section>
      </div>

      {/* Sync History Log */}
      <section className="bg-white dark:bg-[#121722] border border-black/10 dark:border-white/10 rounded-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
          <h2 className="font-serif text-base font-bold text-[#111315] dark:text-[#f4f2ed]">
            Journal des synchronisations
          </h2>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {logs.length} entrée{logs.length > 1 ? 's' : ''}
          </span>
        </div>

        {logs.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            Aucune synchronisation enregistrée pour le moment. Utilisez l’import rapide ou lancez une synchronisation ci-dessus.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f5f3ee] dark:bg-[#0d111a] text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-black/10 dark:border-white/10">
                <tr>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Source</th>
                  <th className="px-4 py-2.5">Statut</th>
                  <th className="px-4 py-2.5 text-right">Articles</th>
                  <th className="px-4 py-2.5 text-right">Photos</th>
                  <th className="px-4 py-2.5">Détail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 dark:divide-white/5">
                {logs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                    <td className="px-4 py-2.5 whitespace-nowrap text-slate-600 dark:text-slate-400 tabular-nums">
                      {formatDateTimeFr(log.syncedAt)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap font-semibold text-[#111315] dark:text-[#f4f2ed]">
                      {SOURCE_LABELS[log.source] || log.source}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {log.status === 'success' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          OK
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400 font-bold">
                          <AlertCircle className="w-3.5 h-3.5" />
                          Info / Erreur
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold tabular-nums text-[#111315] dark:text-[#f4f2ed]">
                      +{log.importedArticles}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold tabular-nums text-[#111315] dark:text-[#f4f2ed]">
                      +{log.importedPhotos}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300 max-w-md truncate">
                      {log.message}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
