/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  CheckCircle2,
  ArrowRight,
  UserCheck
} from 'lucide-react';
import { BRAND_ASSETS } from '../data/mockData';
import { useNewsStore } from '../data/store';

interface LoginViewProps {
  onNavigate: (route: string) => void;
  onPostAuth?: (role: 'administrateur' | 'redacteur' | 'lecteur') => boolean | void;
}

export function LoginView({ onNavigate, onPostAuth }: LoginViewProps) {
  const { login, loginWithGoogle, sendPasswordResetLink } = useNewsStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [loggedRole, setLoggedRole] = useState<'administrateur' | 'redacteur' | 'lecteur' | null>(null);

  const finishAuthRedirect = (role: 'administrateur' | 'redacteur' | 'lecteur') => {
    setIsSuccess(true);
    setLoggedRole(role);

    setTimeout(() => {
      if (onPostAuth && onPostAuth(role) === true) {
        return;
      }
      if (role === 'administrateur' || role === 'redacteur') {
        onNavigate('redaction');
      } else {
        onNavigate('mon-compte');
      }
    }, 550);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResetNotice(null);

    if (!email.trim() || !password.trim()) {
      setError('Veuillez renseigner votre adresse e-mail et votre mot de passe.');
      return;
    }

    setIsLoading(true);
    const result = await login(email, password);
    setIsLoading(false);

    if (!result.ok || !result.user) {
      setError(result.error || 'Identifiants invalides.');
      return;
    }

    finishAuthRedirect(result.user.role);
  };

  const handlePasswordReset = async () => {
    setError(null);
    setResetNotice(null);
    setIsResetting(true);
    const result = await sendPasswordResetLink(email);
    setIsResetting(false);

    if (!result.ok) {
      setError(result.error || 'Impossible d’envoyer le lien de réinitialisation.');
      return;
    }

    setResetNotice(
      `Un lien de réinitialisation a été envoyé à ${email.trim()}. Vérifiez votre boîte de réception (et vos courriers indésirables).`
    );
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setResetNotice(null);
    setIsLoading(true);
    const result = await loginWithGoogle();
    setIsLoading(false);
    if (!result.ok || !result.user) {
      setError(result.error || 'Impossible de se connecter avec Google.');
      return;
    }
    finishAuthRedirect(result.user.role);
  };

  return (
    <div className="relative flex-1 w-full min-h-[calc(100vh-140px)] flex items-stretch sm:items-center justify-center py-0 px-0 sm:py-12 sm:px-6 overflow-hidden bg-[#faf9f6] dark:bg-[#0b0e14] sm:bg-[#111620]">
      <div
        className="hidden sm:block absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${BRAND_ASSETS.bannerOfficial})` }}
      />
      <div className="hidden sm:block absolute inset-0 z-0 bg-[#0b0e14]/70 backdrop-blur-[2px]" />

      <div className="relative z-10 w-full sm:max-w-md bg-[#faf9f6] dark:bg-[#121722] sm:border border-[#e3e0d6] dark:border-[#232a38] sm:border-t-4 sm:border-t-[#277898] sm:shadow-2xl p-5 sm:p-8 space-y-6 flex flex-col justify-center">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#575c63] hover:text-[#277898] dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Le Temps 18h</span>
          </button>
        </div>

        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center p-2.5 bg-white border border-[#e3e0d6] mx-auto">
            <img
              src="/assets/aistudio/CRRRR2__1__ed472774.png"
              alt="Logo Le Temps"
              className="h-10 w-auto object-contain"
            />
          </div>
          <h1 className="font-serif text-3xl font-bold text-[#111315] dark:text-white">
            Connexion
          </h1>
          <p className="text-xs text-[#575c63] dark:text-slate-400 leading-relaxed">
            Accédez à votre espace abonné ou à l’administration éditoriale.
          </p>
        </div>

        {isSuccess ? (
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/40 text-emerald-800 dark:text-emerald-200 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
            <h3 className="font-serif text-base font-bold">Connexion réussie</h3>
            <p className="text-xs">
              {loggedRole === 'administrateur'
                ? 'Ouverture du tableau de bord administrateur...'
                : loggedRole === 'redacteur'
                ? 'Ouverture de votre espace rédacteur...'
                : 'Redirection vers votre espace personnel...'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs font-medium text-red-700 dark:text-red-300 leading-relaxed">
                  {error}
                </div>
              )}

              {resetNotice && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-xs font-medium text-emerald-800 dark:text-emerald-200 leading-relaxed">
                  {resetNotice}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#4b5159] dark:text-slate-300 block">
                  Adresse e-mail
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#6e747c]">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="votre@email.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] bg-white dark:bg-[#0b0e14] text-[#111315] dark:text-white text-xs sm:text-sm focus:outline-none focus:border-[#277898]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#4b5159] dark:text-slate-300 block">
                    Mot de passe
                  </label>
                  <button
                    type="button"
                    disabled={isResetting || isLoading}
                    onClick={handlePasswordReset}
                    className="text-[11px] font-semibold text-[#277898] dark:text-[#53b4d8] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {isResetting ? 'Envoi en cours...' : 'Mot de passe oublié ?'}
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#6e747c]">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-9 pr-10 py-2.5 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] bg-white dark:bg-[#0b0e14] text-[#111315] dark:text-white text-xs sm:text-sm focus:outline-none focus:border-[#277898]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#6e747c] hover:text-[#111315] dark:hover:text-white cursor-pointer"
                    title={showPassword ? 'Masquer' : 'Afficher'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-[#575c63] dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={e => setRememberMe(e.target.checked)}
                    className="rounded border-[#e3e0d6] text-[#277898] focus:ring-[#277898]"
                  />
                  <span>Se souvenir de moi</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-sm bg-[#277898] hover:bg-[#111315] dark:hover:bg-[#358cae] text-white font-bold text-xs uppercase tracking-[0.14em] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Connexion en cours...</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" />
                    <span>Se connecter</span>
                  </>
                )}
              </button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#e3e0d6] dark:border-[#232a38]" />
              <span className="shrink mx-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#6e747c]">
                ou
              </span>
              <div className="flex-grow border-t border-[#e3e0d6] dark:border-[#232a38]" />
            </div>

            <button
              type="button"
              disabled={isLoading}
              onClick={handleGoogleSignIn}
              className="w-full py-2.5 px-4 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] bg-white dark:bg-[#0b0e14] hover:border-[#277898] text-[#111315] dark:text-white text-xs font-bold transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
              </svg>
              <span>Continuer avec Google</span>
            </button>
          </div>
        )}

        <div className="pt-4 border-t border-[#e3e0d6] dark:border-[#232a38] text-center space-y-2">
          <p className="text-xs text-[#575c63] dark:text-slate-400">
            Vous ne possédez pas encore de compte lecteur ?
          </p>
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#277898] dark:text-[#53b4d8] hover:underline uppercase tracking-[0.12em] cursor-pointer"
          >
            <span>Créer mon compte</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
