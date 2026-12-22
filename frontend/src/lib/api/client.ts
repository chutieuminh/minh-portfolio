import type {
  AdminLoginPayload, AdminLoginResult, AnalyticsEventPayload, ApiResponse, CreateInquiryPayload,
  CreateInquiryResult, DashboardQueryParams, ProjectsQueryParams, UpdateInquiryStatusPayload,
} from '@/types/api';
import type {
  AdminUser, CertificationItem, Customer, CvVersion, DashboardData, EducationItem, ExperienceItem,
  GitHubActivityData, Inquiry, Locale, MediaAsset, NotificationItem, Profile, Project, SeoEntry,
  ServiceItem, SiteSettings, SkillGroup, SkillItem,
} from '@/types/domain';
import { API_BASE_URL, SITE_URL, USE_MOCK_API } from './config';
import { ApiClientError, mapHttpStatusMessage } from './errors';
import { mockAdapter } from './mock-adapter';

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = new URL(API_BASE_URL.replace(/\/+$/, '') + path,
    typeof window === 'undefined' ? SITE_URL : window.location.origin);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
  }
  return url.toString();
}
const GET_CACHE_TTL_MS = 120_000;
const VIEW_CACHE_TTL_MS = 180_000;
const getResponseCache = new Map<string, { expiresAt: number; payload: unknown }>();
const inflightGetRequests = new Map<string, Promise<unknown>>();
const viewCache = new Map<string, { expiresAt: number; value: unknown }>();

export function peekViewCache<T>(key: string): T | undefined {
  const hit = viewCache.get(key);
  if (!hit) return undefined;
  if (hit.expiresAt <= Date.now()) {
    viewCache.delete(key);
    return undefined;
  }
  return hit.value as T;
}

export function setViewCache<T>(key: string, value: T): T {
  viewCache.set(key, { expiresAt: Date.now() + VIEW_CACHE_TTL_MS, value });
  return value;
}

let cacheEpoch = 0;

export function clearApiCache(): void {
  cacheEpoch += 1;
  getResponseCache.clear();
  inflightGetRequests.clear();
  viewCache.clear();
}

function formatApiErrorMessage(status: number, error?: { message?: string; details?: Array<{ field?: string; message: string }> }): string {
  const details = error?.details;
  if (details?.length) {
    return details.map(({ field, message }) => (field ? field + ' — ' + message : message)).join(' · ');
  }
  return mapHttpStatusMessage(status, error?.message);
}

type ApiSuccess<T> = Extract<ApiResponse<T>, { success: true }>;

async function fetchEnvelope<T>(path: string, options: RequestOptions = {}): Promise<ApiSuccess<T> | undefined> {
  const { body, query, headers, ...rest } = options;
  const method = (rest.method ?? 'GET').toUpperCase();
  const url = buildUrl(path, query);
  const canCache = method === 'GET' && path !== '/admin/auth/session';

  if (method !== 'GET') {
    if (path !== '/analytics/events') {
      clearApiCache();
    }
  } else if (canCache) {
    const cached = getResponseCache.get(url);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.payload as ApiSuccess<T> | undefined;
    }
    const inflight = inflightGetRequests.get(url);
    if (inflight) {
      return inflight as Promise<ApiSuccess<T> | undefined>;
    }
  }

  const requestEpoch = cacheEpoch;

  const execute = async (): Promise<ApiSuccess<T> | undefined> => {
    const sendingForm = body instanceof FormData;
    const requestHeaders = new Headers(headers);
    requestHeaders.set('Accept', 'application/json');
    if (body !== undefined && !sendingForm) requestHeaders.set('Content-Type', 'application/json');

    const response = await fetch(url, {
      ...rest, credentials: 'include', headers: requestHeaders,
      body: sendingForm ? body : body === undefined ? undefined : JSON.stringify(body),
    });
    if (response.status === 204) return undefined;
    const payload = await response.json().catch(() => null) as ApiResponse<T> | null;
    if (!response.ok || !payload?.success) {
      const error = payload && !payload.success ? payload.error : undefined;
      const details = error?.details;
      const message = formatApiErrorMessage(response.status, error);
      throw new ApiClientError(message, response.status, error?.code ?? 'HTTP_' + response.status, details);
    }
    if (canCache && requestEpoch === cacheEpoch) {
      getResponseCache.set(url, { expiresAt: Date.now() + GET_CACHE_TTL_MS, payload });
    }
    return payload;
  };

  if (!canCache) {
    return execute();
  }

  const promise = execute().finally(() => {
    inflightGetRequests.delete(url);
  });
  inflightGetRequests.set(url, promise);
  return promise;
}
async function request<T>(path: string, options?: RequestOptions): Promise<T> {
  return (await fetchEnvelope<T>(path, options))?.data as T;
}
async function list<T>(path: string, query?: RequestOptions['query']): Promise<T[]> {
  const rows: T[] = [];
  let page = 1;
  for (;;) {
    const envelope = await fetchEnvelope<T[]>(path, { query: { ...query, page, limit: 100 } });
    rows.push(...(envelope?.data ?? []));
    if (page >= (envelope?.meta?.totalPages ?? 1)) return rows;
    page++;
  }
}

