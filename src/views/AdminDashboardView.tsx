/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  LayoutDashboard,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Users,
  MessageSquare,
  CreditCard,
  Tag,
  Receipt,
  Search,
  Bell,
  Plus,
  Edit,
  Trash2,
  Eye,
  Check,
  X,
  Menu,
  ExternalLink,
  Lock,
  Sparkles,
  LogOut,
  Copy,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
  Archive,
  Upload,
  RefreshCw,
  Mail,
  Database,
  Newspaper,
  Youtube
} from 'lucide-react';
import { Article } from '../data/mockData';
import {
  ArticleStatus,
  CategoryItem,
  CommentStatus,
  ContactMessageStatus,
  Journalist,
  SubscriptionOffer,
  SubscriptionStatus,
  UserRole
} from '../data/types';
import {
  formatDateFr,
  formatDateTimeFr,
  formatPriceFcfa,
  formatAmountWithCurrency,
  useNewsStore
} from '../data/store';
import { isOwnerAdminEmail } from '../lib/authErrors';
import { ConfirmModal } from '../components/ConfirmModal';
import { FacebookSyncPanel } from '../components/FacebookSyncPanel';
import { AdminKiosquePanel } from '../components/AdminKiosquePanel';
import { AdminResisteVideosPanel } from '../components/AdminResisteVideosPanel';

type AdminTab =
  | 'overview'
  | 'articles'
  | 'kiosque'
  | 'videos'
  | 'facebook'
  | 'categories'
  | 'media'
  | 'journalists'
  | 'comments'
  | 'contact'
  | 'subscribers'
  | 'offers'
  | 'transactions';

interface AdminDashboardViewProps {
  onNavigate: (route: string) => void;
  onSelectArticle: (id: string) => void;
}

const ARTICLE_STATUS_BADGE: Record<ArticleStatus, { label: string; classes: string }> = {
  published: {
    label: 'Publié',
    classes: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
  },
  draft: {
    label: 'Brouillon',
    classes: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
  },
  pending_review: {
    label: 'À relire',
    classes: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
  },
  unpublished: {
    label: 'Dépublié',
    classes: 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300'
  },
  archived: {
    label: 'Archivé',
    classes: 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
  }
};

