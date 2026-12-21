import { z } from 'zod';
import { inquiryStatuses, publication } from './db/schema.js';
import {
  certInput, educationInput, experienceInput, groupInput, locale, profileInput, projectInput,
  seoInput, serviceInput, settingsInput, skillInput,
} from './modules/content-schemas.js';

const id = z.uuid();
const resource = z.object({ id });
const stamp = z.iso.datetime();
const listMeta = z.object({ createdAt: stamp, updatedAt: stamp });
const relative = z.string();
const profile = profileInput.partial({ avatarId: true }).extend({
  id: z.literal('profile'), avatarUrl: relative.nullable(), websiteDomain: z.string(),
}).nullable();
const skill = skillInput.extend({ id });
const group = groupInput.extend({ id, skills: z.array(skill).optional() });
const project = projectInput.omit({ media: true, skillIds: true, thumbnailId: true }).extend({
  id, techStack: z.array(z.string()), thumbnailUrl: relative.nullable(), viewsCount: z.number().int(),
  updatedAt: stamp, publishedAt: stamp.nullable(), skillIds: z.array(id).optional(), thumbnailId: id.nullable().optional(),
  media: z.array(z.object({
    id, projectId: id, type: z.enum(['image', 'video']), url: relative,
    assetId: id.nullable().optional(), caption: z.object({ en: z.string(), vi: z.string() }),
    alt: z.object({ en: z.string(), vi: z.string() }), sortOrder: z.number().int(),
  })),
});
const experience = experienceInput.extend({ id, mediaId: id.nullable().optional() });
const education = educationInput.extend({ id, mediaId: id.nullable().optional() });
const cert = certInput.extend({
  id, startDate: z.iso.date().optional(), fileUrl: relative.nullable().optional(),
});
const service = serviceInput.extend({ id, visible: z.boolean() });
const cv = z.object({
  id, locale, version: z.string(), fileName: z.string(), fileUrl: relative, fileSizeBytes: z.number().int(),
  isCurrent: z.boolean(), downloadsCount: z.number().int(), publishedAt: stamp.nullable(),
  status: z.enum(publication).optional(), mediaId: id.optional(), createdAt: stamp.optional(), downloadUrl: relative.nullable(),
});
const media = z.object({
  id, fileName: z.string(), url: relative, mimeType: z.string(), sizeBytes: z.number().int(),
  visibility: z.enum(['public', 'private']), folder: z.string(), createdAt: stamp,
});
const seo = seoInput.partial({ imageId: true }).extend({ id, ogImage: relative.nullable() });
const settings = settingsInput.partial({ logoId: true, faviconId: true, privacyRetentionDays: true }).extend({
  domain: z.string(), locales: z.array(locale), analyticsEnabled: z.boolean(),
  logoUrl: relative.nullable(), faviconUrl: relative.nullable(), maxUploadSizeMb: z.number(),
  allowedUploadTypes: z.array(z.string()), telegramEnabled: z.boolean().optional(), telegramStatus: z.string().optional(),
});
const history = z.object({
  id, inquiryId: id, fromStatus: z.enum(inquiryStatuses).nullable(), toStatus: z.enum(inquiryStatuses),
  note: z.string(), changedAt: stamp,
});
const note = z.object({ id, inquiryId: id, content: z.string(), createdAt: stamp });
const attachment = z.object({
  id, inquiryId: id, fileName: z.string(), mimeType: z.string(), sizeBytes: z.number().int(),
  visibility: z.literal('private'), uploadedAt: stamp, url: relative,
});
const lead = listMeta.extend({
  id, customerId: id, customerName: z.string(), customerEmail: z.email(), customerPhone: z.string().nullable(),
  type: z.enum(['general', 'project_brief']), status: z.enum(inquiryStatuses),
  serviceId: id.nullable(), serviceTitle: z.string().nullable(), brief: z.string(),
  estimatedBudget: z.string().nullable(), desiredTimeline: z.string().nullable(), expectedDeadline: z.iso.date().nullable(),
  notes: z.array(note), statusHistory: z.array(history), attachments: z.array(attachment),
});
const customer = listMeta.extend({
  id, name: z.string(), email: z.email(), phone: z.string().nullable(),
  inquiriesCount: z.number().int().optional(), lastInquiryAt: stamp.nullable().optional(),
});
const notification = z.object({
  id, inquiryId: id, channel: z.enum(['admin', 'telegram']), title: z.string(), message: z.string(),
  status: z.enum(['unread', 'read', 'pending', 'sending', 'sent', 'failed']), attempts: z.number().int(),
  createdAt: stamp, errorCode: z.string().nullable(), nextAttemptAt: stamp.nullable(),
});
const integer = z.number().int().nonnegative();
const dashboard = z.object({
  range: z.enum(['today', '7d', '30d', 'custom']), interval: z.enum(['daily', 'weekly', 'monthly']),
  from: z.iso.date(), to: z.iso.date(), timezone: z.literal('Asia/Ho_Chi_Minh'),
  kpis: z.object({ pageViews: integer, sessions: integer, projectViews: integer, cvDownloads: integer,
    newLeads: integer, conversionRate: z.number().min(0).max(100).nullable() }),
  trafficSeries: z.array(z.object({ date: z.iso.date(), pageViews: integer, sessions: integer, leads: integer })),
  trafficSources: z.array(z.object({ source: z.string(), sessions: integer })),
  devices: z.array(z.object({ device: z.string(), sessions: integer })),
  countries: z.array(z.object({ country: z.string().nullable(), sessions: integer })),
  popularProjects: z.array(z.object({ slug: z.string(), title: z.string(), views: integer })),
  popularServices: z.array(z.object({ serviceId: id, title: z.string(), inquiries: integer })),
  leadsByStatus: z.array(z.object({ status: z.enum(inquiryStatuses), count: integer })),
  recentInquiries: z.array(lead), notifications: z.array(notification),
});
const github = z.object({
  username: z.string().nullable(), profileUrl: z.url().nullable(), available: z.boolean(), fallbackReason: z.string().optional(),
  publicRepos: integer.nullable(), followers: integer.nullable(), recentCommitsCount: integer.nullable(),
  lastUpdatedAt: stamp.nullable(), topLanguages: z.array(z.string()),
  recentRepos: z.array(z.object({
    name: z.string(), description: z.string(), language: z.string().nullable(), stars: integer, updatedAt: stamp, url: z.url(),
  })),
});