const empty = () => ({ en: '', vi: '' });
const profileTemplate = (): Profile => ({
  id: 'profile', fullName: 'Trần Ngọc Minh', initials: 'TNM',
  title: { en: 'Full-stack Web Developer', vi: 'Lập trình viên Web Full-stack' },
  headline: empty(), shortBio: empty(), longBio: empty(), location: empty(),
  availability: 'unavailable', availabilityNote: empty(), focusAreas: empty(), avatarUrl: null,
  email: '', phone: '', githubUrl: '', githubUsername: '', linkedinUrl: '', websiteDomain: new URL(SITE_URL).hostname,
});
const uuid = (value?: string) => value && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value) ? value : undefined;
const withoutEmptyPairs = (items: { en: string; vi: string }[]) =>
  items
    .filter(item => item.en.trim() || item.vi.trim())
    .map(item => ({
      en: item.en.trim() || item.vi.trim(),
      vi: item.vi.trim() || item.en.trim(),
    }));
const removed = (initial: { id: string }[], current: { id: string }[]) =>
  initial.filter(row => !current.some(item => item.id === row.id)).flatMap(row => uuid(row.id) ?? []);

async function saveEntries<T extends { id: string }>(
  resource: string,
  values: T[],
  baseline: T[],
  data: (value: T) => object,
) {
  return request<T[]>('/admin/' + resource, {
    method: 'PUT',
    body: { items: values.map(value => ({ id: uuid(value.id), data: data(value) })), removeIds: removed(baseline, values) },
  });
}

function uploadInquiryWithProgress(
  payload: CreateInquiryPayload, idempotencyKey: string, onProgress?: (percent: number) => void,
): Promise<CreateInquiryResult> {
  return new Promise((resolve, reject) => {
    const { files, ...fields } = payload;
    const formData = new FormData();
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined && value !== '') formData.append(key, String(value));
    }
    for (const file of files ?? []) formData.append('files', file);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', buildUrl('/inquiries'));
    xhr.withCredentials = true;
    xhr.timeout = 60_000;
    xhr.setRequestHeader('Idempotency-Key', idempotencyKey);
    xhr.upload.onprogress = event => {
      if (event.lengthComputable) onProgress?.(Math.round(event.loaded / event.total * 100));
    };
    xhr.onload = () => {
      let parsed: ApiResponse<CreateInquiryResult> | null = null;
      try { parsed = JSON.parse(xhr.responseText) as ApiResponse<CreateInquiryResult>; } catch {}
      if (xhr.status >= 200 && xhr.status < 300 && parsed?.success) resolve(parsed.data);
      else {
        const error = parsed && !parsed.success ? parsed.error : undefined;
        reject(new ApiClientError(formatApiErrorMessage(xhr.status, error),
          xhr.status || 500, error?.code ?? 'HTTP_' + xhr.status, error?.details));
      }
    };
    xhr.onerror = xhr.ontimeout = () => reject(new ApiClientError('The response was unavailable. You can retry this submission.', 0, 'NETWORK_ERROR'));
    xhr.send(formData);
  });
}