function readImageFileAsDataUrl(file: File): Promise<string> {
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
        const maxDim = 1200;
        const needsResize = img.width > maxDim || img.height > maxDim || rawUrl.length > 350000;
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
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function AdminDashboardView({ onNavigate, onSelectArticle }: AdminDashboardViewProps) {
  const {
    currentUser,
    currentRole,
    users,
    articles,
    journalists,
    categories,
    media,
    comments,
    readers,
    offers,
    transactions,
    activities,
    contactMessages,
    isSyncingCloud,
    addArticle,
    updateArticle,
    deleteArticle,
    changeArticleStatus,
    addJournalist,
    updateJournalist,
    deleteJournalist,
    toggleJournalistActive,
    addCategory,
    updateCategory,
    deleteCategory,
    addMedia,
    deleteMedia,
    moderateComment,
    deleteComment,
    updateSubscriberStatus,
    updateUserRole,
    updateOffer,
    updateContactMessageStatus,
    deleteContactMessage,
    syncAllDataToCloud,
    logout,
    addToast
  } = useNewsStore();

  const isAdmin = currentRole === 'administrateur';
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  useEffect(() => {
    const editorialTabs: AdminTab[] = [
      'overview',
      'articles',
      'kiosque',
      'videos',
      'categories',
      'media',
      'comments'
    ];
    if (!isAdmin && !editorialTabs.includes(activeTab)) {
      setActiveTab('overview');
    }
  }, [isAdmin, activeTab]);

  // Confirm modal state
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  // Articles filters & modal
  const [articleStatusFilter, setArticleStatusFilter] = useState<string>('all');
  const [articleCatFilter, setArticleCatFilter] = useState<string>('all');
  const [articlePremiumFilter, setArticlePremiumFilter] = useState<string>('all');
  const [articleModalOpen, setArticleModalOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [isUploadingArticleImage, setIsUploadingArticleImage] = useState(false);
  const articleImageInputRef = useRef<HTMLInputElement>(null);
  const [artForm, setArtForm] = useState({
    title: '',
    category: categories[0]?.name || 'Actualité',
    author: journalists[0]?.name || 'Rédaction Le Temps',
    excerpt: '',
    content: '',
    image_url: '',
    youtube_url: '',
    is_premium: false,
    is_featured: false,
    status: 'published' as ArticleStatus
  });

  // Journalists modal
  const [journalistModalOpen, setJournalistModalOpen] = useState(false);
  const [editingJournalist, setEditingJournalist] = useState<Journalist | null>(null);
  const [jForm, setJForm] = useState({
    name: '',
    role: '',
    email: '',
    bio: '',
    avatar: '/assets/aistudio/CRRRR2__1__ed472774.png',
    active: true
  });

  // Categories modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryItem | null>(null);
  const [catForm, setCatForm] = useState({ name: '', color: '#277898', description: '' });

  // Media modal & filter
  const [mediaFilter, setMediaFilter] = useState<'all' | 'image' | 'video'>('all');
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [mediaForm, setMediaForm] = useState({ title: '', url: '', type: 'image' as 'image' | 'video' });

  // Comments filter
  const [commentTab, setCommentTab] = useState<'all' | CommentStatus>('pending');

  // Subscribers & team roles filter
  const [subFilter, setSubFilter] = useState<'all' | SubscriptionStatus>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | 'staff' | 'lecteur'>('all');
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);

  // Offers modal
  const [editingOffer, setEditingOffer] = useState<SubscriptionOffer | null>(null);
  const [offerForm, setOfferForm] = useState({
    name: '',
    description: '',
    badge: '',
    popular: false,
    active: true,
    featuresText: ''
  });

  // Transactions filter
  const [txStatusFilter, setTxStatusFilter] = useState<'all' | 'succeeded' | 'failed'>('all');
  const [txProviderFilter, setTxProviderFilter] = useState<string>('all');

  // Contact messages filter
  const [contactFilter, setContactFilter] = useState<'all' | ContactMessageStatus>('all');

  // Dynamic KPIs computed strictly from central store
  const stats = useMemo(() => {
    const publishedCount = articles.filter(a => a.status === 'published').length;
    const draftCount = articles.filter(a => a.status === 'draft').length;
    const pendingReviewCount = articles.filter(a => a.status === 'pending_review').length;
    const activeJournalists = journalists.filter(j => j.active).length;
    const activeSubscribers = readers.filter(r => r.subscriptionStatus === 'active').length;
    const pendingComments = comments.filter(c => c.status === 'pending').length;
    const succeededTxs = transactions.filter(t => t.status === 'succeeded');
    const failedTxs = transactions.filter(t => t.status === 'failed');
    const simulatedRevenue = succeededTxs.reduce((sum, t) => sum + (t.amountFcfa ?? t.amount), 0);

    return {
      publishedCount,
      draftCount,
      pendingReviewCount,
      activeJournalists,
      activeSubscribers,
      pendingComments,
      succeededCount: succeededTxs.length,
      failedCount: failedTxs.length,
      simulatedRevenue
    };
  }, [articles, journalists, readers, comments, transactions]);

  const categoryBreakdown = useMemo(() => {
    const maxCount = Math.max(
      1,
      ...categories.map(c => articles.filter(a => a.category.toLowerCase() === c.name.toLowerCase()).length)
    );
    return categories.map(c => {
      const count = articles.filter(a => a.category.toLowerCase() === c.name.toLowerCase()).length;
      return {
        ...c,
        count,
        percent: Math.round((count / maxCount) * 100)
      };
    });
  }, [categories, articles]);

  const revenueByProvider = useMemo(() => {
    const providers = [
      'Wave',
      'Orange Money',
      'MTN Mobile Money',
      'PayPal',
      'Apple Pay',
      'Carte bancaire'
    ] as const;
    const succeeded = transactions.filter(t => t.status === 'succeeded');
    const total = Math.max(1, succeeded.reduce((s, t) => s + (t.amountFcfa ?? t.amount), 0));
    return providers.map(p => {
      const amount = succeeded
        .filter(t => t.provider === p)
        .reduce((s, t) => s + (t.amountFcfa ?? t.amount), 0);
      return {
        provider: p,
        amount,
        percent: Math.round((amount / total) * 100)
      };
    });
  }, [transactions]);

  const askConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmState({ open: true, title, message, onConfirm });
  };

  // Article modal helpers
  const openNewArticleModal = () => {
    setEditingArticle(null);
    setArtForm({
      title: '',
      category: categories[0]?.name || 'Actualité',
      author: journalists[0]?.name || 'Rédaction Le Temps',
      excerpt: '',
      content: '',
      image_url: '',
      youtube_url: '',
      is_premium: false,
      is_featured: false,
      status: 'published'
    });
    setArticleModalOpen(true);
  };

  const openEditArticleModal = (art: Article) => {
    setEditingArticle(art);
    setArtForm({
      title: art.title,
      category: art.category,
      author: art.author,
      excerpt: art.excerpt,
      content: art.content,
      image_url: art.image_url,
      youtube_url: art.youtube_url || '',
      is_premium: art.is_premium,
      is_featured: art.is_featured,
      status: art.status
    });
    setArticleModalOpen(true);
  };

  const handleUploadArticleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      addToast('Veuillez sélectionner un fichier image valide (JPG, PNG, WebP...).', 'error');
      e.target.value = '';
      return;
    }
    try {
      setIsUploadingArticleImage(true);
      const dataUrl = await readImageFileAsDataUrl(file);
      setArtForm(f => ({ ...f, image_url: dataUrl }));
      addMedia({
        title: artForm.title.trim() || file.name.replace(/\.[^.]+$/, '') || 'Image article',
        url: dataUrl,
        type: 'image'
      });
    } catch {
      addToast('Erreur lors de l’importation de l’image.', 'error');
    } finally {
      setIsUploadingArticleImage(false);
      e.target.value = '';
    }
  };

  const handleRemoveArticleImage = () => {
    setArtForm(f => ({ ...f, image_url: '' }));
    if (articleImageInputRef.current) {
      articleImageInputRef.current.value = '';
    }
  };

  const handleSaveArticle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!artForm.title.trim() || !artForm.excerpt.trim() || !artForm.content.trim()) {
      addToast('Veuillez remplir le titre, le chapeau et le contenu.', 'error');
      return;
    }
    const formattedContent = artForm.content.trim().startsWith('<')
      ? artForm.content.trim()
      : artForm.content
          .split(/\n+/)
          .filter(Boolean)
          .map(p => `<p>${p}</p>`)
          .join('');

    if (editingArticle) {
      updateArticle(editingArticle.id, {
        title: artForm.title.trim(),
        category: artForm.category,
        author: artForm.author,
        excerpt: artForm.excerpt.trim(),
        content: formattedContent,
        image_url: artForm.image_url.trim(),
        youtube_url: artForm.youtube_url.trim() || undefined,
        is_premium: artForm.is_premium,
        is_featured: artForm.is_featured,
        status: artForm.status
      });
    } else {
      addArticle({
        title: artForm.title.trim(),
        category: artForm.category,
        author: artForm.author,
        excerpt: artForm.excerpt.trim(),
        content: formattedContent,
        image_url: artForm.image_url.trim(),
        youtube_url: artForm.youtube_url.trim() || undefined,
        is_premium: artForm.is_premium,
        is_featured: artForm.is_featured,
        status: artForm.status
      });
    }
    setArticleModalOpen(false);
  };

  const filteredArticles = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return articles.filter(a => {
      const matchSearch =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.author.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q);
      const matchStatus = articleStatusFilter === 'all' || a.status === articleStatusFilter;
      const matchCat =
        articleCatFilter === 'all' || a.category.toLowerCase() === articleCatFilter.toLowerCase();
      const matchPrem =
        articlePremiumFilter === 'all' ||
        (articlePremiumFilter === 'premium' && a.is_premium) ||
        (articlePremiumFilter === 'free' && !a.is_premium);
      return matchSearch && matchStatus && matchCat && matchPrem;
    });
  }, [articles, globalSearch, articleStatusFilter, articleCatFilter, articlePremiumFilter]);

  const filteredComments = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return comments.filter(c => {
      const matchTab = commentTab === 'all' || c.status === commentTab;
      const matchSearch =
        !q ||
        c.author.toLowerCase().includes(q) ||
        c.text.toLowerCase().includes(q) ||
        c.articleTitle.toLowerCase().includes(q);
      return matchTab && matchSearch;
    });
  }, [comments, commentTab, globalSearch]);

  const filteredAccounts = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    const roleRank = (r: Exclude<UserRole, 'visiteur'>) =>
      r === 'administrateur' ? 0 : r === 'redacteur' ? 1 : 2;
    return [...users]
      .filter(u => {
        const matchRole =
          roleFilter === 'all' ||
          (roleFilter === 'staff'
            ? u.role === 'administrateur' || u.role === 'redacteur'
            : u.role === 'lecteur');
        const matchStatus = subFilter === 'all' || u.subscriptionStatus === subFilter;
        const matchSearch =
          !q ||
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.role.toLowerCase().includes(q) ||
          (u.planName || '').toLowerCase().includes(q);
        return matchRole && matchStatus && matchSearch;
      })
      .sort((a, b) => roleRank(a.role) - roleRank(b.role));
  }, [users, roleFilter, subFilter, globalSearch]);

  const staffCount = useMemo(
    () => users.filter(u => u.role === 'administrateur' || u.role === 'redacteur').length,
    [users]
  );

  const filteredTransactions = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return transactions.filter(t => {
      const matchStatus = txStatusFilter === 'all' || t.status === txStatusFilter;
      const matchProv = txProviderFilter === 'all' || t.provider === txProviderFilter;
      const matchSearch =
        !q ||
        t.reference.toLowerCase().includes(q) ||
        t.userName.toLowerCase().includes(q) ||
        t.userEmail.toLowerCase().includes(q);
      return matchStatus && matchProv && matchSearch;
    });
  }, [transactions, txStatusFilter, txProviderFilter, globalSearch]);

  const unreadContactCount = useMemo(
    () => contactMessages.filter(m => m.status === 'new').length,
    [contactMessages]
  );

  const filteredContactMessages = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return contactMessages.filter(m => {
      const matchStatus = contactFilter === 'all' || m.status === contactFilter;
      const matchSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.contactInfo.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [contactMessages, contactFilter, globalSearch]);

  const allNavItems: {
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    adminOnly?: boolean;
  }[] = [
    { id: 'overview', label: 'Tableau de bord', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'articles', label: 'Articles', icon: <FileText className="w-4 h-4" />, badge: stats.pendingReviewCount || undefined },
    { id: 'kiosque', label: 'Kiosque PDF', icon: <Newspaper className="w-4 h-4" /> },
    { id: 'videos', label: 'Vidéos RESISTE', icon: <Youtube className="w-4 h-4" /> },
    { id: 'facebook', label: 'Sync Facebook', icon: <RefreshCw className="w-4 h-4" />, adminOnly: true },
    { id: 'categories', label: 'Catégories', icon: <FolderOpen className="w-4 h-4" /> },
    { id: 'media', label: 'Médias', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'journalists', label: 'Journalistes', icon: <Users className="w-4 h-4" />, adminOnly: true },
    { id: 'comments', label: 'Commentaires', icon: <MessageSquare className="w-4 h-4" />, badge: stats.pendingComments || undefined },
    { id: 'contact', label: 'Messages Contact', icon: <Mail className="w-4 h-4" />, badge: unreadContactCount || undefined, adminOnly: true },
    { id: 'subscribers', label: 'Équipe & Abonnés', icon: <CreditCard className="w-4 h-4" />, adminOnly: true },
    { id: 'offers', label: 'Offres', icon: <Tag className="w-4 h-4" />, adminOnly: true },
    { id: 'transactions', label: 'Transactions', icon: <Receipt className="w-4 h-4" />, adminOnly: true }
  ];

  const navItems = isAdmin ? allNavItems : allNavItems.filter(item => !item.adminOnly);

  const handleSelectTab = (tab: AdminTab, articleFilter?: string) => {
    setActiveTab(tab);
    if (articleFilter) setArticleStatusFilter(articleFilter);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-[82vh] bg-[#faf9f6] dark:bg-[#0b0e14] border-0 sm:border sm:border-black/10 sm:dark:border-white/10 rounded-none sm:rounded-sm overflow-hidden shadow-none sm:shadow-sm flex flex-col">
      {/* Top Bar du Back-Office */}
      <header className="bg-[#111620] text-[#f4f2ed] px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen(prev => !prev)}
            className="lg:hidden p-1.5 rounded-sm bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            aria-label="Menu back-office"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-sm bg-white p-1 flex items-center justify-center shrink-0">
              <img src="/assets/aistudio/CRRRR2__1__ed472774.png" alt="Le Temps" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <span className="font-serif font-bold text-base tracking-tight block truncate text-white">
                Le Temps · Back-Office
              </span>
              <span className="text-[10px] text-[#9ea7b8] hidden sm:block">
                Administration éditoriale & abonnements
              </span>
            </div>
          </div>
        </div>

        {/* Recherche globale */}
        <div className="hidden md:flex flex-1 max-w-md mx-4">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={globalSearch}
              onChange={e => setGlobalSearch(e.target.value)}
              placeholder="Recherche globale (articles, abonnés, références)..."
              className="w-full pl-9 pr-8 py-1.5 rounded-lg bg-slate-800/90 border border-slate-700 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#277898]"
            />
            {globalSearch && (
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Actions droite */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => handleSelectTab('comments')}
            className="relative p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
            title="Commentaires à modérer"
          >
            <Bell className="w-4 h-4" />
            {stats.pendingComments > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[9px] font-black flex items-center justify-center tabular-nums">
                {stats.pendingComments}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#277898] hover:bg-[#358cae] text-white text-xs font-bold transition cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Site public</span>
          </button>

          <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-800">
            <div className="text-right">
              <div className="text-xs font-bold leading-none">{currentUser?.name}</div>
              <div className="text-[10px] text-cyan-300 mt-0.5">
                {isAdmin ? 'Administrateur' : 'Rédacteur'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                onNavigate('home');
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white transition cursor-pointer"
              title="Se déconnecter"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Body avec Sidebar + Contenu principal */}
      <div className="flex-1 flex relative">
        {/* Mobile backdrop */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar latérale */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-50 lg:z-auto w-64 bg-white dark:bg-[#121722] border-r border-black/10 dark:border-white/10 flex flex-col justify-between transition-transform duration-200 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="p-3 space-y-1 overflow-y-auto">
            <div className="flex items-center justify-between lg:hidden px-2 pb-2 mb-2 border-b border-black/10 dark:border-white/10">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#525866] dark:text-[#9ea7b8]">Navigation Admin</span>
              <button type="button" onClick={() => setSidebarOpen(false)} className="p-1 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            {navItems.map(item => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-sm text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-[#277898] text-white'
                      : 'text-[#2c313a] dark:text-[#d0d5df] hover:bg-[#f3f1ec] dark:hover:bg-white/5'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-black tabular-nums ${
                        active ? 'bg-white text-[#277898]' : 'bg-red-600 text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Sous-liens rapides Articles */}
            <div className="pt-3 mt-3 border-t border-black/10 dark:border-white/10 space-y-1">
              <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#6e7480] dark:text-[#8b93a2] block">
                Raccourcis éditoriaux
              </span>
              <button
                type="button"
                onClick={openNewArticleModal}
                className="w-full text-left px-3 py-2 rounded-sm text-xs font-semibold text-[#277898] dark:text-[#5cc2e6] hover:bg-[#277898]/10 transition cursor-pointer flex items-center gap-2"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ajouter un article</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectTab('articles', 'pending_review')}
                className="w-full text-left px-3 py-2 rounded-sm text-xs font-medium text-[#525866] dark:text-[#9ea7b8] hover:bg-[#f3f1ec] dark:hover:bg-white/5 transition cursor-pointer"
              >
                En attente de relecture ({stats.pendingReviewCount})
              </button>
              <button
                type="button"
                onClick={() => handleSelectTab('articles', 'published')}
                className="w-full text-left px-3 py-2 rounded-sm text-xs font-medium text-[#525866] dark:text-[#9ea7b8] hover:bg-[#f3f1ec] dark:hover:bg-white/5 transition cursor-pointer"
              >
                Articles publiés ({stats.publishedCount})
              </button>
            </div>
          </div>

          <div className="p-3 border-t border-black/10 dark:border-white/10 text-[11px] text-[#525866] dark:text-[#9ea7b8]">
            <div className="font-bold text-[#111315] dark:text-[#f4f2ed]">Rédaction Le Temps</div>
            <div>Abidjan · Administration</div>
          </div>
        </aside>

        {/* Zone Principale */}
        <div className="flex-1 px-0 py-3 sm:p-6 overflow-x-hidden space-y-4 sm:space-y-6">
          {/* Search bar on mobile */}
          <div className="md:hidden px-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={e => setGlobalSearch(e.target.value)}
                placeholder="Rechercher dans le back-office..."
                className="w-full pl-9 pr-3 py-2 rounded-sm bg-white dark:bg-[#121722] border border-black/15 dark:border-white/15 text-xs text-[#111315] dark:text-[#f4f2ed] focus:outline-none focus:border-[#277898]"
              />
            </div>
          </div>

          {/* ============================================================== */}
          {/* 1. TABLEAU DE BORD (OVERVIEW)                                  */}
          {/* ============================================================== */}
          {activeTab === 'overview' && (
            <div className="space-y-4 sm:space-y-6">
              <div className="px-3 sm:px-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#111315] dark:text-[#f4f2ed] tracking-tight">
                    Tableau de bord
                  </h1>
                  <p className="text-xs text-[#525866] dark:text-[#9ea7b8] mt-0.5">
                    Statistiques calculées en temps réel depuis les données éditoriales.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  {isAdmin && (
                    <button
                      type="button"
                      disabled={isSyncingCloud}
                      onClick={() => void syncAllDataToCloud()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm border border-[#277898] text-[#277898] dark:text-[#5cc2e6] hover:bg-[#277898]/10 disabled:opacity-60 text-xs font-bold uppercase tracking-wider transition cursor-pointer"
                      title="Enregistrer tous les articles, catégories, offres, médias et journalistes dans Firestore"
                    >
                      <Database className="w-3.5 h-3.5" />
                      <span>{isSyncingCloud ? 'Synchronisation...' : 'Sync Base Cloud'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openNewArticleModal}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#277898] hover:bg-[#1e5f78] text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Nouvel article</span>
                  </button>
                </div>
              </div>

              {/* Grille des cartes statistiques dynamiques */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-4">
                <div className="p-4 rounded-none sm:rounded-sm bg-white dark:bg-[#121722] border-y sm:border border-black/10 dark:border-white/10 space-y-1">
                  <div className="flex items-center justify-between text-xs text-[#525866] dark:text-[#9ea7b8] font-semibold">
                    <span>Articles publiés</span>
                    <span className="px-2 py-0.5 rounded-sm bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                      {stats.pendingReviewCount} à relire
                    </span>
                  </div>
                  <div className="font-serif text-3xl font-bold text-[#111315] dark:text-[#f4f2ed] tabular-nums">
                    {stats.publishedCount}
                  </div>
                  <div className="text-[11px] text-[#525866] dark:text-[#9ea7b8]">
                    {stats.draftCount} brouillon(s) • {articles.length} total
                  </div>
                </div>

                <div className="p-4 rounded-none sm:rounded-sm bg-white dark:bg-[#121722] border-y sm:border border-black/10 dark:border-white/10 space-y-1">
                  <div className="flex items-center justify-between text-xs text-[#525866] dark:text-[#9ea7b8] font-semibold">
                    <span>Abonnés actifs</span>
                    <span className="px-2 py-0.5 rounded-sm bg-[#277898]/15 text-[#277898] dark:text-[#5cc2e6] text-[10px] font-bold">
                      {readers.length} lecteurs
                    </span>
                  </div>
                  <div className="font-serif text-3xl font-bold text-[#111315] dark:text-[#f4f2ed] tabular-nums">
                    {stats.activeSubscribers}
                  </div>
                  <div className="text-[11px] text-[#525866] dark:text-[#9ea7b8]">
                    {journalists.length} journalistes ({stats.activeJournalists} actifs)
                  </div>
                </div>

                <div className="p-4 rounded-none sm:rounded-sm bg-white dark:bg-[#121722] border-y sm:border border-black/10 dark:border-white/10 space-y-1 sm:col-span-2 xl:col-span-1">
                  <div className="flex items-center justify-between text-xs text-[#525866] dark:text-[#9ea7b8] font-semibold">
                    <span>Revenus simulés</span>
                    <span className="px-2 py-0.5 rounded-sm bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                      {stats.pendingComments} com. à modérer
                    </span>
                  </div>
                  <div className="font-serif text-3xl font-bold text-[#277898] dark:text-[#5cc2e6] tabular-nums">
                    {formatPriceFcfa(stats.simulatedRevenue)}
                  </div>
                  <div className="text-[11px] text-[#525866] dark:text-[#9ea7b8]">
                    {stats.succeededCount} réussie(s) • {stats.failedCount} échouée(s)
                  </div>
                </div>
              </div>

              {/* Graphiques simples basés sur les données */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 sm:gap-4">
                <div className="p-4 rounded-none sm:rounded-sm bg-white dark:bg-[#121722] border-y sm:border border-black/10 dark:border-white/10 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#525866] dark:text-[#9ea7b8]">
                    Articles par rubrique
                  </h3>
                  <div className="space-y-2.5">
                    {categoryBreakdown.map(cat => (
                      <div key={cat.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#2c313a] dark:text-[#d0d5df]">{cat.name}</span>
                          <span className="font-mono font-bold tabular-nums text-[#111315] dark:text-[#f4f2ed]">{cat.count}</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#f3f1ec] dark:bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${cat.percent}%`, backgroundColor: cat.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-none sm:rounded-sm bg-white dark:bg-[#121722] border-y sm:border border-black/10 dark:border-white/10 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#525866] dark:text-[#9ea7b8]">
                    Revenus simulés par moyen de paiement
                  </h3>
                  <div className="space-y-3">
                    {revenueByProvider.map(item => (
                      <div key={item.provider} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#2c313a] dark:text-[#d0d5df]">{item.provider}</span>
                          <span className="font-mono font-bold tabular-nums text-[#111315] dark:text-[#f4f2ed]">
                            {formatPriceFcfa(item.amount)} ({item.percent}%)
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#f3f1ec] dark:bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#277898] transition-all duration-300"
                            style={{ width: `${item.percent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Grille principale : Derniers articles à gauche + Activité & Modération à droite */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6 items-start">
                {/* Derniers articles rédigés (8 cols) */}
                <div className="xl:col-span-8 bg-white dark:bg-[#121722] rounded-none sm:rounded-sm border-y sm:border border-black/10 dark:border-white/10 overflow-hidden">
                  <div className="px-4 py-3 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
                    <h2 className="font-serif text-base font-bold text-[#111315] dark:text-[#f4f2ed]">
                      Derniers articles rédigés
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleSelectTab('articles', 'all')}
                      className="text-xs font-bold text-[#277898] dark:text-[#5cc2e6] hover:underline cursor-pointer"
                    >
                      Tout gérer ({articles.length})
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-black text-[10px] uppercase">
                        <tr>
                          <th className="p-3">Titre</th>
                          <th className="p-3">Auteur</th>
                          <th className="p-3">Catégorie</th>
                          <th className="p-3">Statut</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {articles.slice(0, 8).map(art => {
                          const st = ARTICLE_STATUS_BADGE[art.status];
                          return (
                            <tr key={art.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                              <td className="p-3 max-w-[230px]">
                                <div className="font-bold text-slate-900 dark:text-slate-100 line-clamp-1">
                                  {art.title}
                                </div>
                                {art.is_premium && (
                                  <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                    Premium
                                  </span>
                                )}
                              </td>
                              <td className="p-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                {art.author?.trim() || '—'}
                              </td>
                              <td className="p-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                {art.category}
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${st.classes}`}>
                                  {st.label}
                                </span>
                              </td>
                              <td className="p-3 text-right whitespace-nowrap space-x-1.5">
                                {art.status !== 'published' && (
                                  <button
                                    type="button"
                                    onClick={() => changeArticleStatus(art.id, 'published')}
                                    className="px-2 py-1 rounded bg-[#277898] hover:bg-[#1e5f78] text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    Publier
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openEditArticleModal(art)}
                                  className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold cursor-pointer"
                                >
                                  Modifier
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    askConfirm(
                                      'Supprimer cet article ?',
                                      `Confirmez-vous la suppression définitive de « ${art.title} » ?`,
                                      () => {
                                        deleteArticle(art.id);
                                        setConfirmState(s => ({ ...s, open: false }));
                                      }
                                    )
                                  }
                                  className="px-2 py-1 rounded bg-red-50 dark:bg-red-950/50 hover:bg-red-100 text-red-600 dark:text-red-400 text-[10px] font-bold cursor-pointer"
                                >
                                  Supprimer
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Colonne droite : Activité récente + Commentaires récents à modérer (4 cols) */}
                <div className="xl:col-span-4 space-y-4 sm:space-y-6">
                  {/* Activité récente de l'équipe */}
                  <div className="bg-white dark:bg-[#121722] rounded-none sm:rounded-sm border-y sm:border border-black/10 dark:border-white/10 p-4 space-y-3">
                    <h3 className="font-serif text-base font-bold text-[#111315] dark:text-[#f4f2ed] border-b border-black/10 dark:border-white/10 pb-2">
                      Activité récente de l’équipe
                    </h3>
                    <div className="space-y-3">
                      {activities.slice(0, 5).map(act => (
                        <div key={act.id} className="flex items-start gap-2.5 text-xs">
                          <div className="w-7 h-7 rounded-full bg-[#277898]/15 text-[#277898] dark:text-[#5cc2e6] flex items-center justify-center font-bold text-[10px] shrink-0">
                            {act.actor.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[#2c313a] dark:text-[#d0d5df] leading-snug">
                              <strong className="text-[#111315] dark:text-[#f4f2ed]">{act.actor}</strong> {act.action}{' '}
                              <span className="font-semibold text-[#277898] dark:text-[#5cc2e6]">« {act.target} »</span>
                            </p>
                            <span className="text-[10px] text-[#6e7480] dark:text-[#8b93a2]">{act.timestamp}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Commentaires récents à modérer */}
                  <div className="bg-white dark:bg-[#121722] rounded-none sm:rounded-sm border-y sm:border border-black/10 dark:border-white/10 p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-2">
                      <h3 className="font-serif text-base font-bold text-[#111315] dark:text-[#f4f2ed]">
                        Commentaires à modérer
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleSelectTab('comments')}
                        className="text-[11px] font-bold text-[#277898] dark:text-[#5cc2e6] hover:underline cursor-pointer"
                      >
                        Voir tout
                      </button>
                    </div>

                    {comments.filter(c => c.status === 'pending').length === 0 ? (
                      <p className="text-xs text-[#525866] dark:text-[#9ea7b8] py-3 text-center">
                        Aucun commentaire en attente de modération.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {comments
                          .filter(c => c.status === 'pending')
                          .slice(0, 3)
                          .map(c => (
                            <div
                              key={c.id}
                              className="p-3 rounded-sm bg-[#faf9f6] dark:bg-[#0b0e14] border border-black/10 dark:border-white/10 space-y-2 text-xs"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-[#111315] dark:text-[#f4f2ed]">{c.author}</span>
                                <span className="text-[10px] text-[#6e7480] dark:text-[#8b93a2]">{c.date}</span>
                              </div>
                              <p className="text-[#525866] dark:text-[#b6becb] line-clamp-2">{c.text}</p>
                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => moderateComment(c.id, 'approved')}
                                  className="px-2.5 py-1 rounded-sm bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer"
                                >
                                  Approuver
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moderateComment(c.id, 'rejected')}
                                  className="px-2.5 py-1 rounded-sm bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold cursor-pointer"
                                >
                                  Rejeter
                                </button>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 2. GESTION DES ARTICLES                                        */}
          {/* ============================================================== */}
          {activeTab === 'articles' && (
            <div className="space-y-4">
              <div className="px-3 sm:px-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="font-serif text-2xl font-bold text-[#111315] dark:text-[#f4f2ed]">
                    Gestion des articles ({filteredArticles.length})
                  </h1>
                  <p className="text-xs text-[#525866] dark:text-[#9ea7b8]">
                    Création, édition, workflow de relecture et contrôle d’accès gratuit / premium.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openNewArticleModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#277898] hover:bg-[#1e5f78] text-white text-xs font-bold uppercase tracking-wider cursor-pointer self-start"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nouvel article</span>
                </button>
              </div>

              {/* Filtres */}
              <div className="p-3 rounded-none sm:rounded-sm bg-white dark:bg-[#121722] border-y sm:border border-black/10 dark:border-white/10 flex flex-wrap gap-2.5 items-center text-xs">
                <select
                  value={articleStatusFilter}
                  onChange={e => setArticleStatusFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-sm border border-black/15 dark:border-white/15 bg-[#faf9f6] dark:bg-[#0b0e14] text-[#111315] dark:text-[#f4f2ed] font-semibold"
                >
                  <option value="all">Tous les statuts</option>
                  <option value="published">Publié</option>
                  <option value="pending_review">En attente de relecture</option>
                  <option value="draft">Brouillon</option>
                  <option value="unpublished">Dépublié</option>
                </select>

                <select
                  value={articleCatFilter}
                  onChange={e => setArticleCatFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-sm border border-black/15 dark:border-white/15 bg-[#faf9f6] dark:bg-[#0b0e14] text-[#111315] dark:text-[#f4f2ed] font-semibold"
                >
                  <option value="all">Toutes les catégories</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>

                <select
                  value={articlePremiumFilter}
                  onChange={e => setArticlePremiumFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-sm border border-black/15 dark:border-white/15 bg-[#faf9f6] dark:bg-[#0b0e14] text-[#111315] dark:text-[#f4f2ed] font-semibold"
                >
                  <option value="all">Gratuit & Premium</option>
                  <option value="premium">Premium uniquement</option>
                  <option value="free">Gratuit uniquement</option>
                </select>
              </div>

              {/* Tableau */}
              <div className="bg-white dark:bg-[#121722] rounded-none sm:rounded-sm border-y sm:border border-black/10 dark:border-white/10 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#f3f1ec] dark:bg-[#171d2a] border-b border-black/10 dark:border-white/10 text-[#525866] dark:text-[#9ea7b8] font-bold text-[10px] uppercase tracking-wider">
                      <tr>
                        <th className="p-3">Article</th>
                        <th className="p-3">Catégorie</th>
                        <th className="p-3">Auteur</th>
                        <th className="p-3">Accès</th>
                        <th className="p-3">Statut</th>
                        <th className="p-3">Lectures</th>
                        <th className="p-3 text-right">Actions & Workflow</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredArticles.map(art => {
                        const st = ARTICLE_STATUS_BADGE[art.status];
                        return (
                          <tr key={art.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                            <td className="p-3 max-w-xs">
                              <div className="font-bold text-slate-900 dark:text-white line-clamp-1">{art.title}</div>
                              <div className="text-[11px] text-slate-400 line-clamp-1">{formatDateFr(art.published_at)}</div>
                            </td>
                            <td className="p-3 font-semibold text-slate-700 dark:text-slate-300">{art.category}</td>
                            <td className="p-3 text-slate-600 dark:text-slate-300">{art.author?.trim() || '—'}</td>
                            <td className="p-3">
                              <button
                                type="button"
                                onClick={() => updateArticle(art.id, { is_premium: !art.is_premium })}
                                className={`px-2 py-0.5 rounded text-[10px] font-black uppercase cursor-pointer ${
                                  art.is_premium
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                                }`}
                                title="Basculer Gratuit / Premium"
                              >
                                {art.is_premium ? 'Premium' : 'Gratuit'}
                              </button>
                            </td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${st.classes}`}>
                                {st.label}
                              </span>
                            </td>
                            <td className="p-3 font-bold tabular-nums text-slate-800 dark:text-slate-200">
                              {art.views.toLocaleString('fr-FR')}
                            </td>
                            <td className="p-3 text-right whitespace-nowrap space-x-1">
                              {art.status !== 'published' ? (
                                <button
                                  type="button"
                                  onClick={() => changeArticleStatus(art.id, 'published')}
                                  className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer"
                                >
                                  Publier
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => changeArticleStatus(art.id, 'unpublished')}
                                  className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold cursor-pointer"
                                >
                                  Dépublier
                                </button>
                              )}
                              {art.status !== 'pending_review' && (
                                <button
                                  type="button"
                                  onClick={() => changeArticleStatus(art.id, 'pending_review')}
                                  className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-[10px] font-bold cursor-pointer"
                                  title="Envoyer en relecture"
                                >
                                  Relecture
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onSelectArticle(art.id)}
                                className="p-1.5 rounded text-slate-500 hover:text-[#277898] cursor-pointer"
                                title="Prévisualiser"
                              >
                                <Eye className="w-4 h-4 inline" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditArticleModal(art)}
                                className="p-1.5 rounded text-slate-500 hover:text-[#277898] cursor-pointer"
                                title="Modifier"
                              >
                                <Edit className="w-4 h-4 inline" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  askConfirm(
                                    'Supprimer cet article ?',
                                    `Voulez-vous vraiment supprimer « ${art.title} » ?`,
                                    () => {
                                      deleteArticle(art.id);
                                      setConfirmState(s => ({ ...s, open: false }));
                                    }
                                  )
                                }
                                className="p-1.5 rounded text-slate-400 hover:text-red-600 cursor-pointer"
                                title="Supprimer"
                              >
                                <Trash2 className="w-4 h-4 inline" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 3. CATÉGORIES                                                  */}
          {/* ============================================================== */}
          {activeTab === 'categories' && (
            <div className="space-y-4">
              <div className="px-3 sm:px-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="font-serif text-2xl font-bold text-[#111315] dark:text-[#f4f2ed]">
                    Catégories & Rubriques ({categories.length})
                  </h1>
                  <p className="text-xs text-[#525866] dark:text-[#9ea7b8]">
                    Chaque compteur est calculé dynamiquement à partir des articles existants.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCat(null);
                    setCatForm({ name: '', color: '#277898', description: '' });
                    setCatModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#277898] hover:bg-[#1e5f78] text-white text-xs font-bold uppercase tracking-wider cursor-pointer self-start"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nouvelle catégorie</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
                {categories.map(cat => {
                  const artCount = articles.filter(
                    a => a.category.toLowerCase() === cat.name.toLowerCase()
                  ).length;
                  return (
                    <div
                      key={cat.id}
                      className="p-4 rounded-none sm:rounded-sm bg-white dark:bg-[#121722] border-y sm:border border-black/10 dark:border-white/10 flex flex-col justify-between space-y-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span
                            className="px-2.5 py-0.5 rounded-sm text-white text-[10px] font-bold uppercase tracking-wider"
                            style={{ backgroundColor: cat.color }}
                          >
                            {cat.name}
                          </span>
                          <span className="text-xs font-mono font-bold tabular-nums text-[#2c313a] dark:text-[#d0d5df]">
                            {artCount} article{artCount > 1 ? 's' : ''}
                          </span>
                        </div>
                        <p className="text-xs text-[#525866] dark:text-[#b6becb]">{cat.description}</p>
                        <span className="text-[10px] font-mono text-[#6e7480] dark:text-[#8b93a2] block">/{cat.slug}</span>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-black/10 dark:border-white/10">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCat(cat);
                            setCatForm({ name: cat.name, color: cat.color, description: cat.description });
                            setCatModalOpen(true);
                          }}
                          className="px-2.5 py-1 rounded-sm bg-[#f3f1ec] dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-[#111315] dark:text-[#f4f2ed] text-xs font-bold cursor-pointer"
                        >
                          Modifier
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            askConfirm(
                              'Supprimer cette catégorie ?',
                              `Confirmez-vous la suppression de la catégorie « ${cat.name} » ?`,
                              () => {
                                deleteCategory(cat.id);
                                setConfirmState(s => ({ ...s, open: false }));
                              }
                            )
                          }
                          className="px-2.5 py-1 rounded-sm bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 text-xs font-bold cursor-pointer"
                        >
                          Supprimer
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 4. MÉDIAS                                                      */}
          {/* ============================================================== */}
          {activeTab === 'media' && (
            <div className="space-y-4">
              <div className="px-3 sm:px-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="font-serif text-2xl font-bold text-[#111315] dark:text-[#f4f2ed]">
                    Médiathèque ({media.length})
                  </h1>
                  <p className="text-xs text-[#525866] dark:text-[#9ea7b8]">
                    Images et vidéos réutilisables directement lors de la rédaction d’articles.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={mediaFilter}
                    onChange={e => setMediaFilter(e.target.value as 'all' | 'image' | 'video')}
                    className="px-3 py-2 rounded-sm border border-black/15 dark:border-white/15 bg-white dark:bg-[#121722] text-xs font-semibold text-[#111315] dark:text-[#f4f2ed]"
                  >
                    <option value="all">Tous les types</option>
                    <option value="image">Images</option>
                    <option value="video">Vidéos</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setMediaForm({ title: '', url: '', type: 'image' });
                      setMediaModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#277898] hover:bg-[#1e5f78] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Ajouter un média</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
                {media
                  .filter(m => mediaFilter === 'all' || m.type === mediaFilter)
                  .map(m => (
                    <div
                      key={m.id}
                      className="rounded-none sm:rounded-sm bg-white dark:bg-[#121722] border-y sm:border border-black/10 dark:border-white/10 overflow-hidden flex flex-col justify-between"
                    >
                      <div className="aspect-[16/9] bg-[#f3f1ec] dark:bg-[#171d2a] relative overflow-hidden flex items-center justify-center">
                        {m.type === 'image' ? (
                          <img src={m.url} alt={m.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="text-center p-4 space-y-1">
                            <span className="px-2 py-0.5 rounded-sm bg-red-600 text-white text-[10px] font-bold uppercase">
                              Vidéo YouTube
                            </span>
                            <p className="text-xs font-bold text-[#2c313a] dark:text-[#d0d5df] line-clamp-2">
                              {m.url}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="p-3 space-y-2">
                        <div className="font-bold text-xs text-[#111315] dark:text-[#f4f2ed] line-clamp-1">{m.title}</div>
                        <div className="text-[10px] text-[#6e7480] dark:text-[#8b93a2] truncate">Ajouté par {m.addedBy}</div>
                        <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(m.url);
                              addToast('URL du média copiée !', 'info');
                            }}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#277898] dark:text-[#5cc2e6] hover:underline cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copier URL</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              askConfirm(
                                'Supprimer ce média ?',
                                `Supprimer « ${m.title} » de la médiathèque ?`,
                                () => {
                                  deleteMedia(m.id);
                                  setConfirmState(s => ({ ...s, open: false }));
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
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* KIOSQUE PDF (ÉDITIONS DU JOURNAL — RÉDACTEURS & ADMINS)        */}
          {/* ============================================================== */}
          {activeTab === 'kiosque' && (
            <AdminKiosquePanel
              onAskConfirm={askConfirm}
              onCloseConfirm={() => setConfirmState(s => ({ ...s, open: false }))}
            />
          )}

          {/* ============================================================== */}
          {/* VIDÉOS YOUTUBE RESISTE (FLUX AUTO + AJOUT RÉDACTION)           */}
          {/* ============================================================== */}
          {activeTab === 'videos' && (
            <AdminResisteVideosPanel
              onAskConfirm={askConfirm}
              onCloseConfirm={() => setConfirmState(s => ({ ...s, open: false }))}
            />
          )}

          {/* ============================================================== */}
          {/* 5. JOURNALISTES / ÉQUIPE                                       */}
          {/* ============================================================== */}
          {activeTab === 'journalists' && (
            <div className="space-y-4">
              <div className="px-3 sm:px-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="font-serif text-2xl font-bold text-[#111315] dark:text-[#f4f2ed]">
                    Journalistes & Rédacteurs ({journalists.length})
                  </h1>
                  <p className="text-xs text-[#525866] dark:text-[#9ea7b8]">
                    Gérez les signatures de la rédaction et suivez leur nombre d’articles.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingJournalist(null);
                    setJForm({
                      name: '',
                      role: 'Journaliste Rédacteur',
                      email: '',
                      bio: '',
                      avatar: '/assets/aistudio/CRRRR2__1__ed472774.png',
                      active: true
                    });
                    setJournalistModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#277898] hover:bg-[#1e5f78] text-white text-xs font-bold uppercase tracking-wider cursor-pointer self-start"
                >
                  <Plus className="w-4 h-4" />
                  <span>Ajouter un journaliste</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-4">
                {journalists.map(j => {
                  const jCount = articles.filter(
                    a => a.author.toLowerCase() === j.name.toLowerCase()
                  ).length;
                  return (
                    <div
                      key={j.id}
                      className="p-4 rounded-none sm:rounded-sm bg-white dark:bg-[#121722] border-y sm:border border-black/10 dark:border-white/10 flex items-start justify-between gap-4"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <img
                          src={j.avatar}
                          alt={j.name}
                          className="w-12 h-12 rounded-full object-cover border border-black/15 dark:border-white/15 shrink-0"
                        />
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-serif text-base font-bold text-[#111315] dark:text-[#f4f2ed]">{j.name}</h3>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                j.active
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              {j.active ? 'Actif' : 'Inactif'}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-[#277898] dark:text-cyan-300">{j.role}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{j.email}</div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{j.bio}</p>
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200 pt-1 tabular-nums">
                            {jCount} article{jCount > 1 ? 's' : ''} associé{jCount > 1 ? 's' : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleJournalistActive(j.id)}
                          className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
                        >
                          {j.active ? 'Désactiver' : 'Activer'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingJournalist(j);
                            setJForm({
                              name: j.name,
                              role: j.role,
                              email: j.email,
                              bio: j.bio,
                              avatar: j.avatar,
                              active: j.active
                            });
                            setJournalistModalOpen(true);
                          }}
                          className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
                        >
                          Modifier
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            askConfirm(
                              'Supprimer ce journaliste ?',
                              `Retirer ${j.name} de l’équipe rédactionnelle ?`,
                              () => {
                                deleteJournalist(j.id);
                                setConfirmState(s => ({ ...s, open: false }));
                              }
                            )
                          }
                          className="px-2.5 py-1 rounded bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 text-[11px] font-bold cursor-pointer"
                        >
                          Supprimer
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 6. MODÉRATION DES COMMENTAIRES                                 */}
          {/* ============================================================== */}
          {activeTab === 'comments' && (
            <div className="space-y-4">
              <div className="px-3 sm:px-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="font-serif text-2xl font-bold text-[#111315] dark:text-[#f4f2ed]">
                    Modération des commentaires ({comments.length})
                  </h1>
                  <p className="text-xs text-[#525866] dark:text-[#9ea7b8]">
                    Les commentaires approuvés s’affichent immédiatement sur les pages articles publiques.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 text-xs">
                  {(
                    [
                      { id: 'pending', label: `En attente (${comments.filter(c => c.status === 'pending').length})` },
                      { id: 'approved', label: `Approuvés (${comments.filter(c => c.status === 'approved').length})` },
                      { id: 'rejected', label: `Rejetés (${comments.filter(c => c.status === 'rejected').length})` },
                      { id: 'all', label: 'Tous' }
                    ] as const
                  ).map(t => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setCommentTab(t.id)}
                      className={`px-3 py-1.5 rounded-sm font-bold cursor-pointer transition ${
                        commentTab === t.id
                          ? 'bg-[#277898] text-white'
                          : 'bg-white dark:bg-[#121722] border border-black/15 dark:border-white/15 text-[#2c313a] dark:text-[#d0d5df]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredComments.length === 0 ? (
                <div className="p-8 text-center rounded-none sm:rounded-sm bg-white dark:bg-[#121722] border-y sm:border border-black/10 dark:border-white/10 text-xs text-[#525866] dark:text-[#9ea7b8]">
                  Aucun commentaire dans cette catégorie.
                </div>
              ) : (
                <div className="space-y-2.5 sm:space-y-3">
                  {filteredComments.map(c => (
                    <div
                      key={c.id}
                      className="p-4 rounded-none sm:rounded-sm bg-white dark:bg-[#121722] border-y sm:border border-black/10 dark:border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-xs text-[#111315] dark:text-[#f4f2ed]">{c.author}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              c.status === 'approved'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : c.status === 'rejected'
                                ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {c.status === 'approved' ? 'Approuvé' : c.status === 'rejected' ? 'Rejeté' : 'En attente'}
                          </span>
                          <span className="text-[11px] text-[#6e7480] dark:text-[#8b93a2]">{c.date}</span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#2c313a] dark:text-[#d0d5df]">{c.text}</p>
                        <button
                          type="button"
                          onClick={() => onSelectArticle(c.articleId)}
                          className="text-[11px] font-semibold text-[#277898] dark:text-[#5cc2e6] hover:underline cursor-pointer"
                        >
                          Article : {c.articleTitle}
                        </button>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {c.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => moderateComment(c.id, 'approved')}
                            className="px-3 py-1.5 rounded-sm bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                          >
                            Approuver
                          </button>
                        )}
                        {c.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => moderateComment(c.id, 'rejected')}
                            className="px-3 py-1.5 rounded-sm bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
                          >
                            Rejeter
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            askConfirm(
                              'Supprimer ce commentaire ?',
                              `Supprimer définitivement le commentaire de ${c.author} ?`,
                              () => {
                                deleteComment(c.id);
                                setConfirmState(s => ({ ...s, open: false }));
                              }
                            )
                          }
                          className="p-2 rounded-sm bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 cursor-pointer"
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
          )}

          {/* ============================================================== */}
          {/* 7. ÉQUIPE, ABONNÉS & LECTEURS (ADMIN UNIQUEMENT)               */}
          {/* ============================================================== */}
          {activeTab === 'subscribers' && isAdmin && (
            <div className="space-y-4">
              <div className="px-3 sm:px-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="font-serif text-2xl font-bold text-[#111315] dark:text-[#f4f2ed]">
                    Équipe, Abonnés & Lecteurs ({filteredAccounts.length})
                  </h1>
                  <p className="text-xs text-[#525866] dark:text-[#9ea7b8]">
                    {staffCount} membre(s) d’équipe (Administrateurs & Rédacteurs) · {readers.length} lecteur(s) inscrits.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filtrer par rôle"
                    value={roleFilter}
                    onChange={e => setRoleFilter(e.target.value as 'all' | 'staff' | 'lecteur')}
                    className="px-3 py-2 rounded-sm border border-black/15 dark:border-white/15 bg-white dark:bg-[#121722] text-xs font-semibold text-[#111315] dark:text-[#f4f2ed]"
                  >
                    <option value="all">Tous les comptes</option>
                    <option value="staff">Équipe (Admins & Rédacteurs)</option>
                    <option value="lecteur">Lecteurs uniquement</option>
                  </select>

                  <select
                    aria-label="Filtrer par statut d'abonnement"
                    value={subFilter}
                    onChange={e => setSubFilter(e.target.value as 'all' | SubscriptionStatus)}
                    className="px-3 py-2 rounded-sm border border-black/15 dark:border-white/15 bg-white dark:bg-[#121722] text-xs font-semibold text-[#111315] dark:text-[#f4f2ed]"
                  >
                    <option value="all">Tous les abonnements</option>
                    <option value="active">Actif</option>
                    <option value="none">Non abonné</option>
                    <option value="expired">Expiré</option>
                    <option value="pending">En attente</option>
                  </select>
                </div>
              </div>

              <div className="mx-3 sm:mx-0 p-3.5 bg-[#f3f1ec] dark:bg-[#171d2a] border border-[#277898]/30 border-l-4 border-l-[#277898] text-xs text-[#2c313a] dark:text-[#d0d5df] leading-relaxed">
                <strong className="text-[#111315] dark:text-white">
                  Comment ajouter un Administrateur ou un Rédacteur :
                </strong>{' '}
                demandez-lui d’abord de créer son compte sur <em>letemps.ci</em> (via Google ou E-mail vérifié), puis sélectionnez son rôle en 1 clic dans la colonne <strong>Rôle</strong> ci-dessous. Le rôle <strong>Rédacteur</strong> donne accès uniquement aux articles, catégories, médias et commentaires.
              </div>

              <div className="bg-white dark:bg-[#121722] rounded-none sm:rounded-sm border-y sm:border border-black/10 dark:border-white/10 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#f3f1ec] dark:bg-[#171d2a] border-b border-black/10 dark:border-white/10 text-[#525866] dark:text-[#9ea7b8] font-bold text-[10px] uppercase tracking-wider">
                      <tr>
                        <th className="p-3">Compte</th>
                        <th className="p-3">Rôle</th>
                        <th className="p-3">Offre</th>
                        <th className="p-3">Paiement</th>
                        <th className="p-3">Validité</th>
                        <th className="p-3">Tx</th>
                        <th className="p-3">Abonnement</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                      {filteredAccounts.map(u => {
                        const txCount = transactions.filter(t => t.userId === u.id).length;
                        const isOwner = isOwnerAdminEmail(u.email);
                        return (
                          <tr key={u.id} className="hover:bg-[#faf9f6] dark:hover:bg-white/[0.03]">
                            <td className="p-3">
                              <div className="font-bold text-[#111315] dark:text-[#f4f2ed] flex items-center gap-1.5">
                                <span>{u.name}</span>
                                {isOwner && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-xs bg-[#277898]/15 text-[#277898] dark:text-[#5cc2e6] text-[9px] font-bold uppercase tracking-wider">
                                    <Lock className="w-2.5 h-2.5" />
                                    Propriétaire
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[#6e7480] dark:text-[#8b93a2]">{u.email}</div>
                            </td>
                            <td className="p-3">
                              <select
                                aria-label={`Rôle de ${u.email}`}
                                value={u.role}
                                disabled={isOwner || updatingRoleId === u.id}
                                onChange={async e => {
                                  const nextRole = e.target.value as Exclude<UserRole, 'visiteur'>;
                                  setUpdatingRoleId(u.id);
                                  await updateUserRole(u.id, nextRole);
                                  setUpdatingRoleId(null);
                                }}
                                className={`px-2.5 py-1.5 rounded-sm border text-xs font-bold ${
                                  u.role === 'administrateur'
                                    ? 'border-[#277898] bg-[#277898]/10 text-[#277898] dark:text-[#5cc2e6]'
                                    : u.role === 'redacteur'
                                    ? 'border-amber-500/50 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                                    : 'border-black/15 dark:border-white/15 bg-[#faf9f6] dark:bg-[#0b0e14] text-[#111315] dark:text-[#f4f2ed]'
                                } ${isOwner ? 'opacity-75 cursor-not-allowed' : 'cursor-pointer'}`}
                              >
                                <option value="lecteur">Lecteur</option>
                                <option value="redacteur">Rédacteur</option>
                                <option value="administrateur">Administrateur</option>
                              </select>
                            </td>
                            <td className="p-3 font-semibold text-[#2c313a] dark:text-[#d0d5df]">
                              {u.planName || '—'}
                            </td>
                            <td className="p-3 text-[#525866] dark:text-[#b6becb]">{u.paymentMethod || '—'}</td>
                            <td className="p-3 text-[11px] text-[#525866] dark:text-[#9ea7b8]">
                              {u.endDate ? `Jusqu’au ${formatDateFr(u.endDate)}` : '—'}
                            </td>
                            <td className="p-3 font-mono font-bold tabular-nums text-[#111315] dark:text-[#f4f2ed]">
                              {txCount}
                            </td>
                            <td className="p-3">
                              <select
                                aria-label={`Statut de ${u.email}`}
                                value={u.subscriptionStatus}
                                onChange={e =>
                                  updateSubscriberStatus(u.id, e.target.value as SubscriptionStatus)
                                }
                                className="px-2.5 py-1.5 rounded-sm border border-black/15 dark:border-white/15 bg-[#faf9f6] dark:bg-[#0b0e14] text-[#111315] dark:text-[#f4f2ed] text-xs font-bold cursor-pointer"
                              >
                                <option value="none">Non abonné</option>
                                <option value="active">Actif</option>
                                <option value="expired">Expiré</option>
                                <option value="pending">En attente</option>
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 8. OFFRES D'ABONNEMENT                                         */}
          {/* ============================================================== */}
          {activeTab === 'offers' && (
            <div className="space-y-4">
              <div className="px-3 sm:px-0">
                <h1 className="font-serif text-2xl font-bold text-[#111315] dark:text-[#f4f2ed]">
                  Offres d’abonnement ({offers.length})
                </h1>
                <p className="text-xs text-[#525866] dark:text-[#9ea7b8]">
                  Tarifs officiels conservés (1 200 / 4 000 / 10 000 FCFA). Toute modification est immédiatement visible sur la page Abonnement.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-4">
                {offers.map(o => (
                  <div
                    key={o.id}
                    className="p-4 sm:p-5 rounded-none sm:rounded-sm bg-white dark:bg-[#121722] border-y sm:border border-black/10 dark:border-white/10 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#277898] dark:text-[#5cc2e6]">
                          {o.badge || o.level}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            o.active
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-black/10 text-[#525866] dark:bg-white/10 dark:text-[#9ea7b8]'
                          }`}
                        >
                          {o.active ? 'Visible' : 'Masquée'}
                        </span>
                      </div>
                      <h3 className="font-serif text-xl font-bold text-[#111315] dark:text-[#f4f2ed]">{o.name}</h3>
                      <div className="font-serif text-2xl font-bold text-[#277898] dark:text-[#5cc2e6] tabular-nums">
                        {o.priceFormatted} {o.currency}
                      </div>
                      <p className="text-xs text-[#525866] dark:text-[#b6becb]">{o.description}</p>
                      <ul className="text-[11px] text-[#525866] dark:text-[#9ea7b8] space-y-1 pt-2 border-t border-black/10 dark:border-white/10">
                        {o.features.map((f, i) => (
                          <li key={i}>• {f}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingOffer(o);
                          setOfferForm({
                            name: o.name,
                            description: o.description,
                            badge: o.badge || '',
                            popular: Boolean(o.popular),
                            active: o.active,
                            featuresText: o.features.join('\n')
                          });
                        }}
                        className="flex-1 py-2 rounded-sm bg-[#277898] hover:bg-[#1e5f78] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                      >
                        Modifier l’offre
                      </button>
                      <button
                        type="button"
                        onClick={() => updateOffer(o.id, { active: !o.active })}
                        className="px-3 py-2 rounded-sm border border-black/15 dark:border-white/15 text-xs font-bold text-[#111315] dark:text-[#f4f2ed] cursor-pointer"
                      >
                        {o.active ? 'Masquer' : 'Activer'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 9. TRANSACTIONS                                                */}
          {/* ============================================================== */}
          {activeTab === 'transactions' && (
            <div className="space-y-4">
              <div className="px-3 sm:px-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="font-serif text-2xl font-bold text-[#111315] dark:text-[#f4f2ed]">
                    Journal des transactions ({filteredTransactions.length})
                  </h1>
                  <p className="text-xs text-[#525866] dark:text-[#9ea7b8]">
                    Revenus simulés validés :{' '}
                    <strong className="text-[#277898] dark:text-[#5cc2e6] tabular-nums">
                      {formatPriceFcfa(stats.simulatedRevenue)}
                    </strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  <select
                    value={txStatusFilter}
                    onChange={e => setTxStatusFilter(e.target.value as 'all' | 'succeeded' | 'failed')}
                    className="px-3 py-1.5 rounded-sm border border-black/15 dark:border-white/15 bg-white dark:bg-[#121722] font-semibold text-[#111315] dark:text-[#f4f2ed]"
                  >
                    <option value="all">Tous les statuts</option>
                    <option value="succeeded">Réussi</option>
                    <option value="failed">Échoué</option>
                  </select>
                  <select
                    value={txProviderFilter}
                    onChange={e => setTxProviderFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-sm border border-black/15 dark:border-white/15 bg-white dark:bg-[#121722] font-semibold text-[#111315] dark:text-[#f4f2ed]"
                  >
                    <option value="all">Tous les opérateurs</option>
                    <option value="Wave">Wave</option>
                    <option value="Orange Money">Orange Money</option>
                    <option value="MTN Mobile Money">MTN Mobile Money</option>
                    <option value="PayPal">PayPal (EUR)</option>
                    <option value="Apple Pay">Apple Pay (EUR)</option>
                    <option value="Carte bancaire">Carte bancaire (EUR)</option>
                  </select>
                </div>
              </div>

              <div className="bg-white dark:bg-[#121722] rounded-none sm:rounded-sm border-y sm:border border-black/10 dark:border-white/10 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#f3f1ec] dark:bg-[#171d2a] border-b border-black/10 dark:border-white/10 text-[#525866] dark:text-[#9ea7b8] font-bold text-[10px] uppercase tracking-wider">
                      <tr>
                        <th className="p-3">Référence</th>
                        <th className="p-3">Abonné</th>
                        <th className="p-3">Offre</th>
                        <th className="p-3">Opérateur</th>
                        <th className="p-3">Date</th>
                        <th className="p-3">Montant</th>
                        <th className="p-3">Statut</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                      {filteredTransactions.map(tx => (
                        <tr key={tx.id} className="hover:bg-[#faf9f6] dark:hover:bg-white/[0.03]">
                          <td className="p-3 font-mono font-bold text-[#111315] dark:text-[#f4f2ed]">{tx.reference}</td>
                          <td className="p-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-[#111315] dark:text-[#f4f2ed]">{tx.userName}</span>
                              {tx.accessType === 'guest' && (
                                <span className="px-1.5 py-0.5 rounded-sm bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[9px] font-bold uppercase">
                                  Invité
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#6e7480] dark:text-[#8b93a2]">{tx.phone}</div>
                          </td>
                          <td className="p-3 text-[#2c313a] dark:text-[#d0d5df]">{tx.offerName}</td>
                          <td className="p-3 font-semibold text-[#2c313a] dark:text-[#d0d5df]">{tx.provider}</td>
                          <td className="p-3 text-[#525866] dark:text-[#9ea7b8]">{formatDateTimeFr(tx.date)}</td>
                          <td className="p-3 font-mono font-bold tabular-nums text-[#111315] dark:text-[#f4f2ed]">
                            <div>{formatAmountWithCurrency(tx.amount, tx.currency)}</div>
                            {tx.currency === 'EUR' && tx.amountFcfa ? (
                              <div className="text-[10px] font-normal text-[#6e7480] dark:text-[#8b93a2]">
                                ~ {formatPriceFcfa(tx.amountFcfa)}
                              </div>
                            ) : null}
                          </td>
                          <td className="p-3">
                            {tx.status === 'succeeded' ? (
                              <span className="px-2 py-0.5 rounded-sm bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold uppercase">
                                Réussi
                              </span>
                            ) : (
                              <div>
                                <span className="px-2 py-0.5 rounded-sm bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 text-[10px] font-bold uppercase">
                                  Échoué
                                </span>
                                {tx.failureReason && (
                                  <div className="text-[10px] text-red-500 mt-0.5">{tx.failureReason}</div>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* ONGLET : MESSAGES CONTACT                                      */}
          {/* ============================================================== */}
          {activeTab === 'contact' && (
            <div className="space-y-4">
              <div className="px-3 sm:px-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="font-serif text-2xl font-bold text-[#111315] dark:text-[#f4f2ed]">
                    Messages Contact ({filteredContactMessages.length})
                  </h1>
                  <p className="text-xs text-[#525866] dark:text-[#9ea7b8]">
                    Messages reçus depuis la page Contact du journal (rédaction, abonnements, droits de réponse).
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'Tous' },
                      { id: 'new', label: `Nouveaux (${unreadContactCount})` },
                      { id: 'read', label: 'Lus' },
                      { id: 'archived', label: 'Archivés' }
                    ] as const
                  ).map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setContactFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-sm text-xs font-bold cursor-pointer transition ${
                        contactFilter === tab.id
                          ? 'bg-[#277898] text-white'
                          : 'bg-white dark:bg-[#121722] border border-black/10 dark:border-white/10 text-[#525866] dark:text-[#9ea7b8] hover:text-[#111315] dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredContactMessages.length === 0 ? (
                <div className="bg-white dark:bg-[#121722] border-y sm:border border-black/10 dark:border-white/10 rounded-none sm:rounded-sm p-8 text-center text-xs text-[#525866] dark:text-[#9ea7b8]">
                  Aucun message dans cette vue pour le moment.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredContactMessages.map(msg => (
                    <div
                      key={msg.id}
                      className="bg-white dark:bg-[#121722] border-y sm:border border-black/10 dark:border-white/10 rounded-none sm:rounded-sm p-4 space-y-2.5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-[#111315] dark:text-[#f4f2ed]">
                              {msg.name}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase ${
                                msg.status === 'new'
                                  ? 'bg-[#277898]/15 text-[#277898] dark:text-[#5cc2e6]'
                                  : msg.status === 'read'
                                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {msg.status === 'new'
                                ? 'Nouveau'
                                : msg.status === 'read'
                                ? 'Lu'
                                : 'Archivé'}
                            </span>
                            <span className="text-[11px] font-semibold text-[#277898] dark:text-[#5cc2e6]">
                              {msg.subject}
                            </span>
                          </div>
                          <div className="text-xs text-[#525866] dark:text-[#9ea7b8]">
                            Coordonnées : <strong className="text-[#111315] dark:text-[#f4f2ed]">{msg.contactInfo}</strong> · {formatDateTimeFr(msg.createdAt)}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {msg.status !== 'read' && (
                            <button
                              type="button"
                              onClick={() => void updateContactMessageStatus(msg.id, 'read')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              <span>Marquer lu</span>
                            </button>
                          )}
                          {msg.status !== 'archived' && (
                            <button
                              type="button"
                              onClick={() => void updateContactMessageStatus(msg.id, 'archived')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border border-black/15 dark:border-white/15 text-[#525866] dark:text-[#9ea7b8] hover:bg-[#f3f1ec] dark:hover:bg-white/5 text-[11px] font-bold cursor-pointer"
                            >
                              <Archive className="w-3 h-3" />
                              <span>Archiver</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                open: true,
                                title: 'Supprimer ce message ?',
                                message: `Le message de ${msg.name} sera supprimé définitivement.`,
                                onConfirm: () => {
                                  void deleteContactMessage(msg.id);
                                  setConfirmState(prev => ({ ...prev, open: false }));
                                }
                              })
                            }
                            className="p-1.5 rounded-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                            title="Supprimer le message"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-[#2c313a] dark:text-[#d0d5df] leading-relaxed whitespace-pre-line bg-[#faf9f6] dark:bg-[#0d111a] p-3 rounded-sm border border-black/[0.06] dark:border-white/[0.06]">
                        {msg.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* ONGLET : SYNCHRONISATION FACEBOOK                              */}
          {/* ============================================================== */}
          {activeTab === 'facebook' && (
            <FacebookSyncPanel onSelectArticle={onSelectArticle} />
          )}
        </div>
      </div>

      {/* ================================================================== */}
      {/* MODALE ARTICLE (CRÉATION / ÉDITION)                                */}
      {/* ================================================================== */}
      {articleModalOpen && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveArticle}
            className="bg-white dark:bg-[#121722] border border-black/15 dark:border-white/15 rounded-none sm:rounded-sm shadow-2xl max-w-2xl w-full p-4 sm:p-6 space-y-4 my-auto max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-3">
              <h2 className="font-serif text-lg font-bold text-[#111315] dark:text-[#f4f2ed]">
                {editingArticle ? 'Modifier l’article' : 'Rédiger un nouvel article'}
              </h2>
              <button
                type="button"
                onClick={() => setArticleModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Titre *</label>
                <input
                  type="text"
                  required
                  value={artForm.title}
                  onChange={e => setArtForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Catégorie</label>
                <select
                  value={artForm.category}
                  onChange={e => setArtForm(f => ({ ...f, category: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {categories.map(c => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Journaliste / Auteur</label>
                <select
                  value={artForm.author}
                  onChange={e => setArtForm(f => ({ ...f, author: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {journalists.map(j => (
                    <option key={j.id} value={j.name}>
                      {j.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Statut éditorial</label>
                <select
                  value={artForm.status}
                  onChange={e => setArtForm(f => ({ ...f, status: e.target.value as ArticleStatus }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="published">Publié</option>
                  <option value="pending_review">En attente de relecture</option>
                  <option value="draft">Brouillon</option>
                  <option value="unpublished">Dépublié</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Image depuis la médiathèque
                </label>
                <select
                  value={media.some(m => m.type === 'image' && m.url === artForm.image_url) ? artForm.image_url : ''}
                  onChange={e => setArtForm(f => ({ ...f, image_url: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="">
                    {artForm.image_url ? '— Image personnalisée / importée —' : '— Choisir dans la médiathèque —'}
                  </option>
                  {media
                    .filter(m => m.type === 'image')
                    .map(m => (
                      <option key={m.id} value={m.url}>
                        {m.title}
                      </option>
                    ))}
                </select>
              </div>

              {/* Importation d'image principale depuis l'appareil + aperçu / remplacement / suppression */}
              <div className="sm:col-span-2 space-y-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#277898]" />
                    <span>Image principale de l’article</span>
                  </label>

                  <input
                    ref={articleImageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadArticleImage}
                    className="hidden"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isUploadingArticleImage}
                      onClick={() => articleImageInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#277898] hover:bg-[#1e5f78] text-white text-[11px] font-extrabold transition cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {isUploadingArticleImage
                          ? 'Importation...'
                          : artForm.image_url
                          ? 'Remplacer l’image'
                          : 'Importer depuis l’appareil'}
                      </span>
                    </button>

                    {artForm.image_url && (
                      <button
                        type="button"
                        onClick={handleRemoveArticleImage}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-950/60 dark:hover:bg-red-900/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 text-[11px] font-bold transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Supprimer</span>
                      </button>
                    )}
                  </div>
                </div>

                {artForm.image_url ? (
                  <div className="relative rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-950 h-44 sm:h-52 flex items-center justify-center">
                    <img
                      src={artForm.image_url}
                      alt="Aperçu de l’article"
                      className="w-full h-full object-cover object-center"
                    />
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold">
                      Aperçu avant publication
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => articleImageInputRef.current?.click()}
                    className="w-full py-6 px-4 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-[#277898] dark:hover:border-[#277898] bg-white dark:bg-slate-900/60 flex flex-col items-center justify-center gap-1.5 text-slate-500 dark:text-slate-400 transition cursor-pointer"
                  >
                    <Upload className="w-6 h-6 text-[#277898]" />
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      Sélectionner une image depuis votre appareil
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Formats acceptés : JPG, PNG, WebP
                    </span>
                  </button>
                )}

                <div>
                  <label className="font-semibold text-[11px] text-slate-500 dark:text-slate-400 block mb-1">
                    Ou URL de l’image (optionnel)
                  </label>
                  <input
                    type="text"
                    value={artForm.image_url}
                    onChange={e => setArtForm(f => ({ ...f, image_url: e.target.value }))}
                    placeholder="https://... ou /assets/..."
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-[11px]"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Chapeau / Résumé *</label>
                <textarea
                  rows={2}
                  required
                  value={artForm.excerpt}
                  onChange={e => setArtForm(f => ({ ...f, excerpt: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Contenu complet *</label>
                <textarea
                  rows={5}
                  required
                  value={artForm.content}
                  onChange={e => setArtForm(f => ({ ...f, content: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={artForm.is_premium}
                  onChange={e => setArtForm(f => ({ ...f, is_premium: e.target.checked }))}
                  className="w-4 h-4 accent-[#277898]"
                />
                <span>Article Premium (Paywall)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={artForm.is_featured}
                  onChange={e => setArtForm(f => ({ ...f, is_featured: e.target.checked }))}
                  className="w-4 h-4 accent-[#277898]"
                />
                <span>Mettre À la Une</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setArticleModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#277898] hover:bg-[#1e5f78] text-white text-xs font-extrabold cursor-pointer"
              >
                {editingArticle ? 'Enregistrer' : 'Créer l’article'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODALE JOURNALISTE */}
      {journalistModalOpen && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <form
            onSubmit={e => {
              e.preventDefault();
              if (!jForm.name.trim() || !jForm.email.trim()) return;
              if (editingJournalist) {
                updateJournalist(editingJournalist.id, jForm);
              } else {
                addJournalist(jForm);
              }
              setJournalistModalOpen(false);
            }}
            className="bg-white dark:bg-[#121722] border border-black/15 dark:border-white/15 rounded-none sm:rounded-sm shadow-2xl max-w-md w-full p-4 sm:p-6 space-y-4 text-xs"
          >
            <h2 className="font-serif text-lg font-bold text-[#111315] dark:text-[#f4f2ed]">
              {editingJournalist ? 'Modifier le journaliste' : 'Ajouter un journaliste'}
            </h2>
            <div className="space-y-3">
              <div>
                <label className="font-bold block mb-1 text-slate-700 dark:text-slate-300">Nom complet *</label>
                <input
                  type="text"
                  required
                  value={jForm.name}
                  onChange={e => setJForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="font-bold block mb-1 text-slate-700 dark:text-slate-300">Fonction / Poste *</label>
                <input
                  type="text"
                  required
                  value={jForm.role}
                  onChange={e => setJForm(f => ({ ...f, role: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="font-bold block mb-1 text-slate-700 dark:text-slate-300">E-mail *</label>
                <input
                  type="email"
                  required
                  value={jForm.email}
                  onChange={e => setJForm(f => ({ ...f, email: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="font-bold block mb-1 text-slate-700 dark:text-slate-300">Biographie</label>
                <textarea
                  rows={2}
                  value={jForm.bio}
                  onChange={e => setJForm(f => ({ ...f, bio: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setJournalistModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#277898] text-white font-extrabold cursor-pointer"
              >
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODALE CATÉGORIE */}
      {catModalOpen && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <form
            onSubmit={e => {
              e.preventDefault();
              if (!catForm.name.trim()) return;
              if (editingCat) {
                updateCategory(editingCat.id, catForm);
              } else {
                addCategory(catForm);
              }
              setCatModalOpen(false);
            }}
            className="bg-white dark:bg-[#121722] border border-black/15 dark:border-white/15 rounded-none sm:rounded-sm shadow-2xl max-w-md w-full p-4 sm:p-6 space-y-4 text-xs"
          >
            <h2 className="font-serif text-lg font-bold text-[#111315] dark:text-[#f4f2ed]">
              {editingCat ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
            </h2>
            <div className="space-y-3">
              <div>
                <label className="font-bold block mb-1 text-slate-700 dark:text-slate-300">Nom *</label>
                <input
                  type="text"
                  required
                  value={catForm.name}
                  onChange={e => setCatForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="font-bold block mb-1 text-slate-700 dark:text-slate-300">Couleur</label>
                <input
                  type="color"
                  value={catForm.color}
                  onChange={e => setCatForm(f => ({ ...f, color: e.target.value }))}
                  className="w-16 h-9 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                />
              </div>
              <div>
                <label className="font-bold block mb-1 text-slate-700 dark:text-slate-300">Description</label>
                <textarea
                  rows={2}
                  value={catForm.description}
                  onChange={e => setCatForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#277898] text-white font-extrabold cursor-pointer"
              >
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODALE MÉDIA */}
      {mediaModalOpen && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <form
            onSubmit={e => {
              e.preventDefault();
              if (!mediaForm.title.trim() || !mediaForm.url.trim()) return;
              addMedia(mediaForm);
              setMediaModalOpen(false);
            }}
            className="bg-white dark:bg-[#121722] border border-black/15 dark:border-white/15 rounded-none sm:rounded-sm shadow-2xl max-w-md w-full p-4 sm:p-6 space-y-4 text-xs"
          >
            <h2 className="font-serif text-lg font-bold text-[#111315] dark:text-[#f4f2ed]">Ajouter un média</h2>
            <div className="space-y-3">
              <div>
                <label className="font-bold block mb-1 text-slate-700 dark:text-slate-300">Titre *</label>
                <input
                  type="text"
                  required
                  value={mediaForm.title}
                  onChange={e => setMediaForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="font-bold block mb-1 text-slate-700 dark:text-slate-300">Type</label>
                <select
                  value={mediaForm.type}
                  onChange={e => setMediaForm(f => ({ ...f, type: e.target.value as 'image' | 'video' }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="image">Image</option>
                  <option value="video">Vidéo YouTube</option>
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1 text-slate-700 dark:text-slate-300">URL *</label>
                <input
                  type="text"
                  required
                  value={mediaForm.url}
                  onChange={e => setMediaForm(f => ({ ...f, url: e.target.value }))}
                  placeholder="/assets/aistudio/... ou https://..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMediaModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#277898] text-white font-extrabold cursor-pointer"
              >
                Ajouter
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODALE OFFRE */}
      {editingOffer && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <form
            onSubmit={e => {
              e.preventDefault();
              updateOffer(editingOffer.id, {
                name: offerForm.name.trim(),
                description: offerForm.description.trim(),
                badge: offerForm.badge.trim() || undefined,
                popular: offerForm.popular,
                active: offerForm.active,
                features: offerForm.featuresText
                  .split('\n')
                  .map(s => s.trim())
                  .filter(Boolean)
              });
              setEditingOffer(null);
            }}
            className="bg-white dark:bg-[#121722] border border-black/15 dark:border-white/15 rounded-none sm:rounded-sm shadow-2xl max-w-md w-full p-4 sm:p-6 space-y-4 text-xs"
          >
            <h2 className="font-serif text-lg font-bold text-[#111315] dark:text-[#f4f2ed]">
              Modifier : {editingOffer.name} ({editingOffer.priceFormatted} {editingOffer.currency})
            </h2>
            <div className="space-y-3">
              <div>
                <label className="font-bold block mb-1 text-slate-700 dark:text-slate-300">Nom de l’offre</label>
                <input
                  type="text"
                  required
                  value={offerForm.name}
                  onChange={e => setOfferForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="font-bold block mb-1 text-slate-700 dark:text-slate-300">Badge</label>
                <input
                  type="text"
                  value={offerForm.badge}
                  onChange={e => setOfferForm(f => ({ ...f, badge: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="font-bold block mb-1 text-slate-700 dark:text-slate-300">Description</label>
                <textarea
                  rows={2}
                  value={offerForm.description}
                  onChange={e => setOfferForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="font-bold block mb-1 text-slate-700 dark:text-slate-300">
                  Avantages (1 par ligne)
                </label>
                <textarea
                  rows={4}
                  value={offerForm.featuresText}
                  onChange={e => setOfferForm(f => ({ ...f, featuresText: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingOffer(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#277898] text-white font-extrabold cursor-pointer"
              >
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel="Supprimer / Confirmer"
        variant="danger"
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState(s => ({ ...s, open: false }))}
      />
    </div>
  );
}
