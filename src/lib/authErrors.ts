/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const OWNER_ADMIN_EMAIL = 'armelemmanuelabbeassamoi@gmail.com';

export function isOwnerAdminEmail(email: string | null | undefined): boolean {
  return String(email || '').trim().toLowerCase() === OWNER_ADMIN_EMAIL;
}

export function formatFirebaseAuthError(error: unknown, hostname?: string): string {
  const code = String((error as { code?: string })?.code || '');
  const host = (hostname || '').trim();

  switch (code) {
    case 'auth/unauthorized-domain':
      return host
        ? `Le domaine « ${host} » n’est pas encore autorisé dans Firebase. Ajoutez « ${host} » dans Console Firebase → Authentication → Paramètres → Domaines autorisés.`
        : 'Ce domaine n’est pas encore autorisé dans Firebase. Ajoutez votre domaine dans Console Firebase → Authentication → Paramètres → Domaines autorisés.';
    case 'auth/operation-not-allowed':
      return 'La connexion par e-mail et mot de passe n’est pas encore activée dans Firebase. Activez « Adresse e-mail/Mot de passe » dans Console Firebase → Authentication → Sign-in method.';
    case 'auth/popup-closed-by-user':
      return 'Fenêtre de connexion Google fermée avant validation.';
    case 'auth/popup-blocked':
      return 'La fenêtre Google a été bloquée par votre navigateur. Autorisez les pop-ups pour ce site puis réessayez.';
    case 'auth/cancelled-popup-request':
      return 'Une fenêtre de connexion Google est déjà ouverte. Veuillez la valider ou réessayer.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Adresse e-mail ou mot de passe incorrect. Vérifiez vos identifiants ou cliquez sur « Mot de passe oublié ? ».';
    case 'auth/invalid-email':
      return 'Veuillez saisir une adresse e-mail valide.';
    case 'auth/email-already-in-use':
      return 'Cette adresse e-mail possède déjà un compte. Connectez-vous ou utilisez « Mot de passe oublié ? ».';
    case 'auth/weak-password':
      return 'Le mot de passe est trop court. Choisissez au moins 6 caractères.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives récentes. Patientez quelques instants avant de réessayer.';
    case 'auth/network-request-failed':
      return 'Connexion réseau interrompue. Vérifiez votre accès Internet puis réessayez.';
    case 'auth/requires-recent-login':
      return 'Par sécurité, veuillez vous reconnecter avant d’effectuer cette action.';
    default:
      return 'Impossible de finaliser la connexion. Vérifiez vos identifiants ou réessayez dans un instant.';
  }
}