export const apiClient = {
  async getProfile(locale: Locale = 'en') {
    if (USE_MOCK_API) return mockAdapter.getProfile();
    return await request<Profile | null>('/profile', { query: { locale } }) ?? profileTemplate();
  },
  getSkillGroups(locale: Locale = 'en') {
    return USE_MOCK_API ? mockAdapter.getSkillGroups() : list<SkillGroup>('/skills', { locale });
  },
  getProjects(params?: ProjectsQueryParams) {
    if (USE_MOCK_API) return mockAdapter.getProjects(params);
    const query = { ...params };
    return params?.page || params?.limit || params?.featured
      ? request<Project[]>('/projects', { query }) : list<Project>('/projects', query);
  },
  getProjectBySlug(slug: string, locale: Locale = 'en') {
    if (USE_MOCK_API) return mockAdapter.getProjectBySlug(slug);
    return request<{ project: Project; related: Project[] }>('/projects/' + encodeURIComponent(slug), { query: { locale } });
  },
  async getExperiences(locale: Locale = 'en') {
    if (USE_MOCK_API) return mockAdapter.getExperiences();
    const [experiences, education, certifications] = await Promise.all([
      list<ExperienceItem>('/experiences', { locale }), list<EducationItem>('/education', { locale }),
      list<CertificationItem>('/certifications', { locale }),
    ]);
    return { experiences, education, certifications };
  },
  getServices(locale: Locale = 'en') {
    return USE_MOCK_API ? mockAdapter.getServices() : list<ServiceItem>('/services', { locale });
  },
  async getCv(locale: Locale): Promise<CvVersion | null> {
    if (USE_MOCK_API) return mockAdapter.getCv(locale);
    try { return await request<CvVersion>('/cv/' + locale); }
    catch (error) { if (error instanceof ApiClientError && error.isNotFound) return null; throw error; }
  },
  getCvDownloadUrl(locale: Locale) { return buildUrl('/cv/' + locale + '/download'); },
  async recordCvDownload(locale: Locale) {
    if (USE_MOCK_API) return mockAdapter.recordCvDownload(locale);
    return { downloadUrl: buildUrl('/cv/' + locale + '/download') };
  },
  recordGeneratedCvDownload(locale: Locale) {
    if (USE_MOCK_API) return Promise.resolve();
    return request<void>('/cv/' + locale + '/generated-download', { method: 'POST' });
  },
  getGitHubActivity() {
    return USE_MOCK_API ? mockAdapter.getGitHubActivity() : request<GitHubActivityData>('/github');
  },
  createInquiry(payload: CreateInquiryPayload, onProgress?: (percent: number) => void, idempotencyKey = crypto.randomUUID()) {
    return USE_MOCK_API ? mockAdapter.createInquiry(payload, onProgress)
      : uploadInquiryWithProgress(payload, idempotencyKey, onProgress);
  },
  async trackEvent(payload: AnalyticsEventPayload) {
    try {
      if (USE_MOCK_API) await mockAdapter.trackEvent(payload);
      else await request<void>('/analytics/events', { method: 'POST', body: payload });
    } catch { /* Analytics is best effort. */ }
  },
  adminLogin(payload: AdminLoginPayload) {
    return USE_MOCK_API ? mockAdapter.adminLogin(payload)
      : request<AdminLoginResult>('/admin/auth/login', { method: 'POST', body: payload });
  },
  adminLogout() {
    return USE_MOCK_API ? mockAdapter.adminLogout() : request<void>('/admin/auth/logout', { method: 'POST' });
  },
  async getAdminSession() {
    if (USE_MOCK_API) return mockAdapter.getAdminSession();
    return request<{ user: AdminUser }>('/admin/auth/session').then(output => output.user).catch(() => null);
  },
  getDashboard(params: DashboardQueryParams) {
    return USE_MOCK_API ? mockAdapter.getDashboard(params) : request<DashboardData>('/admin/dashboard', { query: { ...params } });
  },
  async getAdminProfile() {
    if (USE_MOCK_API) return (await mockAdapter.getAdminBundle()).profile;
    return await request<Profile | null>('/admin/profile') ?? profileTemplate();
  },
  async getAdminProjects() {
    return USE_MOCK_API ? (await mockAdapter.getAdminBundle()).projects : list<Project>('/admin/projects');
  },
  async getAdminSkills() {
    if (USE_MOCK_API) return (await mockAdapter.getAdminBundle()).skillGroups;
    const [groups, skills] = await Promise.all([list<SkillGroup>('/admin/skill-groups'), list<SkillItem>('/admin/skills')]);
    return groups.map(group => ({ ...group, skills: skills.filter(skill => skill.groupId === group.id) }));
  },
  async getAdminExperience() {
    return USE_MOCK_API ? (await mockAdapter.getAdminBundle()).experiences : list<ExperienceItem>('/admin/experiences');
  },
  async getAdminEducation() {
    return USE_MOCK_API ? (await mockAdapter.getAdminBundle()).education : list<EducationItem>('/admin/education');
  },
  async getAdminCertifications() {
    return USE_MOCK_API ? (await mockAdapter.getAdminBundle()).certifications : list<CertificationItem>('/admin/certifications');
  },
  async getAdminServices() {
    return USE_MOCK_API ? (await mockAdapter.getAdminBundle()).services : list<ServiceItem>('/admin/services');
  },
  async getAdminCv() {
    return USE_MOCK_API ? (await mockAdapter.getAdminBundle()).cvVersions : list<CvVersion>('/admin/cv');
  },
  async getAdminMedia() {
    return USE_MOCK_API ? (await mockAdapter.getAdminBundle()).media : list<MediaAsset>('/admin/media');
  },
  async getAdminSeo() {
    return USE_MOCK_API ? (await mockAdapter.getAdminBundle()).seo : list<SeoEntry>('/admin/seo');
  },
  async getAdminSettings() {
    return USE_MOCK_API ? (await mockAdapter.getAdminBundle()).settings : request<SiteSettings>('/admin/settings');
  },
  async getInquiries() {
    return USE_MOCK_API ? (await mockAdapter.getAdminBundle()).inquiries : list<Inquiry>('/admin/inquiries');
  },
  async getInquiry(id: string) {
    if (USE_MOCK_API) return (await mockAdapter.getAdminBundle()).inquiries.find(item => item.id === id) ?? null;
    return request<Inquiry>('/admin/inquiries/' + id);
  },
  updateProfile(profile: Profile) {
    if (USE_MOCK_API) return mockAdapter.updateProfile(profile);
    const { id: _id, avatarUrl: _avatar, websiteDomain: _domain, isPlaceholder: _placeholder, ...body } = profile;
    return request<Profile>('/admin/profile', { method: 'PUT', body });
  },
  async saveProject(project: Project) {
    if (USE_MOCK_API) return mockAdapter.saveProject(project);
    const { id, techStack, thumbnailUrl: _thumbnail, viewsCount: _views, isPlaceholder: _placeholder,
      updatedAt: _updated, publishedAt: _published, skillIds: _skills, media, caseStudy, ...fields } = project;
    const available = await list<SkillItem>('/admin/skills');
    const seenMissing = new Set<string>();
    const missingNames: string[] = [];
    for (const rawName of techStack) {
      const name = rawName.trim();
      const key = name.toLowerCase();
      if (!name || seenMissing.has(key)) continue;
      if (!available.some(skill => skill.name.toLowerCase() === key)) {
        seenMissing.add(key);
        missingNames.push(name);
      }
    }
    if (missingNames.length) {
      const groups = await list<SkillGroup>('/admin/skill-groups');
      let targetGroup = groups[0];
      if (!targetGroup) {
        targetGroup = await request<SkillGroup>('/admin/skill-groups', {
          method: 'POST',
          body: {
            name: { en: 'Technologies', vi: 'Công nghệ' },
            description: { en: '', vi: '' },
            sortOrder: 0,
            visible: true,
          },
        });
      }
      let nextOrder = available.length;
      for (const name of missingNames) {
        const created = await request<SkillItem>('/admin/skills', {
          method: 'POST',
          body: { groupId: targetGroup.id, name, sortOrder: nextOrder++, visible: true },
        });
        available.push(created);
      }
    }
    const skillIds = Array.from(new Set(techStack.flatMap(rawName => {
      const item = available.find(skill => skill.name.toLowerCase() === rawName.trim().toLowerCase());
      return item ? [item.id] : [];
    })));
    const body = { ...fields, skillIds, media: media.map(({ type, url, assetId, caption, alt }, index) => (
      { type, ...(assetId ? { assetId } : { url }), caption, alt, sortOrder: index }
    )), caseStudy: {
      ...caseStudy, objectives: withoutEmptyPairs(caseStudy.objectives),
      coreFeatures: withoutEmptyPairs(caseStudy.coreFeatures),
      developmentChallenges: withoutEmptyPairs(caseStudy.developmentChallenges),
      solutions: withoutEmptyPairs(caseStudy.solutions), results: withoutEmptyPairs(caseStudy.results),
    } };
    return request<Project>(id ? '/admin/projects/' + id : '/admin/projects', { method: id ? 'PATCH' : 'POST', body });
  },
  deleteProject(id: string) {
    return USE_MOCK_API ? mockAdapter.deleteProject(id) : request<void>('/admin/projects/' + id, { method: 'DELETE' });
  },
  saveSkillGroups(groups: SkillGroup[], baseline: SkillGroup[] = []) {
    if (USE_MOCK_API) return mockAdapter.saveSkillGroups(groups);
    return request<SkillGroup[]>('/admin/skill-tree', {
      method: 'PUT', body: {
        groups: groups.map(({ id, name, description, sortOrder, visible, skills }) => ({
          id: uuid(id), data: { name, description, sortOrder, visible },
          skills: skills.map(skill => ({
            id: uuid(skill.id), data: { name: skill.name, sortOrder: skill.sortOrder, visible: skill.visible },
          })),
        })),
        removeGroupIds: removed(baseline, groups),
        removeSkillIds: removed(baseline.flatMap(group => group.skills), groups.flatMap(group => group.skills)),
      },
    });
  },
  saveExperiences(items: ExperienceItem[], baseline: ExperienceItem[] = []) {
    return USE_MOCK_API ? mockAdapter.saveExperiences(items) : saveEntries('experiences', items, baseline,
      ({ id: _id, isPlaceholder: _placeholder, ...fields }) => fields);
  },
  saveEducation(items: EducationItem[], baseline: EducationItem[] = []) {
    return USE_MOCK_API ? mockAdapter.saveEducation(items) : saveEntries('education', items, baseline,
      ({ id: _id, isPlaceholder: _placeholder, ...fields }) => fields);
  },
  saveCertifications(items: CertificationItem[], baseline: CertificationItem[] = []) {
    return USE_MOCK_API ? mockAdapter.saveCertifications(items) : saveEntries('certifications', items, baseline,
      ({ id: _id, isPlaceholder: _placeholder, startDate: _start, fileUrl: _file, ...fields }) => fields);
  },
  saveServices(items: ServiceItem[], baseline: ServiceItem[] = []) {
    return USE_MOCK_API ? mockAdapter.saveServices(items) : saveEntries('services', items, baseline,
      ({ id: _id, visible, status, ...fields }) => ({ ...fields, status: visible ? 'published' : status === 'archived' ? 'archived' : 'draft' }));
  },
  async publishCvVersion(locale: Locale, version: string, file: File) {
    if (USE_MOCK_API) return mockAdapter.publishCvVersion({
      locale, version, fileName: file.name, fileSizeBytes: file.size,
      fileUrl: URL.createObjectURL(file), isCurrent: true, publishedAt: new Date().toISOString(),
    });
    const body = new FormData();
    body.append('locale', locale);
    body.append('version', version);
    body.append('files', file);
    const draft = await request<CvVersion>('/admin/cv', { method: 'POST', body });
    await this.publishCvDraft(draft.id);
    return this.getAdminCv();
  },
  publishCvDraft(id: string) { return request<CvVersion>('/admin/cv/' + id + '/publish', { method: 'POST' }); },
  archiveCvVersion(id: string) { return request<CvVersion>('/admin/cv/' + id + '/archive', { method: 'POST' }); },
  updateInquiryStatus(inquiryId: string, payload: UpdateInquiryStatusPayload) {
    return USE_MOCK_API ? mockAdapter.updateInquiryStatus(inquiryId, payload)
      : request<Inquiry>('/admin/inquiries/' + inquiryId, { method: 'PATCH', body: payload });
  },
  async addInquiryNote(inquiryId: string, content: string) {
    if (USE_MOCK_API) return mockAdapter.addInquiryNote(inquiryId, content);
    await request('/admin/inquiries/' + inquiryId + '/notes', { method: 'POST', body: { content } });
    return request<Inquiry>('/admin/inquiries/' + inquiryId);
  },
  async uploadMediaAsset(file: File, visibility: MediaAsset['visibility'], folder: MediaAsset['folder'] = 'general') {
    if (USE_MOCK_API) return mockAdapter.addMediaAsset({
      fileName: file.name, url: URL.createObjectURL(file), mimeType: file.type, sizeBytes: file.size, visibility, folder,
    });
    const body = new FormData();
    body.append('visibility', visibility);
    body.append('folder', folder);
    body.append('files', file);
    return request<MediaAsset>('/admin/media', { method: 'POST', body });
  },
  async addMediaAsset(file: File, visibility: MediaAsset['visibility'], folder: MediaAsset['folder'] = 'general') {
    await this.uploadMediaAsset(file, visibility, folder);
    return this.getAdminMedia();
  },
  async deleteMediaAsset(id: string) {
    if (USE_MOCK_API) return mockAdapter.deleteMediaAsset(id);
    await request<void>('/admin/media/' + id, { method: 'DELETE' });
    return this.getAdminMedia();
  },
  async saveSeoEntries(entries: SeoEntry[]) {
    if (USE_MOCK_API) return mockAdapter.saveSeoEntries(entries);
    const body = entries.map(({ id: _id, ogImage: _image, ...entry }) => entry);
    return request<SeoEntry[]>('/admin/seo/batch', { method: 'PUT', body });
  },
  saveSettings(settings: SiteSettings) {
    if (USE_MOCK_API) return mockAdapter.saveSettings(settings);
    const { siteName, defaultLocale, contactEmail, featuredProjectsLimit, privacyRetentionDays,
      logoId, faviconId, socialLinks, features } = settings;
    return request<SiteSettings>('/admin/settings', { method: 'PUT', body: {
      siteName, defaultLocale, contactEmail, featuredProjectsLimit, privacyRetentionDays, logoId, faviconId, socialLinks, features,
    } });
  },
  async retryNotification(id: string) {
    if (USE_MOCK_API) return mockAdapter.retryNotification(id);
    await request<void>('/admin/notifications/' + id + '/retry', { method: 'POST' });
    return list<NotificationItem>('/admin/notifications');
  },
  getCustomers() {
    return USE_MOCK_API ? mockAdapter.getCustomers() : list<Customer>('/admin/customers');
  },
};
