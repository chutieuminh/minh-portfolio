export type Locale = 'en' | 'vi';

export type LocalizedText = {
  en: string;
  vi: string;
};

export type AvailabilityStatus = 'open_to_work' | 'available_for_freelance' | 'busy' | 'unavailable';

export type ProjectStatus = 'draft' | 'published' | 'archived';

export type ProjectCategory = 'Full-stack' | 'Web App' | 'Business' | 'Backend' | 'UI Engineering';

export type InquiryStatus =
  | 'new'
  | 'consulting'
  | 'quoted'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type InquiryType = 'general' | 'project_brief';

export interface SocialLink { label: string; url: string }
export type MediaVisibility = 'public' | 'private';

export interface Profile {
  id: string;
  fullName: string;
  initials: string;
  title: LocalizedText;
  headline: LocalizedText;
  shortBio: LocalizedText;
  longBio: LocalizedText;
  location: LocalizedText;
  availability: AvailabilityStatus;
  availabilityNote: LocalizedText;
  focusAreas: LocalizedText;
  avatarUrl: string | null;
  avatarId?: string | null;
  socialLinks?: SocialLink[];
  email: string;
  phone: string;
  githubUrl: string;
  githubUsername: string;
  linkedinUrl: string;
  websiteDomain: string;
  isPlaceholder?: boolean;
}

export interface SkillItem {
  id: string;
  groupId: string;
  name: string;
  sortOrder: number;
  visible: boolean;
}

export interface SkillGroup {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  sortOrder: number;
  visible: boolean;
  skills: SkillItem[];
}

export interface ProjectMedia {
  id: string;
  projectId: string;
  assetId?: string | null;
  type: 'image' | 'video';
  url: string;
  caption: LocalizedText;
  alt: LocalizedText;
  sortOrder: number;
}

export interface ProjectCaseStudy {
  overview: LocalizedText;
  businessProblem: LocalizedText;
  objectives: LocalizedText[];
  myRole: LocalizedText;
  coreFeatures: LocalizedText[];
  systemArchitecture: LocalizedText;
  developmentChallenges: LocalizedText[];
  solutions: LocalizedText[];
  results: LocalizedText[];
}

export interface Project {
  id: string;
  slug: string;
  title: LocalizedText;
  summary: LocalizedText;
  category: ProjectCategory;
  status: ProjectStatus;
  featured: boolean;
  projectState?: 'planned' | 'active' | 'completed' | 'paused';
  skillIds?: string[];
  thumbnailId?: string | null;
  publishedAt?: string | null;
  year: string;
  role: LocalizedText;
  techStack: string[];
  thumbnailUrl: string | null;
  demoUrl: string | null;
  githubUrl: string | null;
  viewsCount: number;
  sortOrder: number;
  isPlaceholder?: boolean;
  caseStudy: ProjectCaseStudy;
  media: ProjectMedia[];
  updatedAt: string;
}

export interface ExperienceItem {
  id: string;
  organization: string;
  role: LocalizedText;
  period: string;
  startDate?: string | null;
  endDate?: string | null;
  visible?: boolean;
  location: LocalizedText;
  summary: LocalizedText;
  responsibilities: LocalizedText[];
  outcomes: LocalizedText[];
  sortOrder: number;
  isPlaceholder?: boolean;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: LocalizedText;
  field: LocalizedText;
  period: string;
  startDate?: string;
  endDate?: string | null;
  visible?: boolean;
  details: LocalizedText;
  sortOrder: number;
  isPlaceholder?: boolean;
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  issueDate: string;
  startDate?: string;
  endDate?: string | null;
  visible?: boolean;
  mediaId?: string | null;
  fileUrl?: string | null;
  credentialUrl: string | null;
  sortOrder: number;
  isPlaceholder?: boolean;
}

export interface ServiceItem {
  id: string;
  slug: string;
  title: LocalizedText;
  summary: LocalizedText;
  description: LocalizedText;
  status?: ProjectStatus;
  cta?: LocalizedText;
  ctaUrl?: string;
  deliverables: LocalizedText[];
  processSteps: LocalizedText[];
  visible: boolean;
  sortOrder: number;
}

