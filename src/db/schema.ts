/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp
} from 'drizzle-orm/pg-core';

export const articles = pgTable('articles', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  excerpt: text('excerpt').notNull(),
  category: text('category').notNull(),
  author: text('author').notNull(),
  imageUrl: text('image_url').notNull(),
  youtubeUrl: text('youtube_url'),
  isPremium: boolean('is_premium').notNull().default(false),
  status: text('status').notNull().default('published'),
  isFeatured: boolean('is_featured').notNull().default(false),
  publishedAt: text('published_at').notNull(),
  views: integer('views').notNull().default(0),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow()
});

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  uid: text('uid').unique(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  password: text('password').notNull(),
  role: text('role').notNull().default('lecteur'),
  subscriptionStatus: text('subscription_status').notNull().default('none'),
  planId: text('plan_id'),
  planName: text('plan_name'),
  startDate: text('start_date'),
  endDate: text('end_date'),
  paymentMethod: text('payment_method'),
  phone: text('phone'),
  purchasedArticleIds: jsonb('purchased_article_ids').$type<string[]>().notNull().default([]),
  bookmarks: jsonb('bookmarks').$type<string[]>().notNull().default([]),
  history: jsonb('history').$type<string[]>().notNull().default([]),
  createdAt: text('created_at').notNull()
});

export const guestAccesses = pgTable('guest_accesses', {
  id: text('id').primaryKey(),
  guestToken: text('guest_token').notNull().unique(),
  pseudo: text('pseudo').notNull(),
  phone: text('phone').notNull(),
  purchasedArticleIds: jsonb('purchased_article_ids').$type<string[]>().notNull().default([]),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull()
});

export const journalists = pgTable('journalists', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  role: text('role').notNull(),
  email: text('email').notNull(),
  bio: text('bio').notNull(),
  avatar: text('avatar').notNull(),
  active: boolean('active').notNull().default(true),
  joinedAt: text('joined_at').notNull()
});

export const categories = pgTable('categories', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull(),
  name: text('name').notNull(),
  color: text('color').notNull(),
  description: text('description').notNull()
});

export const mediaItems = pgTable('media_items', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  url: text('url').notNull(),
  type: text('type').notNull(),
  addedAt: text('added_at').notNull(),
  addedBy: text('added_by').notNull()
});

export const comments = pgTable('comments', {
  id: text('id').primaryKey(),
  articleId: text('article_id').notNull(),
  articleTitle: text('article_title').notNull(),
  author: text('author').notNull(),
  email: text('email'),
  date: text('date').notNull(),
  text: text('text').notNull(),
  likes: integer('likes').notNull().default(0),
  status: text('status').notNull().default('pending')
});

export const subscriptionOffers = pgTable('subscription_offers', {
  id: text('id').primaryKey(),
  level: text('level').notNull(),
  name: text('name').notNull(),
  priceAmount: integer('price_amount').notNull(),
  priceFormatted: text('price_formatted').notNull(),
  currency: text('currency').notNull(),
  durationDays: integer('duration_days').notNull(),
  period: text('period').notNull(),
  description: text('description').notNull(),
  badge: text('badge'),
  popular: boolean('popular').notNull().default(false),
  active: boolean('active').notNull().default(true),
  features: jsonb('features').$type<string[]>().notNull().default([])
});

export const transactions = pgTable('transactions', {
  id: text('id').primaryKey(),
  reference: text('reference').notNull(),
  userId: text('user_id').notNull(),
  userName: text('user_name').notNull(),
  userEmail: text('user_email').notNull(),
  accessType: text('access_type').notNull().default('subscriber'),
  offerId: text('offer_id').notNull(),
  offerName: text('offer_name').notNull(),
  articleId: text('article_id'),
  amount: doublePrecision('amount').notNull(),
  amountFcfa: integer('amount_fcfa').notNull(),
  currency: text('currency').notNull(),
  provider: text('provider').notNull(),
  phone: text('phone').notNull(),
  status: text('status').notNull(),
  failureReason: text('failure_reason'),
  date: text('date').notNull()
});

export const teamActivities = pgTable('team_activities', {
  id: text('id').primaryKey(),
  actor: text('actor').notNull(),
  action: text('action').notNull(),
  target: text('target').notNull(),
  timestamp: text('timestamp').notNull(),
  type: text('type').notNull(),
  createdAt: timestamp('created_at').defaultNow()
});
