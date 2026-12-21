import type {
  AdminLoginPayload,
  AdminLoginResult,
  AdminStoreBundle,
  AnalyticsEventPayload,
  CreateInquiryPayload,
  CreateInquiryResult,
  DashboardQueryParams,
  ProjectsQueryParams,
  UpdateInquiryStatusPayload,
} from '@/types/api';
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
  Locale,
  MediaAsset,
  NotificationItem,
  Profile,
  Project,
  SeoEntry,
  ServiceItem,
  SiteSettings,
  SkillGroup,
} from '@/types/domain';
import { isTransitionAllowed, requiresTransitionReason } from '@/lib/crm/transitions';
import { ApiClientError } from './errors';
import { INITIAL_DEV_STORE } from './mock-data';

const DEV_STORE_KEY = 'tnm_dev_mock_store_v1';
const DEV_ADMIN_SESSION_KEY = 'tnm_dev_admin_session_v1';

let memoryStore: AdminStoreBundle | null = null;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function loadStore(): AdminStoreBundle {
  if (memoryStore) return memoryStore;
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(DEV_STORE_KEY);
      if (raw) {
        memoryStore = JSON.parse(raw) as AdminStoreBundle;
        return memoryStore;
      }
    } catch {
      // Fallback to initial seed
    }
  }
  memoryStore = clone(INITIAL_DEV_STORE);
  return memoryStore;
}

function saveStore(store: AdminStoreBundle): void {
  memoryStore = store;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DEV_STORE_KEY, JSON.stringify(store));
    } catch {
      // Ignore quota errors
    }
  }
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function ensureAdminSession(): AdminUser {
  if (typeof window === 'undefined') {
    throw new ApiClientError('Unauthorized', 401, 'UNAUTHORIZED');
  }
  const raw = window.localStorage.getItem(DEV_ADMIN_SESSION_KEY);
  if (!raw) {
    throw new ApiClientError('Authentication required.', 401, 'UNAUTHORIZED');
  }
  return JSON.parse(raw) as AdminUser;
}