export interface CvVersion {
  id: string;
  locale: Locale;
  version: string;
  fileName: string;
  fileUrl: string | null;
  fileSizeBytes: number;
  isCurrent: boolean;
  downloadsCount: number;
  status?: ProjectStatus;
  publishedAt: string | null;
}

export interface GitHubActivityData {
  username: string | null;
  profileUrl: string | null;
  available: boolean;
  fallbackReason?: string;
  publicRepos: number | null;
  followers: number | null;
  recentCommitsCount: number | null;
  lastUpdatedAt: string | null;
  topLanguages: string[];
  recentRepos: Array<{
    name: string;
    description: string;
    language: string | null;
    stars: number;
    updatedAt: string;
    url: string;
  }>;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  inquiriesCount: number;
  createdAt: string;
  lastInquiryAt: string | null;
}

export interface InquiryStatusHistoryItem {
  id: string;
  inquiryId: string;
  fromStatus: InquiryStatus | null;
  toStatus: InquiryStatus;
  note: string;
  changedAt: string;
}

export interface InquiryNote {
  id: string;
  inquiryId: string;
  content: string;
  createdAt: string;
}

export interface InquiryAttachment {
  id: string;
  inquiryId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  visibility: 'private';
  uploadedAt: string;
  url?: string;
}

export interface Inquiry {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  serviceId: string | null;
  serviceTitle: string | null;
  type: InquiryType;
  status: InquiryStatus;
  brief: string;
  estimatedBudget: string | null;
  desiredTimeline: string | null;
  createdAt: string;
  updatedAt: string;
  attachments: InquiryAttachment[];
  notes: InquiryNote[];
  statusHistory: InquiryStatusHistoryItem[];
}

export interface MediaAsset {
  id: string;
  fileName: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  visibility: MediaVisibility;
  folder: 'projects' | 'profile' | 'cv' | 'inquiries' | 'general' | 'certifications';
  createdAt: string;
}

export interface SeoEntry {
  id: string;
  route: string;
  locale: Locale;
  metaTitle: string;
  metaDescription: string;
  ogImage: string | null;
  noIndex: boolean;
  imageId?: string | null;
  canonicalUrl?: string | null;
}

export interface SiteSettings {
  siteName: string;
  domain: string;
  defaultLocale: Locale;
  contactEmail: string;
  telegramEnabled: boolean;
  telegramStatus: 'configured' | 'connected' | 'not_configured' | 'error';
  maxUploadSizeMb: number;
  allowedUploadTypes: string[];
  privacyRetentionDays: number | null;
  logoId?: string | null;
  logoUrl?: string | null;
  faviconUrl?: string | null;
  faviconId?: string | null;
  socialLinks?: SocialLink[];
  features?: { contact: boolean; github: boolean };
  featuredProjectsLimit: number;
}

export type PublicSettings = Pick<SiteSettings,
  "siteName" | "domain" | "defaultLocale" | "contactEmail" | "logoUrl" | "faviconUrl" | "socialLinks" | "features">;

export interface NotificationItem {
  id: string;
  inquiryId: string | null;
  channel: 'admin' | 'telegram';
  title: string;
  message: string;
  status: 'unread' | 'read' | 'pending' | 'sending' | 'sent' | 'failed';
  attempts: number;
  createdAt: string;
}

export interface DashboardKPIs {
  pageViews: number;
  sessions: number;
  projectViews: number;
  cvDownloads: number;
  newLeads: number;
  conversionRate: number | null; // null => N/A when sessions === 0
}

export interface DashboardData {
  range: 'today' | '7d' | '30d' | 'custom';
  timezone: 'Asia/Ho_Chi_Minh';
  kpis: DashboardKPIs;
  trafficSeries: Array<{
    date: string;
    pageViews: number;
    sessions: number;
    leads: number;
  }>;
  trafficSources: Array<{
    source: string;
    sessions: number;
  }>;
  devices: Array<{
    device: string;
    sessions: number;
  }>;
  popularProjects: Array<{
    slug: string;
    title: string;
    views: number;
  }>;
  popularServices: Array<{
    serviceId: string;
    title: string;
    inquiries: number;
  }>;
  leadsByStatus: Array<{
    status: InquiryStatus;
    count: number;
  }>;
  recentInquiries: Inquiry[];
  notifications: NotificationItem[];
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'owner';
}
