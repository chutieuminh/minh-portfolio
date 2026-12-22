import { z } from 'zod';
import { locales, publication } from '../db/schema.js';

export const text = (max = 240, min = 1) => z.string().trim().min(min).max(max);
export const optionalText = (max = 240) => text(max, 0);
export const localized = (max = 240, min = 1) => z.strictObject({ en: text(max, min), vi: text(max, min) });
export const listOfText = (max = 500) => z.array(localized(max)).max(30);
export const slug = z.string().min(1).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const parseUrl = (value: string) => {
  try { return new URL(value); } catch { return null; }
};
export const webUrl = z.string().trim().max(2048).pipe(z.url({ protocol: /^https?$/ })).refine(value => {
  const u = parseUrl(value);
  return Boolean(u && !u.username && !u.password && !value.includes('\\') && ![...value].some(char => char.charCodeAt(0) <= 32 || char.charCodeAt(0) === 127));
}, 'Use an HTTP(S) link without credentials.');
export const githubUrl = webUrl.refine(url => {
  const u = parseUrl(url);
  return Boolean(u && u.origin === 'https://github.com' && u.pathname !== '/');
}, 'Use a public github.com page.');
export const date = z.iso.date();
export const sortOrder = z.number().int().min(0).max(100000).default(0);
export const locale = z.enum(locales);
export const visibility = z.boolean().default(true);
export const category = z.enum(['Full-stack', 'Web App', 'Business', 'Backend', 'UI Engineering']);
export const projectState = z.enum(['planned', 'active', 'completed', 'paused']);
export const routePath = z.string().max(180).regex(/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/);
export const socialLinks = z.array(z.strictObject({ label: text(40), url: webUrl })).max(12);
const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const nullableId = z.uuid().nullable().default(null);

export const profileInput = z.strictObject({
  fullName: text(120), initials: text(8), title: localized(), headline: localized(),
  shortBio: localized(1200), longBio: localized(12000, 0), location: localized(120, 0),
  availability: z.enum(['open_to_work', 'available_for_freelance', 'busy', 'unavailable']),
  availabilityNote: localized(500, 0), focusAreas: localized(500, 0),
  avatarId: nullableId, email: z.union([email, z.literal('')]).default(''),
  phone: optionalText(40).default(''), githubUrl: z.union([githubUrl, z.literal('')]).default(''),
  githubUsername: z.string().regex(/^(?:[\da-z][\da-z-]{0,38})?$/i).default(''),
  linkedinUrl: z.union([webUrl, z.literal('')]).default(''), socialLinks: socialLinks.default([]),
});
export const groupInput = z.strictObject({ name: localized(80), description: localized(500, 0), sortOrder, visible: visibility });
export const skillInput = z.strictObject({ groupId: z.uuid(), name: text(80), sortOrder, visible: visibility });
const dates = { startDate: date, endDate: date.nullable().default(null) };
export const experienceInput = z.strictObject({
  organization: text(150), role: localized(), period: optionalText(100).default(''), location: localized(150, 0),
  summary: localized(3000), responsibilities: listOfText(), outcomes: listOfText(),
  sortOrder, visible: visibility, ...dates, startDate: date.nullable().default(null),
});
export const educationInput = z.strictObject({
  institution: text(150), degree: localized(), field: localized(), period: optionalText(100).default(''),
  details: localized(3000, 0), sortOrder, visible: visibility, ...dates,
});
export const certInput = z.strictObject({
  name: text(150), issuer: text(150), title: localized(150).optional(), description: localized(1200, 0).optional(),
  issueDate: date, endDate: date.nullable().default(null), credentialUrl: webUrl.nullable().default(null),
  mediaId: nullableId, sortOrder, visible: visibility,
});
export const serviceInput = z.strictObject({
  slug, title: localized(), summary: localized(900), description: localized(6000),
  deliverables: listOfText(), processSteps: listOfText(), cta: localized(120, 0).optional(),
  ctaUrl: z.union([routePath, webUrl]).default('/contact'), status: z.enum(publication).default('draft'), sortOrder,
});
export const seoInput = z.strictObject({
  route: routePath.refine(p => !/^\/(?:en\/|vi\/)?(?:admin|api)(?:\/|$)/.test(p), 'Use a public page route.'),
  locale, metaTitle: text(120), metaDescription: text(320),
  canonicalUrl: webUrl.nullable().default(null), imageId: nullableId, noIndex: z.boolean().default(false),
});
export const settingsInput = z.strictObject({
  siteName: text(100), defaultLocale: locale.default('en'), contactEmail: z.union([email, z.literal('')]).default(''),
  featuredProjectsLimit: z.number().int().min(1).max(30).default(6),
  privacyRetentionDays: z.number().int().min(7).max(3650).nullable().default(null),
  logoId: nullableId, faviconId: nullableId, socialLinks: socialLinks.default([]),
  features: z.strictObject({ contact: z.boolean().default(true), github: z.boolean().default(true) })
    .default({ contact: true, github: true }),
});
export const caseStudy = z.strictObject({
  overview: localized(4000, 0), businessProblem: localized(4000, 0), objectives: listOfText(),
  myRole: localized(2500, 0), coreFeatures: listOfText(), systemArchitecture: localized(6000, 0),
  developmentChallenges: listOfText(), solutions: listOfText(), results: listOfText(),
});
const galleryEntry = z.strictObject({
  type: z.enum(['image', 'video']), assetId: z.uuid().optional(), url: webUrl.optional(),
  caption: localized(400, 0), alt: localized(180, 0), sortOrder,
}).refine(item => item.type === 'image' ? Boolean(item.assetId && !item.url) : Boolean(item.assetId) !== Boolean(item.url),
  'Use a public image asset for images, or an uploaded video asset / HTTP(S) link for videos.');
export const projectInput = z.strictObject({
  slug, title: localized(150), summary: localized(1400), category, status: z.enum(publication).default('draft'),
  projectState: projectState.default('completed'), featured: z.boolean().default(false),
  year: z.string().regex(/^(?:19|20)\d{2}$/), role: localized(300, 0),
  skillIds: z.array(z.uuid()).max(40).default([]), thumbnailId: nullableId,
  demoUrl: webUrl.nullable().default(null), githubUrl: githubUrl.nullable().default(null),
  sortOrder, caseStudy, media: z.array(galleryEntry).max(20).default([]),
});
