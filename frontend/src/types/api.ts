import type {
  AdminUser,
  CertificationItem,
  Customer,
  CvVersion,
  DashboardData,
  EducationItem,
  ExperienceItem,
  GitHubActivityData,
  Inquiry,
  InquiryStatus,
  InquiryType,
  Locale,
  MediaAsset,
  NotificationItem,
  Profile,
  Project,
  ProjectCategory,
  ProjectStatus,
  SeoEntry,
  ServiceItem,
  SiteSettings,
  SkillGroup,
} from './domain';

export interface ApiMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: ApiMeta;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface ProjectsQueryParams {
  locale?: Locale;
  search?: string;
  tech?: string;
  category?: ProjectCategory | 'all';
  status?: ProjectStatus | 'all';
  featured?: boolean;
  page?: number;
  limit?: number;
}

export interface CreateInquiryPayload {
  fullName: string;
  email: string;
  phone?: string;
  serviceId?: string;
  type: InquiryType;
  brief: string;
  estimatedBudget?: string;
  desiredTimeline?: string;
  expectedDeadline?: string;
  privacyAccepted: boolean;
  honeypot?: string;
  files?: File[];
}

export interface CreateInquiryResult {
  inquiryId: string;
  status: InquiryStatus;
  receivedAt: string;
}

export interface AnalyticsEventPayload {
  eventType: 'page_view' | 'project_view' | 'cv_download' | 'cta_click';
  entityId?: string;
  route: string;
  locale: Locale;
  referrer?: string;
  utmSource?: string;
}

export interface AdminLoginPayload {
  email: string;
  password: string;
}

export interface AdminLoginResult {
  user: AdminUser;
}

export interface UpdateInquiryStatusPayload {
  status: InquiryStatus;
  note?: string;
}

export interface DashboardQueryParams {
  range: 'today' | '7d' | '30d' | 'custom';
  from?: string;
  to?: string;
  interval?: 'daily' | 'weekly' | 'monthly';
}

export interface PublicBundle {
  profile: Profile;
  skillGroups: SkillGroup[];
  projects: Project[];
  experiences: ExperienceItem[];
  education: EducationItem[];
  certifications: CertificationItem[];
  services: ServiceItem[];
  cvVersions: CvVersion[];
  github: GitHubActivityData;
}

export interface AdminStoreBundle extends PublicBundle {
  customers: Customer[];
  inquiries: Inquiry[];
  media: MediaAsset[];
  seo: SeoEntry[];
  settings: SiteSettings;
  notifications: NotificationItem[];
  dashboard: DashboardData;
}
