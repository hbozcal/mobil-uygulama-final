/**
 * Drizzle şema (Faz 5) — mevcut sqlite tablolarının tipli aynası.
 * Runtime hâlâ `getDb()` + SQL; göç tamamlanınca repository buraya kayar.
 */
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const listings = sqliteTable('listings', {
  id: text('id').primaryKey(),
  type: text('type').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  status: text('status').notNull(),
  authorId: text('authorId').notNull(),
  authorName: text('authorName').notNull(),
  mahalleId: text('mahalleId').notNull(),
  imageUri: text('imageUri'),
  createdAt: integer('createdAt').notNull(),
  updatedAt: integer('updatedAt').notNull().default(0),
  h3Index: text('h3Index'),
  visibilityRadiusMeters: integer('visibilityRadiusMeters'),
});

export const drafts = sqliteTable('drafts', {
  localId: text('localId').primaryKey(),
  type: text('type').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  photoLocalUri: text('photoLocalUri'),
  pendingPublish: integer('pendingPublish').notNull().default(0),
  updatedAt: integer('updatedAt').notNull(),
});

export const responses = sqliteTable('responses', {
  id: text('id').primaryKey(),
  listingId: text('listingId').notNull(),
  fromUserId: text('fromUserId').notNull(),
  fromUserName: text('fromUserName').notNull(),
  message: text('message').notNull(),
  kind: text('kind').notNull(),
  createdAt: integer('createdAt').notNull(),
  updatedAt: integer('updatedAt').notNull(),
});

export const outbox = sqliteTable('outbox', {
  id: text('id').primaryKey(),
  op: text('op').notNull(),
  payloadJson: text('payloadJson').notNull(),
  createdAt: integer('createdAt').notNull(),
  synced: integer('synced').notNull().default(0),
  idempotencyKey: text('idempotencyKey'),
  attempts: integer('attempts').notNull().default(0),
});

export const meta = sqliteTable('meta', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});
