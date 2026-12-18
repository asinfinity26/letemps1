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
  UserPlus,
  ArrowRight,
  AlertCircle
} from 'lucide-react';
import { BRAND_ASSETS } from '../data/mockData';
import { useNewsStore } from '../data/store';

interface RegisterViewProps {
  onNavigate: (route: string) => void;
  onPostAuth?: (role: 'administrateur' | 'redacteur' | 'lecteur') => boolean | void;
}

export function RegisterView({ onNavigate, onPostAuth }: RegisterViewProps) {
  const { registerReader, loginWithGoogle } = useNewsStore();
  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [usedGoogle, setUsedGoogle] = useState(false);

  const redirectAfterAuth = (role: 'administrateur' | 'redacteur' | 'lecteur') => {
    setTimeout(() => {
      if (onPostAuth && onPostAuth(role) === true) {
        return;
      }
      onNavigate(role === 'administrateur' || role === 'redacteur' ? 'redaction' : 'mon-compte');
    }, 900);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!lastName.trim() || !firstName.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Veuillez renseigner tous les champs obligatoires.');
      return;
    }

    if (!email.includes('@') || !email.includes('.')) {
      setError('Veuillez saisir une adresse e-mail valide.');
      return;
    }

    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }

    if (!agreeTerms) {
      setError('Veuillez accepter les conditions d’utilisation.');
      return;
    }

    setIsLoading(true);
    const res = await registerReader({ firstName, lastName, email, password });
    setIsLoading(false);

    if (!res.ok) {
      setError(res.error || 'Impossible de créer le compte.');
      return;
    }

    setUsedGoogle(false);
    setIsSuccess(true);
    redirectAfterAuth(res.user?.role || 'lecteur');
  };

  const handleGoogleSignUp = async () => {
    setError(null);
    setIsLoading(true);
    const res = await loginWithGoogle();
    setIsLoading(false);

    if (!res.ok || !res.user) {
      setError(res.error || 'Impossible de continuer avec Google.');
      return;
    }

    setUsedGoogle(true);
    setIsSuccess(true);
    redirectAfterAuth(res.user.role);
  };

  return (
    <div className="relative flex-1 w-full min-h-[calc(100vh-140px)] flex items-stretch sm:items-center justify-center py-0 px-0 sm:py-12 sm:px-6 overflow-hidden bg-[#faf9f6] dark:bg-[#0b0e14] sm:bg-[#111620]">
      <div
        className="hidden sm:block absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${BRAND_ASSETS.bannerOfficial})` }}
      />
      <div className="hidden sm:block absolute inset-0 z-0 bg-[#0b0e14]/70 backdrop-blur-[2px]" />

      <div className="relative z-10 w-full sm:max-w-lg bg-[#faf9f6] dark:bg-[#121722] sm:border border-[#e3e0d6] dark:border-[#232a38] sm:border-t-4 sm:border-t-[#277898] sm:shadow-2xl p-5 sm:p-8 space-y-6 flex flex-col justify-center">
        <div className="flex items-center justify-between border-b border-[#e3e0d6] dark:border-[#232a38] pb-3">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#575c63] hover:text-[#277898] dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Le Temps 18h</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#277898] dark:text-[#53b4d8] hover:underline cursor-pointer"
          >
            <span>Se connecter</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#277898]/10 text-[#277898] dark:text-[#53b4d8] mb-1">
            <UserPlus className="w-5 h-5" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-[#111315] dark:text-white">
            Créer un compte
          </h1>
          <p className="text-xs text-[#575c63] dark:text-slate-300">
            Rejoignez la communauté des lecteurs du quotidien <em>Le Temps</em>
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isSuccess && (
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-start gap-2 leading-relaxed">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
            <span>
              {usedGoogle
                ? 'Connexion Google réussie ! Redirection vers votre espace...'
                : 'Compte créé avec succès ! Un e-mail de vérification vous a été envoyé pour activer la synchronisation cloud. Redirection...'}
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4b5159] dark:text-slate-300">
                Nom <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={lastName}
                onChange={e => setLastName(e.target.value)}
                placeholder="Ex : Kouassi"
                className="w-full px-3 py-2.5 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] bg-white dark:bg-[#0b0e14] text-[#111315] dark:text-white placeholder:text-[#6e747c] text-xs font-medium focus:outline-none focus:border-[#277898]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4b5159] dark:text-slate-300">
                Prénom <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
                placeholder="Ex : Jean-Marc"
                className="w-full px-3 py-2.5 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] bg-white dark:bg-[#0b0e14] text-[#111315] dark:text-white placeholder:text-[#6e747c] text-xs font-medium focus:outline-none focus:border-[#277898]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4b5159] dark:text-slate-300">
              Adresse e-mail <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#6e747c]">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="votre@email.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] bg-white dark:bg-[#0b0e14] text-[#111315] dark:text-white placeholder:text-[#6e747c] text-xs font-medium focus:outline-none focus:border-[#277898]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4b5159] dark:text-slate-300">
              Mot de passe <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#6e747c]">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="6 caractères minimum"
                className="w-full pl-10 pr-10 py-2.5 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] bg-white dark:bg-[#0b0e14] text-[#111315] dark:text-white placeholder:text-[#6e747c] text-xs font-medium focus:outline-none focus:border-[#277898]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(p => !p)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#6e747c] hover:text-[#111315] dark:hover:text-white cursor-pointer"
                title={showPassword ? 'Masquer' : 'Afficher'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4b5159] dark:text-slate-300">
              Confirmation du mot de passe <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#6e747c]">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Confirmez votre mot de passe"
                className="w-full pl-10 pr-10 py-2.5 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] bg-white dark:bg-[#0b0e14] text-[#111315] dark:text-white placeholder:text-[#6e747c] text-xs font-medium focus:outline-none focus:border-[#277898]"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(p => !p)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#6e747c] hover:text-[#111315] dark:hover:text-white cursor-pointer"
                title={showConfirmPassword ? 'Masquer' : 'Afficher'}
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="pt-1">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={agreeTerms}
                onChange={e => setAgreeTerms(e.target.checked)}
                className="w-4 h-4 rounded text-[#277898] border-[#e3e0d6] focus:ring-[#277898] mt-0.5 cursor-pointer"
              />
              <span className="text-[11px] text-[#575c63] dark:text-slate-400 leading-snug">
                J’accepte les conditions d’utilisation et la politique de confidentialité du journal <em>Le Temps</em>.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={isLoading || isSuccess}
            className="w-full py-3 px-4 rounded-sm bg-[#277898] hover:bg-[#111315] dark:hover:bg-[#358cae] text-white font-bold text-xs uppercase tracking-[0.14em] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Création du compte en cours...</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Créer mon compte</span>
              </>
            )}
          </button>
        </form>

        <div className="relative flex items-center py-0.5">
          <div className="flex-grow border-t border-[#e3e0d6] dark:border-[#232a38]" />
          <span className="shrink mx-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#6e747c]">
            ou
          </span>
          <div className="flex-grow border-t border-[#e3e0d6] dark:border-[#232a38]" />
        </div>

        <button
          type="button"
          disabled={isLoading || isSuccess}
          onClick={handleGoogleSignUp}
          className="w-full py-2.5 px-4 rounded-sm border border-[#e3e0d6] dark:border-[#232a38] bg-white dark:bg-[#0b0e14] hover:border-[#277898] text-[#111315] dark:text-white text-xs font-bold transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
          </svg>
          <span>S’inscrire avec Google</span>
        </button>

        <div className="pt-4 border-t border-[#e3e0d6] dark:border-[#232a38] text-center">
          <p className="text-xs text-[#575c63] dark:text-slate-400">
            Déjà un compte ?{' '}
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="font-bold text-[#277898] dark:text-[#53b4d8] hover:underline cursor-pointer"
            >
              Se connecter
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