const catalog: Record<string, z.ZodType> = {
  projects: project, 'skill-groups': group, 'skill-tree': group, skills: skill, experiences: experience,
  education, certifications: cert, services: service, media, cv, notifications: notification, customers: customer,
  inquiries: lead,
};

export function responseFor(path: string, method: string, paginated: boolean): z.ZodType {
  const admin = path.startsWith('/admin/');
  const parts = path.replace(/^\/admin/, '').split('/').filter(Boolean);
  const [head, tail, action] = parts;
  if (head === 'profile') return profile;
  if (head === 'settings') return settings;
  if (head === 'seo') return !admin ? seo.nullable() : paginated || tail === 'batch' ? z.array(seo) : seo;
  if (head === 'dashboard') return dashboard;
  if (head === 'github') return github;
  if (head === 'sitemap') return z.array(z.object({
    path: z.string(), url: z.url(), lastModified: stamp.nullable(), languages: z.record(z.string(), z.url()),
  }));
  if (head === 'projects' && !admin && tail) return z.object({ project, related: z.array(project) });
  if (head === 'skills' && !admin) return z.array(group);
  if (head === 'inquiries' && action === 'notes') return paginated ? z.array(note) : note;
  if (head === 'inquiries' && action === 'history') return z.array(history);
  const schema = (head ? catalog[head] : undefined) ?? resource;
  return paginated || head === 'skill-tree' || (method === 'put' && !tail) ? z.array(schema) : schema;
}