function recomputeDashboard(store: AdminStoreBundle, range: DashboardQueryParams['range']): DashboardData {
  const statusCounts = new Map<Inquiry['status'], number>([
    ['new', 0],
    ['consulting', 0],
    ['quoted', 0],
    ['in_progress', 0],
    ['completed', 0],
    ['cancelled', 0],
  ]);

  const serviceCounts = new Map<string, { title: string; count: number }>();

  for (const inq of store.inquiries) {
    statusCounts.set(inq.status, (statusCounts.get(inq.status) ?? 0) + 1);
    if (inq.serviceId) {
      const prev = serviceCounts.get(inq.serviceId);
      serviceCounts.set(inq.serviceId, {
        title: inq.serviceTitle ?? inq.serviceId,
        count: (prev?.count ?? 0) + 1,
      });
    }
  }

  const sessions = store.dashboard.kpis.sessions;
  const leadsCount = store.inquiries.length;
  const conversionRate = sessions > 0 ? Number(((leadsCount / sessions) * 100).toFixed(2)) : null;

  return {
    ...store.dashboard,
    range,
    kpis: {
      ...store.dashboard.kpis,
      newLeads: leadsCount,
      projectViews: store.projects.reduce((acc, p) => acc + p.viewsCount, 0),
      cvDownloads: store.cvVersions.reduce((acc, c) => acc + c.downloadsCount, 0),
      conversionRate,
    },
    popularProjects: store.projects
      .filter((p) => p.status === 'published')
      .map((p) => ({ slug: p.slug, title: p.title.en, views: p.viewsCount }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 5),
    popularServices: Array.from(serviceCounts.entries()).map(([serviceId, v]) => ({
      serviceId,
      title: v.title,
      inquiries: v.count,
    })),
    leadsByStatus: Array.from(statusCounts.entries()).map(([status, count]) => ({
      status,
      count,
    })),
    recentInquiries: store.inquiries.slice(0, 6),
    notifications: store.notifications.slice(0, 8),
  };
}

export const mockAdapter = {
  async getProfile(): Promise<Profile> {
    return clone(loadStore().profile);
  },

  async getSkillGroups(): Promise<SkillGroup[]> {
    return clone(loadStore().skillGroups)
      .filter((g) => g.visible)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async getProjects(params?: ProjectsQueryParams): Promise<Project[]> {
    const store = loadStore();
    let list = clone(store.projects).filter((p) => p.status === 'published');

    if (params?.featured) {
      list = list.filter((p) => p.featured);
    }
    if (params?.category && params.category !== 'all') {
      list = list.filter((p) => p.category === params.category);
    }
    if (params?.tech && params.tech !== 'all') {
      const target = params.tech.toLowerCase();
      list = list.filter((p) => p.techStack.some((t) => t.toLowerCase() === target));
    }
    if (params?.search?.trim()) {
      const q = params.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.en.toLowerCase().includes(q) ||
          p.title.vi.toLowerCase().includes(q) ||
          p.summary.en.toLowerCase().includes(q) ||
          p.summary.vi.toLowerCase().includes(q) ||
          p.techStack.some((t) => t.toLowerCase().includes(q)),
      );
    }
    return list.sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async getProjectBySlug(slug: string): Promise<{ project: Project; related: Project[] }> {
    const store = loadStore();
    const project = store.projects.find((p) => p.slug === slug && p.status === 'published');
    if (!project) {
      throw new ApiClientError('Project not found.', 404, 'NOT_FOUND');
    }
    const related = store.projects
      .filter(
        (p) =>
          p.status === 'published' &&
          p.slug !== project.slug &&
          (p.category === project.category ||
            p.techStack.some((t) => project.techStack.includes(t))),
      )
      .slice(0, 3);
    return { project: clone(project), related: clone(related) };
  },

  async getExperiences(): Promise<{
    experiences: ExperienceItem[];
    education: EducationItem[];
    certifications: CertificationItem[];
  }> {
    const store = loadStore();
    return {
      experiences: clone(store.experiences).sort((a, b) => a.sortOrder - b.sortOrder),
      education: clone(store.education).sort((a, b) => a.sortOrder - b.sortOrder),
      certifications: clone(store.certifications).sort((a, b) => a.sortOrder - b.sortOrder),
    };
  },

  async getServices(): Promise<ServiceItem[]> {
    return clone(loadStore().services)
      .filter((s) => s.visible)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async getCv(locale: Locale): Promise<CvVersion | null> {
    const store = loadStore();
    const current = store.cvVersions.find((c) => c.locale === locale && c.isCurrent);
    return current ? clone(current) : null;
  },

  async recordCvDownload(locale: Locale): Promise<{ downloadUrl: string | null }> {
    const store = loadStore();
    const current = store.cvVersions.find((c) => c.locale === locale && c.isCurrent);
    if (!current || !current.fileUrl) {
      throw new ApiClientError('CV PDF is not published for this language yet.', 404, 'CV_NOT_FOUND');
    }
    current.downloadsCount += 1;
    saveStore(store);
    return { downloadUrl: current.fileUrl };
  },

  async getGitHubActivity(): Promise<GitHubActivityData> {
    return clone(loadStore().github);
  },

  async createInquiry(
    payload: CreateInquiryPayload,
    onProgress?: (percent: number) => void,
  ): Promise<CreateInquiryResult> {
    if (payload.honeypot) {
      throw new ApiClientError('Spam check failed.', 400, 'SPAM_DETECTED');
    }

    if (onProgress) {
      onProgress(25);
      await new Promise((r) => setTimeout(r, 150));
      onProgress(70);
      await new Promise((r) => setTimeout(r, 150));
      onProgress(100);
    }

    const store = loadStore();
    const now = new Date().toISOString();

    // BR11: One customer may have multiple inquiries; check by email, do not merge solely by name
    let customer = store.customers.find(
      (c) => c.email.toLowerCase() === payload.email.trim().toLowerCase(),
    );
    if (!customer) {
      customer = {
        id: uid('cust'),
        name: payload.fullName.trim(),
        email: payload.email.trim(),
        phone: payload.phone?.trim() || null,
        inquiriesCount: 1,
        createdAt: now,
        lastInquiryAt: now,
      };
      store.customers.unshift(customer);
    } else {
      customer.inquiriesCount += 1;
      customer.lastInquiryAt = now;
    }

    const service = store.services.find((s) => s.id === payload.serviceId);
    const inquiryId = uid('inq');

    const newInquiry: Inquiry = {
      id: inquiryId,
      customerId: customer.id,
      customerName: payload.fullName.trim(),
      customerEmail: payload.email.trim(),
      customerPhone: payload.phone?.trim() || null,
      serviceId: service?.id ?? null,
      serviceTitle: service?.title.en ?? null,
      type: payload.type,
      status: 'new',
      brief: payload.brief.trim(),
      estimatedBudget: payload.estimatedBudget?.trim() || null,
      desiredTimeline: payload.desiredTimeline?.trim() || null,
      createdAt: now,
      updatedAt: now,
      attachments: (payload.files ?? []).map((f) => ({
        id: uid('att'),
        inquiryId,
        fileName: f.name,
        mimeType: f.type || 'application/octet-stream',
        sizeBytes: f.size,
        visibility: 'private' as const,
        uploadedAt: now,
      })),
      notes: [],
      statusHistory: [
        {
          id: uid('hist'),
          inquiryId,
          fromStatus: null,
          toStatus: 'new',
          note: 'Submitted via public website',
          changedAt: now,
        },
      ],
    };

    store.inquiries.unshift(newInquiry);
    store.notifications.unshift({
      id: uid('notif'),
      inquiryId,
      channel: 'admin',
      title: 'New Lead Received',
      message: `${newInquiry.customerName} submitted a ${newInquiry.serviceTitle ?? 'General'} inquiry.`,
      status: 'unread',
      attempts: 1,
      createdAt: now,
    });
    saveStore(store);

    return { inquiryId, status: 'new', receivedAt: now };
  },

  async trackEvent(payload: AnalyticsEventPayload): Promise<void> {
    const store = loadStore();
    if (payload.eventType === 'page_view') {
      store.dashboard.kpis.pageViews += 1;
      if (store.dashboard.kpis.sessions === 0) {
        store.dashboard.kpis.sessions = 1;
      }
      const lastPoint = store.dashboard.trafficSeries[store.dashboard.trafficSeries.length - 1];
      if (lastPoint) {
        lastPoint.pageViews += 1;
        lastPoint.sessions = Math.max(lastPoint.sessions, 1);
      }
    }
    if (payload.eventType === 'project_view' && payload.entityId) {
      const project = store.projects.find((p) => p.slug === payload.entityId);
      if (project) project.viewsCount += 1;
    }
    saveStore(store);
  },

  // --- Admin Auth ---
  async adminLogin(payload: AdminLoginPayload): Promise<AdminLoginResult> {
    if (!payload.email.includes('@') || payload.password.length < 6) {
      throw new ApiClientError('Invalid credentials.', 401, 'INVALID_CREDENTIALS');
    }
    const user: AdminUser = {
      id: 'admin-owner',
      email: payload.email.trim(),
      name: 'Trần Ngọc Minh',
      role: 'owner',
    };
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(DEV_ADMIN_SESSION_KEY, JSON.stringify(user));
    }
    return { user };
  },

  async adminLogout(): Promise<void> {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(DEV_ADMIN_SESSION_KEY);
    }
  },

  async getAdminSession(): Promise<AdminUser | null> {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(DEV_ADMIN_SESSION_KEY);
    return raw ? (JSON.parse(raw) as AdminUser) : null;
  },

  // --- Admin Dashboard & Resources ---
  async getDashboard(params: DashboardQueryParams): Promise<DashboardData> {
    ensureAdminSession();
    const store = loadStore();
    return clone(recomputeDashboard(store, params.range));
  },

  async getAdminBundle(): Promise<AdminStoreBundle> {
    ensureAdminSession();
    const store = loadStore();
    return clone({
      ...store,
      dashboard: recomputeDashboard(store, store.dashboard.range),
    });
  },

  async updateProfile(profile: Profile): Promise<Profile> {
    ensureAdminSession();
    const store = loadStore();
    store.profile = clone(profile);
    saveStore(store);
    return clone(store.profile);
  },

  async saveProject(project: Project): Promise<Project> {
    ensureAdminSession();
    const store = loadStore();
    // BR04: Slug must be unique
    const duplicate = store.projects.find((p) => p.slug === project.slug && p.id !== project.id);
    if (duplicate) {
      throw new ApiClientError('Project slug already exists.', 422, 'DUPLICATE_SLUG');
    }
    // BR05: Featured only allowed for Published projects
    const normalized: Project = {
      ...project,
      featured: project.status === 'published' ? project.featured : false,
      updatedAt: new Date().toISOString(),
    };
    const idx = store.projects.findIndex((p) => p.id === project.id);
    if (idx >= 0) {
      store.projects[idx] = normalized;
    } else {
      store.projects.unshift({ ...normalized, id: project.id || uid('proj') });
    }
    saveStore(store);
    return clone(normalized);
  },

  async deleteProject(id: string): Promise<void> {
    ensureAdminSession();
    const store = loadStore();
    store.projects = store.projects.filter((p) => p.id !== id);
    saveStore(store);
  },

  async saveSkillGroups(groups: SkillGroup[]): Promise<SkillGroup[]> {
    ensureAdminSession();
    const store = loadStore();
    store.skillGroups = clone(groups);
    saveStore(store);
    return clone(store.skillGroups);
  },

  async saveExperiences(items: ExperienceItem[]): Promise<ExperienceItem[]> {
    ensureAdminSession();
    const store = loadStore();
    store.experiences = clone(items);
    saveStore(store);
    return clone(store.experiences);
  },

  async saveEducation(items: EducationItem[]): Promise<EducationItem[]> {
    ensureAdminSession();
    const store = loadStore();
    store.education = clone(items);
    saveStore(store);
    return clone(store.education);
  },

  async saveCertifications(items: CertificationItem[]): Promise<CertificationItem[]> {
    ensureAdminSession();
    const store = loadStore();
    store.certifications = clone(items);
    saveStore(store);
    return clone(store.certifications);
  },

  async saveServices(items: ServiceItem[]): Promise<ServiceItem[]> {
    ensureAdminSession();
    const store = loadStore();
    store.services = clone(items);
    saveStore(store);
    return clone(store.services);
  },

  async publishCvVersion(cv: Omit<CvVersion, 'id' | 'downloadsCount'>): Promise<CvVersion[]> {
    ensureAdminSession();
    const store = loadStore();
    // BR06: At most one current CV per locale, swapped atomically
    store.cvVersions = store.cvVersions.map((item) =>
      item.locale === cv.locale ? { ...item, isCurrent: false } : item,
    );
    store.cvVersions.unshift({
      ...cv,
      id: uid('cv'),
      isCurrent: true,
      downloadsCount: 0,
      publishedAt: new Date().toISOString(),
    });
    saveStore(store);
    return clone(store.cvVersions);
  },

  async updateInquiryStatus(
    inquiryId: string,
    payload: UpdateInquiryStatusPayload,
  ): Promise<Inquiry> {
    ensureAdminSession();
    const store = loadStore();
    const inquiry = store.inquiries.find((i) => i.id === inquiryId);
    if (!inquiry) {
      throw new ApiClientError('Inquiry not found.', 404, 'NOT_FOUND');
    }
    if (!isTransitionAllowed(inquiry.status, payload.status)) {
      throw new ApiClientError(
        `Transition from "${inquiry.status}" to "${payload.status}" is not allowed.`,
        422,
        'INVALID_TRANSITION',
      );
    }
    if (requiresTransitionReason(inquiry.status, payload.status) && !payload.note?.trim()) {
      throw new ApiClientError(
        'A reason or note is required for this status transition.',
        422,
        'REASON_REQUIRED',
      );
    }

    const now = new Date().toISOString();
    const prevStatus = inquiry.status;
    inquiry.status = payload.status;
    inquiry.updatedAt = now;
    inquiry.statusHistory.unshift({
      id: uid('hist'),
      inquiryId: inquiry.id,
      fromStatus: prevStatus,
      toStatus: payload.status,
      note: payload.note?.trim() || `Changed from ${prevStatus} to ${payload.status}`,
      changedAt: now,
    });
    saveStore(store);
    return clone(inquiry);
  },

  async addInquiryNote(inquiryId: string, content: string): Promise<Inquiry> {
    ensureAdminSession();
    const store = loadStore();
    const inquiry = store.inquiries.find((i) => i.id === inquiryId);
    if (!inquiry) {
      throw new ApiClientError('Inquiry not found.', 404, 'NOT_FOUND');
    }
    inquiry.notes.unshift({
      id: uid('note'),
      inquiryId: inquiry.id,
      content: content.trim(),
      createdAt: new Date().toISOString(),
    });
    saveStore(store);
    return clone(inquiry);
  },

  async addMediaAsset(asset: Omit<MediaAsset, 'id' | 'createdAt'>): Promise<MediaAsset> {
    ensureAdminSession();
    const store = loadStore();
    const created = {
      ...asset,
      id: uid('med'),
      createdAt: new Date().toISOString(),
    };
    store.media.unshift(created);
    saveStore(store);
    return clone(created);
  },

  async deleteMediaAsset(id: string): Promise<MediaAsset[]> {
    ensureAdminSession();
    const store = loadStore();
    store.media = store.media.filter((m) => m.id !== id);
    saveStore(store);
    return clone(store.media);
  },

  async saveSeoEntries(entries: SeoEntry[]): Promise<SeoEntry[]> {
    ensureAdminSession();
    const store = loadStore();
    store.seo = clone(entries);
    saveStore(store);
    return clone(store.seo);
  },

  async saveSettings(settings: SiteSettings): Promise<SiteSettings> {
    ensureAdminSession();
    const store = loadStore();
    store.settings = clone(settings);
    saveStore(store);
    return clone(store.settings);
  },

  async retryNotification(id: string): Promise<NotificationItem[]> {
    ensureAdminSession();
    const store = loadStore();
    const target = store.notifications.find((n) => n.id === id);
    if (target) {
      target.attempts += 1;
      target.status = 'sent';
    }
    saveStore(store);
    return clone(store.notifications);
  },

  async getCustomers(): Promise<Customer[]> {
    ensureAdminSession();
    return clone(loadStore().customers);
  },
};
