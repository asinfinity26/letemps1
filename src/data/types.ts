/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'visiteur' | 'lecteur' | 'redacteur' | 'administrateur';

export type SubscriptionStatus = 'none' | 'active' | 'expired' | 'pending';

export type ArticleStatus = 'published' | 'draft' | 'pending_review' | 'unpublished' | 'archived';

export type CommentStatus = 'pending' | 'approved' | 'rejected';

export type PaymentProviderName =
  | 'Orange Money'
  | 'MTN Mobile Money'
  | 'Wave'
  | 'Moov Money'
  | 'SasPay'
  | 'PayPal'
  | 'Apple Pay'
  | 'Carte bancaire'
  | 'Stripe';

export type PaymentGatewayKey = 'saspay' | 'stripe' | 'paypal';
export type PaymentGatewayMode = 'live' | 'sandbox' | 'simulation';

export interface PaymentGatewayStatus {
  mode: PaymentGatewayMode;
  configured: boolean;
  label: string;
}

export interface PaymentConfigResponse {
  ok: boolean;
  gateways: Record<PaymentGatewayKey, PaymentGatewayStatus>;
  anyRealGatewayConfigured: boolean;
}

export type TransactionStatus = 'succeeded' | 'failed';

export interface UserAccount {
  id: string;
  uid?: string | null;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  password: string;
  role: Exclude<UserRole, 'visiteur'>;
  subscriptionStatus: SubscriptionStatus;
  planId?: string;
  planName?: string;
  startDate?: string;
  endDate?: string;
  paymentMethod?: PaymentProviderName | string;
  phone?: string;
  purchasedArticleIds?: string[];
  bookmarks?: string[];
  history?: string[];
  createdAt: string;
}

export interface GuestAccess {
  id: string;
  guestToken: string;
  pseudo: string;
  phone: string;
  purchasedArticleIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Journalist {
  id: string;
  name: string;
  role: string;
  email: string;
  bio: string;
  avatar: string;
  active: boolean;
  joinedAt: string;
}

export interface CategoryItem {
  id: string;
  slug: string;
  name: string;
  color: string;
  description: string;
}

export interface MediaItem {
  id: string;
  title: string;
  url: string;
  type: 'image' | 'video';
  addedAt: string;
  addedBy: string;
}

export interface CommentItem {
  id: string;
  articleId: string;
  articleTitle: string;
  author: string;
  email?: string;
  date: string;
  text: string;
  likes: number;
  status: CommentStatus;
}

export interface SubscriptionOffer {
  id: string;
  level: string;
  name: string;
  priceAmount: number;
  priceFormatted: string;
  currency: string;
  durationDays: number;
  period: string;
  description: string;
  badge?: string;
  popular?: boolean;
  active: boolean;
  features: string[];
}

export interface Transaction {
  id: string;
  reference: string;
  userId: string;
  userName: string;
  userEmail: string;
  accessType?: 'guest' | 'subscriber';
  offerId: string;
  offerName: string;
  articleId?: string;
  amount: number;
  amountFcfa?: number;
  currency: string;
  provider: PaymentProviderName;
  phone: string;
  status: TransactionStatus;
  failureReason?: string;
  gatewayRef?: string;
  paymentMode?: PaymentGatewayMode;
  date: string;
}

export interface TeamActivity {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  type: 'article' | 'comment' | 'media' | 'subscriber' | 'category' | 'journalist' | 'offer' | 'payment' | 'edition' | 'video';
}

export type ContactMessageStatus = 'new' | 'read' | 'archived';

export interface ContactMessage {
  id: string;
  ownerUid?: string;
  name: string;
  contactInfo: string;
  subject: string;
  message: string;
  status: ContactMessageStatus;
  createdAt: string;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export type FacebookSyncSource = 'meta_graph' | 'rss_feed' | 'manual_import';

export interface FacebookSyncLog {
  id: string;
  syncedAt: string;
  source: FacebookSyncSource;
  status: 'success' | 'error';
  importedArticles: number;
  importedPhotos: number;
  skippedDuplicates: number;
  message: string;
}

export interface FacebookSyncConfig {
  pageUrl: string;
  feedUrl: string;
  autoSyncEnabled: boolean;
  intervalMinutes: number;
  autoPublish: boolean;
  markAsFeatured: boolean;
  lastSyncedAt: string | null;
  lastStatus: 'idle' | 'success' | 'error';
  lastMessage: string;
  recentLogs: FacebookSyncLog[];
}

export interface FacebookSyncSummary {
  ok: boolean;
  source: FacebookSyncSource;
  syncedAt: string;
  importedArticles: number;
  importedPhotos: number;
  skippedDuplicates: number;
  message: string;
  error?: string;
}

export interface FacebookLinkPreview {
  ok: boolean;
  url: string;
  title?: string;
  description?: string;
  imageUrl?: string;
  warning?: string;
  error?: string;
}

export interface FacebookQuickImportPayload {
  sourceUrl?: string;
  rawText: string;
  categoryOverride?: string;
  author?: string;
  photoUrls: string[];
  publishImmediately?: boolean;
  markAsFeatured?: boolean;
  isPremium?: boolean;
}

