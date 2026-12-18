/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ArrowLeft, FileWarning } from 'lucide-react';
import { MotionConfig, AnimatePresence, motion } from 'motion/react';
import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { Footer } from './components/Footer';
import { SearchModal } from './components/SearchModal';
import { RadioPlayer } from './components/RadioPlayer';
import { ToastContainer } from './components/ToastContainer';

import { HomeView } from './views/HomeView';
import { ArticleView } from './views/ArticleView';
import { PaywallView } from './views/PaywallView';
import { RubricView } from './views/RubricView';
import { KiosqueView } from './views/KiosqueView';
import { AbonnementView } from './views/AbonnementView';
import { AccountView } from './views/AccountView';
import { RedactionView } from './views/RedactionView';
import { EmissionView } from './views/EmissionView';
import { WeekendView } from './views/WeekendView';
import { FyiView } from './views/FyiView';
import { LoginView } from './views/LoginView';
import { RegisterView } from './views/RegisterView';
import { AuthGateView } from './views/AuthGateView';
import { LegalView } from './views/LegalView';
import { PaymentReturnView } from './views/PaymentReturnView';

import { StoreProvider, useNewsStore } from './data/store';
import { BRAND_ASSETS } from './data/mockData';

function AppContent() {
  const {
    articles,
    publishedArticles,
    editions,
    bookmarks,
    toggleBookmark,
    recordView,
    currentUser,
    guestAccess,
    currentRole,
    hasArticleAccess
  } = useNewsStore();

  const [currentRoute, setCurrentRoute] = useState<string>('home');
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [paywallArticleId, setPaywallArticleId] = useState<string | null>(null);
  const [paywallDirectSingle, setPaywallDirectSingle] = useState(false);
  const [postLoginArticleId, setPostLoginArticleId] = useState<string | null>(null);
  const [shouldRedirectAfterLogin, setShouldRedirectAfterLogin] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isRadioPlaying, setIsRadioPlaying] = useState(false);
  const [showRadioWidget, setShowRadioWidget] = useState(false);
  const [paymentReturnQuery, setPaymentReturnQuery] = useState<string>('');

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('letemps_theme_v1');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('letemps_theme_v1', theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    const handleHash = () => {
      if (window.location.pathname === '/paiement-retour') {
        setPaymentReturnQuery(window.location.search || '');
        setCurrentRoute('paiement-retour');
        return;
      }
      const hash = window.location.hash.replace('#/', '').replace('#', '');
      if (hash.startsWith('paiement-retour')) {
        const qIndex = hash.indexOf('?');
        const query = qIndex >= 0 ? hash.slice(qIndex) : window.location.search || '';
        setPaymentReturnQuery(query);
        setCurrentRoute('paiement-retour');
      } else if (hash.startsWith('article/')) {
        const id = hash.replace('article/', '');
        setSelectedArticleId(id);
        setCurrentRoute('article');
      } else if (hash.startsWith('paywall/')) {
        const id = hash.replace('paywall/', '');
        setPaywallArticleId(id);
        setCurrentRoute('paywall');
      } else if (hash.startsWith('acces-lecteur/')) {
        const id = hash.replace('acces-lecteur/', '');
        setPostLoginArticleId(id);
        setCurrentRoute('acces-lecteur');
      } else if (hash === 'acces-lecteur') {
        setCurrentRoute('acces-lecteur');
      } else if (hash.startsWith('rubrique/')) {
        const slug = hash.replace('rubrique/', '');
        if (slug === 'weekend') setCurrentRoute('weekend');
        else if (slug === 'emission') setCurrentRoute('emission');
        else if (slug === 'le-grand-format' || slug === 'le-grand-moment') setCurrentRoute('emission:grand-format');
        else if (slug === 'cmon-crush') setCurrentRoute('emission:cmon-crush');
        else if (slug === 'tranche-de-vie' || slug === 'tranches-de-vie') setCurrentRoute('emission:tranche-de-vie');
        else if (slug === 'le-temps-de-lemploi') setCurrentRoute('emission:temps-emploi');
        else if (slug === 'le-temps-weekend') setCurrentRoute('weekend:le-temps-weekend');
        else if (slug === 'enquetes-de-la-semaine') setCurrentRoute('weekend:enquetes-de-la-semaine');
        else if (slug === 'le-temps-des-archives') setCurrentRoute('weekend:le-temps-des-archives');
        else setCurrentRoute(`rubrique:${slug}`);
      } else if (hash === 'admin') {
        setCurrentRoute('redaction');
      } else if (hash) {
        setCurrentRoute(hash);
      } else {
        setCurrentRoute('home');
      }
    };

    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  useEffect(() => {
    if (!shouldRedirectAfterLogin) return;
    setShouldRedirectAfterLogin(false);
    if (postLoginArticleId) {
      const targetId = postLoginArticleId;
      setPostLoginArticleId(null);
      if (hasArticleAccess(targetId)) {
        setSelectedArticleId(targetId);
        setCurrentRoute('article');
        recordView(targetId);
        window.location.hash = `#/article/${targetId}`;
      } else {
        setPaywallArticleId(targetId);
        setPaywallDirectSingle(false);
        setCurrentRoute('paywall');
        window.location.hash = `#/paywall/${targetId}`;
      }
    }
  }, [shouldRedirectAfterLogin, postLoginArticleId, hasArticleAccess, recordView]);

  const handleNavigate = (route: string) => {
    let target = route;
    if (target === 'admin') target = 'redaction';
    else if (target === 'rubrique:weekend') target = 'weekend';
    else if (target === 'rubrique:emission') target = 'emission';
    else if (target === 'rubrique:le-grand-format' || target === 'rubrique:le-grand-moment') target = 'emission:grand-format';
    else if (target === 'rubrique:cmon-crush') target = 'emission:cmon-crush';
    else if (target === 'rubrique:tranche-de-vie' || target === 'rubrique:tranches-de-vie') target = 'emission:tranche-de-vie';
    else if (target === 'rubrique:le-temps-de-lemploi') target = 'emission:temps-emploi';
    else if (target === 'rubrique:le-temps-weekend') target = 'weekend:le-temps-weekend';
    else if (target === 'rubrique:enquetes-de-la-semaine') target = 'weekend:enquetes-de-la-semaine';
    else if (target === 'rubrique:le-temps-des-archives') target = 'weekend:le-temps-des-archives';

    if (target !== 'login' && target !== 'register' && target !== 'acces-lecteur') {
      setPostLoginArticleId(null);
    }

    if (target !== 'paywall') {
      setPaywallDirectSingle(false);
    }

    setCurrentRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (target === 'home') {
      window.location.hash = '';
    } else if (target.startsWith('rubrique:')) {
      const slug = target.replace('rubrique:', '');
      window.location.hash = `#/rubrique/${slug}`;
    } else {
      window.location.hash = `#/${target}`;
    }
  };

  const openArticleDirect = (id: string) => {
    setSelectedArticleId(id);
    setCurrentRoute('article');
    recordView(id);
    window.location.hash = `#/article/${id}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPaywall = (id: string, directSingleCheckout = false) => {
    setPaywallArticleId(id);
    setPaywallDirectSingle(directSingleCheckout);
    setCurrentRoute('paywall');
    window.location.hash = `#/paywall/${id}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasIdentifiedSession = Boolean(currentUser || guestAccess);

  const handleSelectArticle = (id: string) => {
    if (!hasIdentifiedSession) {
      setPostLoginArticleId(id);
      setCurrentRoute('acces-lecteur');
      window.location.hash = `#/acces-lecteur/${id}`;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (hasArticleAccess(id)) {
      openArticleDirect(id);
    } else {
      openPaywall(id);
    }
  };

  const isEditorialStaff = currentRole === 'administrateur' || currentRole === 'redacteur';

  const candidateArticle = articles.find(a => a.id === selectedArticleId);
  const selectedArticle =
    candidateArticle && (candidateArticle.status === 'published' || isEditorialStaff)
      ? candidateArticle
      : undefined;

  const candidatePaywallArticle = articles.find(a => a.id === paywallArticleId);
  const paywallArticle =
    candidatePaywallArticle && (candidatePaywallArticle.status === 'published' || isEditorialStaff)
      ? candidatePaywallArticle
      : undefined;

  const authGateArticleId = postLoginArticleId || selectedArticleId || paywallArticleId;
  const candidateAuthGateArticle = articles.find(a => a.id === authGateArticleId);
  const authGateArticle =
    candidateAuthGateArticle && candidateAuthGateArticle.status === 'published'
      ? candidateAuthGateArticle
      : undefined;

  // Completely unauthenticated visitors (no account and no active guest session) see AuthGate on article/acces-lecteur,
  // while still being able to open the à-la-carte guest checkout directly on /paywall/:id
  const isVisitorAuthGate =
    !hasIdentifiedSession &&
    (currentRoute === 'acces-lecteur' || currentRoute === 'article');

  const isFullBleedPage = currentRoute === 'login' || currentRoute === 'register';
  const isAdminPage = currentRoute === 'redaction' || currentRoute === 'admin';
  const routeKey = `${currentRoute}:${selectedArticleId || ''}:${paywallArticleId || ''}:${authGateArticleId || ''}`;

  return (
    <div className="min-h-screen bg-[#faf9f6] dark:bg-[#0b0e14] text-[#111315] dark:text-[#f4f2ed] flex flex-col font-sans selection:bg-[#277898] selection:text-white transition-colors duration-200">
      <Header onNavigate={handleNavigate} />

      <Navigation
        currentRoute={currentRoute}
        onNavigate={handleNavigate}
        onOpenSearch={() => setIsSearchOpen(true)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <main
        className={`flex-1 w-full ${
          isFullBleedPage
            ? 'flex flex-col p-0 m-0'
            : isAdminPage
            ? 'w-full sm:max-w-[1440px] sm:mx-auto px-0 py-0 sm:px-6 sm:py-5'
            : 'w-full sm:max-w-7xl sm:mx-auto px-0 py-0 sm:px-6 sm:py-6'
        }`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={routeKey}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={isFullBleedPage ? 'flex-1 flex flex-col' : undefined}
          >
            {currentRoute === 'home' && (
              <HomeView
                articles={publishedArticles}
                editions={editions}
                bookmarks={bookmarks}
                onToggleBookmark={toggleBookmark}
                onSelectArticle={handleSelectArticle}
                onNavigate={handleNavigate}
              />
            )}

            {isVisitorAuthGate && (
              <AuthGateView
                article={authGateArticle}
                onGoLogin={() => {
                  if (authGateArticleId && !postLoginArticleId) {
                    setPostLoginArticleId(authGateArticleId);
                  }
                  handleNavigate('login');
                }}
                onGoRegister={() => {
                  if (authGateArticleId && !postLoginArticleId) {
                    setPostLoginArticleId(authGateArticleId);
                  }
                  handleNavigate('register');
                }}
                onGuestActivated={(targetId) => {
                  if (targetId) {
                    setPostLoginArticleId(targetId);
                    setShouldRedirectAfterLogin(true);
                  } else {
                    handleNavigate('home');
                  }
                }}
                onGuestBuySingle={(targetId) => {
                  openPaywall(targetId, true);
                }}
                onBack={() => handleNavigate('home')}
              />
            )}

            {hasIdentifiedSession && currentRoute === 'article' && selectedArticle && (
              <ArticleView
                article={selectedArticle}
                articles={publishedArticles}
                bookmarks={bookmarks}
                onToggleBookmark={toggleBookmark}
                onSelectArticle={handleSelectArticle}
                onOpenPaywall={(id) => openPaywall(id)}
                onBack={() => handleNavigate('home')}
                onNavigate={handleNavigate}
              />
            )}

            {hasIdentifiedSession && currentRoute === 'article' && !selectedArticle && (
              <div className="w-full sm:max-w-xl sm:mx-auto sm:my-12 p-6 sm:p-8 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] text-center space-y-4">
                <FileWarning className="w-10 h-10 text-amber-500 mx-auto" />
                <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-white">
                  Article introuvable ou non publié
                </h2>
                <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-400">
                  Cet article n’est pas accessible au public ou a été retiré de la publication.
                </p>
                <button
                  type="button"
                  onClick={() => handleNavigate('home')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-sm bg-[#277898] hover:bg-[#111315] text-white text-xs font-bold uppercase tracking-[0.14em] cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Retour à la Une</span>
                </button>
              </div>
            )}

            {currentRoute === 'paywall' && paywallArticle && (
              <PaywallView
                article={paywallArticle}
                initialMode="single"
                startDirectlyAtCheckout={paywallDirectSingle}
                onBack={() => handleNavigate('home')}
                onUnlockSuccess={(id) => openArticleDirect(id)}
                onNavigate={handleNavigate}
                onRequestLogin={(id) => {
                  setPostLoginArticleId(id);
                  handleNavigate('login');
                }}
              />
            )}

            {currentRoute === 'paywall' && !paywallArticle && (
              <div className="w-full sm:max-w-xl sm:mx-auto sm:my-12 p-6 sm:p-8 bg-white dark:bg-[#121722] border border-[#e3e0d6] dark:border-[#232a38] text-center space-y-4">
                <FileWarning className="w-10 h-10 text-amber-500 mx-auto" />
                <h2 className="font-serif text-xl font-bold text-[#111315] dark:text-white">
                  Article introuvable
                </h2>
                <p className="text-xs sm:text-sm text-[#4b5159] dark:text-slate-400">
                  L’article sélectionné n’est plus disponible.
                </p>
                <button
                  type="button"
                  onClick={() => handleNavigate('home')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-sm bg-[#277898] hover:bg-[#111315] text-white text-xs font-bold uppercase tracking-[0.14em] cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Retour au Temps 18h</span>
                </button>
              </div>
            )}

            {currentRoute.startsWith('rubrique:') && (
              <RubricView
                slug={currentRoute.replace('rubrique:', '')}
                articles={publishedArticles}
                onSelectArticle={handleSelectArticle}
                onBack={() => handleNavigate('home')}
              />
            )}

            {currentRoute === 'editions' && (
              <KiosqueView
                editions={editions}
                onNavigate={handleNavigate}
                onSelectArticle={handleSelectArticle}
              />
            )}

            {currentRoute === 'abonnement' && (
              <AbonnementView onNavigate={handleNavigate} />
            )}

            {currentRoute === 'paiement-retour' && (
              <PaymentReturnView
                queryString={paymentReturnQuery}
                onNavigate={handleNavigate}
                onOpenArticle={openArticleDirect}
              />
            )}

            {currentRoute === 'login' && (
              <LoginView
                onNavigate={handleNavigate}
                onPostAuth={() => {
                  if (postLoginArticleId) {
                    setShouldRedirectAfterLogin(true);
                    return true;
                  }
                  return false;
                }}
              />
            )}

            {currentRoute === 'register' && (
              <RegisterView
                onNavigate={handleNavigate}
                onPostAuth={() => {
                  if (postLoginArticleId) {
                    setShouldRedirectAfterLogin(true);
                    return true;
                  }
                  return false;
                }}
              />
            )}

            {currentRoute === 'mon-compte' && (
              <AccountView
                onSelectArticle={handleSelectArticle}
                onNavigate={handleNavigate}
              />
            )}

            {(currentRoute === 'redaction' || currentRoute === 'admin') && (
              <RedactionView
                onNavigate={handleNavigate}
                onSelectArticle={handleSelectArticle}
              />
            )}

            {(currentRoute === 'emission' || currentRoute.startsWith('emission:')) && (
              <EmissionView
                initialCategory={currentRoute.startsWith('emission:') ? currentRoute.replace('emission:', '') : undefined}
              />
            )}

            {(currentRoute === 'weekend' || currentRoute.startsWith('weekend:')) && (
              <WeekendView
                initialCategory={currentRoute.startsWith('weekend:') ? currentRoute.replace('weekend:', '') : undefined}
              />
            )}

            {currentRoute === 'fyi' && <FyiView />}

            {(currentRoute === 'mentions-legales' ||
              currentRoute === 'charte-deontologique' ||
              currentRoute === 'confidentialite' ||
              currentRoute === 'cgv' ||
              currentRoute === 'contact') && (
              <LegalView
                page={currentRoute}
                onNavigate={handleNavigate}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer onNavigate={handleNavigate} />

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        articles={publishedArticles}
        onSelectArticle={handleSelectArticle}
      />

      <a
        href={BRAND_ASSETS.whatsappChannelUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Canal WhatsApp officiel"
        className="sm:hidden fixed bottom-6 right-4 z-40 w-12 h-12 bg-[#25D366] hover:bg-[#20ba59] active:scale-95 text-white rounded-full shadow-xl flex items-center justify-center transition-all duration-200 border-2 border-white"
        title="Canal WhatsApp Le Temps"
      >
        <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
          <path d="M12.031 2c-5.514 0-10 4.486-10 10 0 1.837.498 3.565 1.369 5.064L2.001 22l5.097-1.337C8.549 21.493 10.237 22 12.031 22c5.514 0 10-4.486 10-10s-4.486-10-10-10zm0 18.2c-1.611 0-3.136-.452-4.453-1.238l-.32-.19-3.303.866.882-3.218-.209-.333A8.163 8.163 0 0 1 3.831 12c0-4.521 3.679-8.2 8.2-8.2 4.521 0 8.2 3.679 8.2 8.2 0 4.521-3.679 8.2-8.2 8.2zm4.509-6.143c-.247-.124-1.464-.722-1.691-.805-.227-.082-.392-.124-.557.124-.165.247-.641.805-.785.97-.144.165-.288.186-.535.062s-1.047-.386-1.995-1.232c-.738-.659-1.237-1.473-1.382-1.72-.144-.247-.015-.38.109-.503.111-.112.247-.288.371-.433.124-.144.165-.247.247-.412.082-.165.041-.309-.021-.433-.062-.124-.557-1.341-.763-1.836-.2-.483-.404-.417-.557-.425l-.474-.008c-.165 0-.433.062-.659.309-.227.247-.866.845-.866 2.062s.887 2.392 1.01 2.557c.124.165 1.745 2.665 4.227 3.738.591.256 1.053.409 1.413.524.593.189 1.133.162 1.56.098.477-.071 1.464-.598 1.67-1.175.206-.577.206-1.072.144-1.175-.062-.103-.227-.165-.474-.288z"/>
        </svg>
      </a>

      {showRadioWidget && (
        <RadioPlayer
          isPlaying={isRadioPlaying}
          onToggle={() => setIsRadioPlaying(!isRadioPlaying)}
          onClose={() => setShowRadioWidget(false)}
        />
      )}

      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <StoreProvider>
        <AppContent />
      </StoreProvider>
    </MotionConfig>
  );
}
