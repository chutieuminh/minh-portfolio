import {
  bigint, boolean, char, check, datetime, foreignKey, index, int, json, mysqlEnum, mysqlTable,
  primaryKey, text, uniqueIndex, varchar,
} from 'drizzle-orm/mysql-core';
import { sql } from 'drizzle-orm';

export const locales = ['en', 'vi'] as const;
export const publication = ['draft', 'published', 'archived'] as const;
export const inquiryStatuses = ['new', 'consulting', 'quoted', 'in_progress', 'completed', 'cancelled'] as const;
export const folders = ['projects', 'profile', 'cv', 'inquiries', 'general', 'certifications'] as const;
export type JsonObject = Record<string, unknown>;
const id = () => char('id', { length: 36 }).primaryKey();
const fk = (name: string) => char(name, { length: 36 });
const dateTime = (name: string) => datetime(name, { mode: 'string', fsp: 3 });
const created = () => dateTime('created_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`);
const updated = () => dateTime('updated_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`).$onUpdate(() => now());
export const now = (date = new Date()) => date.toISOString().slice(0, 23).replace('T', ' ');
export const iso = (date: string | null) => date === null ? null : date.replace(' ', 'T') + 'Z';
const order = () => int('sort_order').notNull().default(0);
const payload = () => json('payload').$type<JsonObject>().notNull();

export const admins = mysqlTable('admins', {
  id: int('id').primaryKey(), email: varchar('email', { length: 254 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(), hash: varchar('password_hash', { length: 255 }).notNull(),
  createdAt: created(), updatedAt: updated(),
}, (t) => [check('owner_singleton', sql`${t.id} = 1`)]);
export const adminSessions = mysqlTable('admin_sessions', {
  id: char('token_hash', { length: 64 }).primaryKey(),
  adminId: int('admin_id').notNull().references(() => admins.id, { onDelete: 'cascade' }),
  expiresAt: dateTime('expires_at').notNull(), createdAt: created(),
}, (t) => [index('session_expiry').on(t.expiresAt)]);

export const media = mysqlTable('media', {
  id: id(), storageKey: varchar('storage_key', { length: 64 }).notNull().unique(),
  fileName: varchar('file_name', { length: 200 }).notNull(),
  mimeType: varchar('mime_type', { length: 40 }).notNull(), sizeBytes: int('size_bytes').notNull(),
  visibility: mysqlEnum('visibility', ['private', 'public']).notNull(),
  folder: mysqlEnum('folder', folders).notNull(), createdAt: created(),
}, (t) => [index('media_folder_date').on(t.folder, t.createdAt)]);

export const singleton = mysqlTable('site_settings', {
  key: varchar('setting_key', { length: 20 }).primaryKey(), payload: payload(),
  mediaId: fk('media_id').references(() => media.id), updatedAt: updated(),
});
export const seo = mysqlTable('seo_metadata', {
  id: id(), route: varchar('route', { length: 180 }).notNull(), locale: mysqlEnum('locale', locales).notNull(),
  imageId: fk('image_id').references(() => media.id), payload: payload(), updatedAt: updated(), createdAt: created(),
}, (t) => [uniqueIndex('seo_route_locale').on(t.route, t.locale)]);

export const skillGroups = mysqlTable('skill_groups', {
  id: id(), visible: boolean('visible').notNull().default(true), sortOrder: order(), payload: payload(),
  createdAt: created(), updatedAt: updated(),
});
export const skills = mysqlTable('skills', {
  id: id(), groupId: fk('group_id').notNull().references(() => skillGroups.id),
  name: varchar('name', { length: 80 }).notNull().unique(),
  visible: boolean('visible').notNull().default(true), sortOrder: order(), createdAt: created(), updatedAt: updated(),
}, (t) => [index('skills_display').on(t.groupId, t.visible, t.sortOrder)]);

export const projects = mysqlTable('projects', {
  id: id(), slug: varchar('slug', { length: 140 }).notNull().unique(),
  category: varchar('category', { length: 40 }).notNull(),
  status: mysqlEnum('status', publication).notNull().default('draft'),
  projectState: mysqlEnum('project_state', ['planned', 'active', 'completed', 'paused']).notNull().default('completed'),
  featured: boolean('featured').notNull().default(false), sortOrder: order(),
  thumbnailId: fk('thumbnail_id').references(() => media.id),
  payload: payload(), deletedAt: dateTime('deleted_at'), publishedAt: dateTime('published_at'),
  createdAt: created(), updatedAt: updated(),
}, (t) => [index('project_public_order').on(t.status, t.deletedAt, t.sortOrder),
  index('project_featured_order').on(t.status, t.featured, t.sortOrder),
  check('published_featured_only', sql`NOT ${t.featured} OR ${t.status} = 'published'`)]);
export const projectSlugs = mysqlTable('project_slug_redirects', {
  slug: varchar('slug', { length: 140 }).primaryKey(),
  projectId: fk('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  createdAt: created(),
});
export const projectTranslations = mysqlTable('project_translations', {
  projectId: fk('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  locale: mysqlEnum('locale', locales).notNull(), title: varchar('title', { length: 150 }).notNull(), summary: text('summary').notNull(),
}, (t) => [primaryKey({ columns: [t.projectId, t.locale] })]);
export const projectSkills = mysqlTable('project_skills', {
  projectId: fk('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  skillId: fk('skill_id').notNull().references(() => skills.id),
}, (t) => [primaryKey({ columns: [t.projectId, t.skillId] }), index('project_skills_reverse').on(t.skillId, t.projectId)]);
export const projectMedia = mysqlTable('project_media', {
  id: id(), projectId: fk('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  assetId: fk('asset_id').references(() => media.id),
  type: mysqlEnum('media_type', ['image', 'video']).notNull(),
  externalUrl: varchar('external_url', { length: 2048 }), sortOrder: order(), payload: payload(),
}, (t) => [index('project_gallery_order').on(t.projectId, t.sortOrder)]);

export const career = mysqlTable('career_items', {
  id: id(), kind: mysqlEnum('kind', ['experiences', 'education', 'certifications']).notNull(),
  visible: boolean('visible').notNull().default(true), sortOrder: order(),
  startDate: char('start_date', { length: 10 }), endDate: char('end_date', { length: 10 }),
  mediaId: fk('media_id').references(() => media.id),
  payload: payload(), createdAt: created(), updatedAt: updated(),
}, (t) => [index('career_display').on(t.kind, t.visible, t.sortOrder)]);
export const services = mysqlTable('services', {
  id: id(), slug: varchar('slug', { length: 140 }).notNull().unique(),
  status: mysqlEnum('status', publication).notNull().default('draft'),
  sortOrder: order(), payload: payload(), createdAt: created(), updatedAt: updated(),
}, (t) => [index('services_display').on(t.status, t.sortOrder)]);

export const customers = mysqlTable('customers', {
  id: id(), name: varchar('name', { length: 120 }).notNull(),
  email: varchar('email', { length: 254 }).notNull().unique(),
  phone: varchar('phone', { length: 40 }), createdAt: created(), updatedAt: updated(),
});
export const trafficSessions = mysqlTable('traffic_sessions', {
  id: id(), source: varchar('source', { length: 100 }).notNull(),
  device: mysqlEnum('device', ['desktop', 'mobile', 'tablet', 'unknown']).notNull(),
  country: char('country', { length: 2 }),
  createdAt: created(), lastSeenAt: dateTime('last_seen_at').notNull(),
}, (t) => [index('traffic_sessions_date').on(t.createdAt), index('traffic_sessions_seen').on(t.lastSeenAt)]);
export const inquiries = mysqlTable('inquiries', {
  id: id(), customerId: fk('customer_id').notNull().references(() => customers.id),
  serviceId: fk('service_id').references(() => services.id),
  sessionId: fk('session_id').references(() => trafficSessions.id, { onDelete: 'set null' }),
  type: mysqlEnum('type', ['general', 'project_brief']).notNull(),
  status: mysqlEnum('status', inquiryStatuses).notNull().default('new'),
  contactName: varchar('contact_name', { length: 120 }).notNull(),
  contactEmail: varchar('contact_email', { length: 254 }).notNull(),
  contactPhone: varchar('contact_phone', { length: 40 }), brief: text('brief').notNull(),
  estimatedBudget: varchar('estimated_budget', { length: 120 }),
  desiredTimeline: varchar('desired_timeline', { length: 120 }),
  expectedDeadline: char('expected_deadline', { length: 10 }),
  idempotencyKey: char('idempotency_key', { length: 64 }).notNull().unique(),
  payloadHash: char('payload_hash', { length: 64 }).notNull(),
  deletedAt: dateTime('deleted_at'), createdAt: created(), updatedAt: updated(),
}, (t) => [index('inquiry_status_date').on(t.deletedAt, t.status, t.createdAt),
  index('inquiry_date').on(t.createdAt), index('inquiry_customer_date').on(t.customerId, t.createdAt)]);
export const inquiryNotes = mysqlTable('inquiry_notes', {
  id: id(), inquiryId: fk('inquiry_id').notNull().references(() => inquiries.id, { onDelete: 'cascade' }),
  content: text('content').notNull(), createdAt: created(),
}, (t) => [index('notes_inquiry_date').on(t.inquiryId, t.createdAt)]);
export const inquiryHistory = mysqlTable('inquiry_status_history', {
  id: id(), inquiryId: fk('inquiry_id').notNull().references(() => inquiries.id, { onDelete: 'cascade' }),
  fromStatus: mysqlEnum('from_status', inquiryStatuses), toStatus: mysqlEnum('to_status', inquiryStatuses).notNull(),
  note: text('note').notNull(), changedAt: dateTime('changed_at').notNull().default(sql`CURRENT_TIMESTAMP(3)`),
}, (t) => [index('history_inquiry_date').on(t.inquiryId, t.changedAt)]);
export const inquiryAttachments = mysqlTable('inquiry_attachments', {
  inquiryId: fk('inquiry_id').notNull().references(() => inquiries.id, { onDelete: 'cascade' }),
  mediaId: fk('media_id').notNull().references(() => media.id).unique(),
}, (t) => [primaryKey({ columns: [t.inquiryId, t.mediaId] })]);

export const cvVersions = mysqlTable('cv_versions', {
  id: id(), locale: mysqlEnum('locale', locales).notNull(), mediaId: fk('media_id').notNull().references(() => media.id),
  version: varchar('version', { length: 60 }).notNull(),
  status: mysqlEnum('status', publication).notNull().default('draft'),
  publishedAt: dateTime('published_at'), createdAt: created(), updatedAt: updated(),
}, (t) => [uniqueIndex('cv_locale_version').on(t.locale, t.version), uniqueIndex('cv_locale_id').on(t.locale, t.id)]);
export const cvCurrent = mysqlTable('cv_current', {
  locale: mysqlEnum('locale', locales).primaryKey(), versionId: fk('version_id'),
}, (t) => [foreignKey({ columns: [t.locale, t.versionId], foreignColumns: [cvVersions.locale, cvVersions.id],
  name: 'current_cv_version_locale' })]);
export const analytics = mysqlTable('analytics_events', {
  id: id(), eventType: mysqlEnum('event_type', ['page_view', 'project_view', 'cv_download', 'cta_click']).notNull(),
  entityId: fk('entity_id'), sessionId: fk('session_id').references(() => trafficSessions.id, { onDelete: 'set null' }),
  route: varchar('route', { length: 180 }).notNull(), locale: mysqlEnum('locale', locales).notNull(),
  dedupeKey: char('dedupe_key', { length: 64 }).unique(),
  createdAt: created(),
}, (t) => [index('analytics_event_date').on(t.eventType, t.createdAt),
  index('analytics_entity').on(t.eventType, t.entityId), index('analytics_date').on(t.createdAt)]);
export const notifications = mysqlTable('notifications', {
  id: id(), inquiryId: fk('inquiry_id').notNull().references(() => inquiries.id, { onDelete: 'cascade' }),
  channel: mysqlEnum('channel', ['admin', 'telegram']).notNull(),
  title: varchar('title', { length: 120 }).notNull(), message: text('message').notNull(),
  status: mysqlEnum('status', ['unread', 'read', 'pending', 'sending', 'sent', 'failed']).notNull(),
  attempts: int('attempts').notNull().default(0), nextAttemptAt: dateTime('next_attempt_at'),
  leaseToken: fk('lease_token'), errorCode: varchar('error_code', { length: 60 }),
  createdAt: created(), updatedAt: updated(),
}, (t) => [uniqueIndex('notification_inquiry_channel').on(t.inquiryId, t.channel),
  index('notification_outbox').on(t.channel, t.status, t.nextAttemptAt),
  index('notification_date').on(t.createdAt)]);
export const authThrottle = mysqlTable('auth_throttle', {
  key: char('scope_hash', { length: 64 }).primaryKey(),
  hits: bigint('hits', { mode: 'number' }).notNull(),
  expiresAt: dateTime('expires_at').notNull(),
}, (t) => [index('auth_throttle_expiry').on(t.expiresAt)]);
