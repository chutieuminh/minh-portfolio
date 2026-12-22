'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, Image as ImageIcon, ImagePlus, LayoutGrid, Plus, Trash2, Upload, Video } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { API_BASE_URL, PROJECT_MEDIA_CONSTRAINTS } from '@/lib/api/config';
import { useI18n } from '@/lib/i18n/context';
import type { LocalizedText, Project, ProjectCategory, ProjectMedia, ProjectStatus } from '@/types/domain';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminEmptyState } from '@/components/admin/AdminUi';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  LoadingSkeleton,
  Modal,
  Select,
  Textarea,
} from '@/components/ui/Primitives';

function createEmptyProject(): Project {
  return {
    id: '',
    slug: '',
    title: { en: '', vi: '' },
    summary: { en: '', vi: '' },
    category: 'Full-stack',
    status: 'draft',
    featured: false,
    year: new Date().getFullYear().toString(),
    role: { en: '', vi: '' },
    techStack: [],
    thumbnailUrl: null,
    demoUrl: null,
    githubUrl: null,
    viewsCount: 0,
    sortOrder: 10,
    isPlaceholder: false,
    updatedAt: new Date().toISOString(),
    caseStudy: {
      overview: { en: '', vi: '' },
      businessProblem: { en: '', vi: '' },
      objectives: [{ en: '', vi: '' }],
      myRole: { en: '', vi: '' },
      coreFeatures: [{ en: '', vi: '' }],
      systemArchitecture: { en: '', vi: '' },
      developmentChallenges: [{ en: '', vi: '' }],
      solutions: [{ en: '', vi: '' }],
      results: [{ en: '', vi: '' }],
    },
    media: [],
  };
}

function resolveAdminPreviewUrl(assetId?: string | null, fallbackUrl?: string | null): string | null {
  if (fallbackUrl?.startsWith('blob:')) return fallbackUrl;
  if (assetId) return `${API_BASE_URL.replace(/\/+$/, '')}/admin/media/${assetId}/download`;
  return fallbackUrl || null;
}

type EditorTab = 'basic' | 'caseStudy' | 'media';
type LangMode = 'both' | 'en' | 'vi';

function LocalizedListEditor({
  badge,
  label,
  items,
  onChange,
  vi,
  langMode,
  placeholderEn,
  placeholderVi,
}: {
  badge: string;
  label: string;
  items: LocalizedText[];
  onChange: (next: LocalizedText[]) => void;
  vi: boolean;
  langMode: LangMode;
  placeholderEn: string;
  placeholderVi: string;
}) {
  const showEn = langMode === 'both' || langMode === 'en';
  const showVi = langMode === 'both' || langMode === 'vi';
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-xs bg-bg-tertiary px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">
            {badge}
          </span>
          <label className="text-xs font-medium text-fg-primary">{label}</label>
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={items.length >= 30}
          onClick={() => onChange([...items, { en: '', vi: '' }])}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{vi ? 'Thêm mục' : 'Add item'}</span>
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="rounded-sm border border-dashed border-border-subtle px-3 py-2.5 text-xs text-fg-muted">
          {vi ? 'Chưa có mục nào. Bấm "Thêm mục" để thêm.' : 'No items yet. Click "Add item" to add one.'}
        </p>
      ) : (
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div
              key={idx}
              className={`grid grid-cols-1 items-center gap-2 ${
                langMode === 'both' ? 'sm:grid-cols-[1fr_1fr_auto]' : 'sm:grid-cols-[1fr_auto]'
              }`}
            >
              {showEn && (
                <Input
                  aria-label={`${label} (EN) #${idx + 1}`}
                  placeholder={placeholderEn}
                  value={item.en}
                  onChange={(e) =>
                    onChange(items.map((entry, i) => (i === idx ? { ...entry, en: e.target.value } : entry)))
                  }
                />
              )}
              {showVi && (
                <Input
                  aria-label={`${label} (VI) #${idx + 1}`}
                  placeholder={placeholderVi}
                  value={item.vi}
                  onChange={(e) =>
                    onChange(items.map((entry, i) => (i === idx ? { ...entry, vi: e.target.value } : entry)))
                  }
                />
              )}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                aria-label={`Remove ${label} #${idx + 1}`}
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminProjectsPage() {
  const { locale, t } = useI18n();
  const vi = locale === 'vi';
  const [projects, setProjects] = useState<Project[]>(() => peekViewCache<Project[]>('admin:projects') ?? []);
  const [loading, setLoading] = useState(() => !peekViewCache<Project[]>('admin:projects'));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Project | null>(null);
  const [stackInput, setStackInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [uploadingThumbnail, setUploadingThumbnail] = useState(false);
  const [uploadingGalleryType, setUploadingGalleryType] = useState<'image' | 'video' | null>(null);
  const [replacingItemId, setReplacingItemId] = useState<string | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [galleryPreviews, setGalleryPreviews] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<EditorTab>('basic');
  const [langMode, setLangMode] = useState<LangMode>('both');

  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const galleryImageInputRef = useRef<HTMLInputElement>(null);
  const galleryVideoInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replaceTargetRef = useRef<{ id: string; type: 'image' | 'video' } | null>(null);

  const isUploading = uploadingThumbnail || uploadingGalleryType !== null || replacingItemId !== null;

  const revokePreviews = useCallback(() => {
    setThumbnailPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setGalleryPreviews((prev) => {
      Object.values(prev).forEach((url) => URL.revokeObjectURL(url));
      return {};
    });
  }, []);

  const thumbnailPreviewRef = useRef<string | null>(null);
  const galleryPreviewsRef = useRef<Record<string, string>>({});

  useEffect(() => {
    thumbnailPreviewRef.current = thumbnailPreview;
  }, [thumbnailPreview]);

  useEffect(() => {
    galleryPreviewsRef.current = galleryPreviews;
  }, [galleryPreviews]);

  useEffect(() => {
    return () => {
      if (thumbnailPreviewRef.current) URL.revokeObjectURL(thumbnailPreviewRef.current);
      Object.values(galleryPreviewsRef.current).forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const loadData = useCallback(async () => {
    const hasCache = Boolean(peekViewCache<Project[]>('admin:projects'));
    if (!hasCache) setLoading(true);
    setLoadError(null);
    try {
      setProjects(setViewCache('admin:projects', await apiClient.getAdminProjects()));
    } catch (error) {
      if (!hasCache) setLoadError(error instanceof Error ? error.message : 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const closeEditor = () => {
    revokePreviews();
    setMediaError(null);
    setErrorMsg(null);
    setEditing(null);
  };

  const openEditor = (p: Project) => {
    revokePreviews();
    setErrorMsg(null);
    setMediaError(null);
    setActiveTab('basic');
    setEditing(JSON.parse(JSON.stringify(p)) as Project);
    setStackInput(p.techStack.join(', '));
  };

  const validateMediaFile = (file: File, type: 'image' | 'video'): string | null => {
    if (type === 'image') {
      const allowed = PROJECT_MEDIA_CONSTRAINTS.allowedImageMimeTypes as readonly string[];
      if (!allowed.includes(file.type) || file.size === 0 || file.size > PROJECT_MEDIA_CONSTRAINTS.maxImageSizeBytes) {
        return vi
          ? 'Chọn ảnh PNG, JPG hoặc WebP tối đa 10 MB.'
          : 'Choose a PNG, JPG, or WebP image up to 10 MB.';
      }
      return null;
    }
    const allowed = PROJECT_MEDIA_CONSTRAINTS.allowedVideoMimeTypes as readonly string[];
    if (!allowed.includes(file.type) || file.size === 0 || file.size > PROJECT_MEDIA_CONSTRAINTS.maxVideoSizeBytes) {
      return vi
        ? 'Chọn video MP4 hoặc WebM tối đa 50 MB.'
        : 'Choose an MP4 or WebM video up to 50 MB.';
    }
    return null;
  };

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file || saving || isUploading) return;
    setMediaError(null);
    const validationError = validateMediaFile(file, 'image');
    if (validationError) {
      setMediaError(validationError);
      return;
    }
    setUploadingThumbnail(true);
    try {
      const asset = await apiClient.uploadMediaAsset(file, 'public', 'projects');
      const previewUrl = URL.createObjectURL(file);
      setThumbnailPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return previewUrl;
      });
      setEditing((current) => (current ? { ...current, thumbnailId: asset.id, thumbnailUrl: asset.url } : current));
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : t.common.errorFallback);
    } finally {
      setUploadingThumbnail(false);
    }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
    const selectedFiles = Array.from(e.currentTarget.files ?? []);
    e.currentTarget.value = '';
    if (!selectedFiles.length || !editing || saving || isUploading) return;
    setMediaError(null);

    const remainingSlots = Math.max(0, 20 - editing.media.length);
    const filesToUpload = selectedFiles.slice(0, remainingSlots);
    if (!filesToUpload.length) return;

    for (const file of filesToUpload) {
      const validationError = validateMediaFile(file, type);
      if (validationError) {
        setMediaError(validationError);
        return;
      }
    }

    setUploadingGalleryType(type);
    try {
      const addedItems: ProjectMedia[] = [];
      const addedPreviews: Record<string, string> = {};
      for (const file of filesToUpload) {
        const asset = await apiClient.uploadMediaAsset(file, 'public', 'projects');
        const itemId = crypto.randomUUID();
        addedPreviews[itemId] = URL.createObjectURL(file);
        addedItems.push({
          id: itemId,
          projectId: editing.id,
          assetId: asset.id,
          type,
          url: asset.url,
          caption: { en: '', vi: '' },
          alt: { en: '', vi: '' },
          sortOrder: editing.media.length + addedItems.length,
        });
      }
      setGalleryPreviews((prev) => ({ ...prev, ...addedPreviews }));
      setEditing((current) => (current ? { ...current, media: [...current.media, ...addedItems] } : current));
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : t.common.errorFallback);
    } finally {
      setUploadingGalleryType(null);
    }
  };

  const triggerReplaceGalleryItem = (item: ProjectMedia) => {
    if (saving || isUploading || !replaceInputRef.current) return;
    replaceTargetRef.current = { id: item.id, type: item.type };
    replaceInputRef.current.accept =
      item.type === 'image' ? 'image/png,image/jpeg,image/webp' : 'video/mp4,video/webm';
    replaceInputRef.current.click();
  };

  const handleReplaceGalleryItem = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    const target = replaceTargetRef.current;
    replaceTargetRef.current = null;
    if (!file || !target || saving || isUploading) return;

    setMediaError(null);
    const validationError = validateMediaFile(file, target.type);
    if (validationError) {
      setMediaError(validationError);
      return;
    }

    setReplacingItemId(target.id);
    try {
      const asset = await apiClient.uploadMediaAsset(file, 'public', 'projects');
      const previewUrl = URL.createObjectURL(file);
      setGalleryPreviews((prev) => {
        const existing = prev[target.id];
        if (existing) URL.revokeObjectURL(existing);
        return { ...prev, [target.id]: previewUrl };
      });
      setEditing((current) =>
        current
          ? {
              ...current,
              media: current.media.map((entry) =>
                entry.id === target.id ? { ...entry, assetId: asset.id, url: asset.url } : entry,
              ),
            }
          : current,
      );
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : t.common.errorFallback);
    } finally {
      setReplacingItemId(null);
    }
  };

  const handleRemoveGalleryItem = (itemId: string) => {
    setGalleryPreviews((prev) => {
      const existing = prev[itemId];
      if (!existing) return prev;
      URL.revokeObjectURL(existing);
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
    setEditing((current) =>
      current ? { ...current, media: current.media.filter((entry) => entry.id !== itemId) } : current,
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || saving || isUploading) return;
    setErrorMsg(null);
    if (!editing.slug.trim() || !editing.title.en.trim() || !editing.title.vi.trim()) {
      setActiveTab('basic');
      setErrorMsg(vi ? 'Vui lòng nhập đầy đủ Slug và Tiêu đề (EN, VI).' : 'Slug and both titles (EN, VI) are required.');
      return;
    }
    setSaving(true);
    try {
      await apiClient.saveProject({
        ...editing,
        slug: editing.slug.trim().toLowerCase().replace(/\s+/g, '-'),
        techStack: stackInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      closeEditor();
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t.common.confirmDelete)) return;
    setDeletingId(id);
    setLoadError(null);
    try {
      await apiClient.deleteProject(id);
      await loadData();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to delete project.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AdminShell
      title={t.admin.nav.projects}
      subtitle="Draft / Published / Archived workflow · Featured requires Published (BR05)"
      actions={
        <Button size="sm" onClick={() => openEditor(createEmptyProject())}>
          <Plus className="h-3.5 w-3.5" />
          <span>New Project</span>
        </Button>
      }
    >
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : loadError ? (
        <ErrorState
          title={t.common.errorTitle}
          message={loadError}
          onRetry={loadData}
          retryLabel={t.common.retry}
        />
      ) : projects.length === 0 ? (
        <AdminEmptyState
          message={t.common.emptyState}
          action={
            <Button size="sm" onClick={() => openEditor(createEmptyProject())}>
              <Plus className="h-3.5 w-3.5" />
              <span>New Project</span>
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden p-0 sm:p-0">
          {/* Mobile card list */}
          <div className="divide-y divide-border-subtle md:hidden">
            {projects.map((p) => (
              <div key={p.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-fg-primary">{p.title.en}</p>
                    <p className="truncate font-mono text-xs text-fg-muted">/{p.slug}</p>
                  </div>
                  <Badge variant={p.status === 'published' ? 'solid' : 'outline'}>
                    {p.status}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-fg-muted">
                    <span>{p.category}</span>
                    {p.featured && <Badge variant="subtle">Featured</Badge>}
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <Button variant="secondary" size="sm" onClick={() => openEditor(p)}>
                      {t.common.edit}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={deletingId === p.id}
                      onClick={() => handleDelete(p.id)}
                      aria-label={`Delete ${p.title.en}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border-subtle bg-bg-secondary font-mono text-[11px] uppercase text-fg-muted">
                <tr>
                  <th className="px-5 py-3">Title & Slug</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Featured</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {projects.map((p) => (
                  <tr key={p.id} className="transition-colors hover:bg-surface-hover">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-fg-primary">{p.title.en}</p>
                      <p className="font-mono text-xs text-fg-muted">/{p.slug}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs">
                      {p.category}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <Badge variant={p.status === 'published' ? 'solid' : 'outline'}>
                        {p.status}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs">
                      {p.featured ? 'Yes' : 'No'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Button variant="secondary" size="sm" onClick={() => openEditor(p)}>
                          {t.common.edit}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={deletingId === p.id}
                          onClick={() => handleDelete(p.id)}
                          aria-label={`Delete ${p.title.en}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={closeEditor}
        title={editing?.id ? 'Edit Project' : 'Create Project'}
        maxWidthClass="max-w-4xl"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-5">
            {/* Hidden file inputs */}
            <input
              ref={thumbnailInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              disabled={saving || isUploading}
              onChange={handleThumbnailUpload}
            />
            <input
              ref={galleryImageInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              hidden
              disabled={saving || isUploading}
              onChange={(e) => void handleGalleryUpload(e, 'image')}
            />
            <input
              ref={galleryVideoInputRef}
              type="file"
              accept="video/mp4,video/webm"
              hidden
              disabled={saving || isUploading}
              onChange={(e) => void handleGalleryUpload(e, 'video')}
            />
            <input
              ref={replaceInputRef}
              type="file"
              hidden
              disabled={saving || isUploading}
              onChange={(e) => void handleReplaceGalleryItem(e)}
            />

            {/* Tab navigation */}
            <div
              role="tablist"
              aria-label={vi ? 'Các mục chỉnh sửa dự án' : 'Project editor sections'}
              className="sticky top-0 z-10 -mx-1 flex flex-wrap gap-1.5 border-b border-border-subtle bg-bg-primary px-1 pb-3 pt-1"
            >
              {(
                [
                  {
                    id: 'basic' as const,
                    label: vi ? 'Thông tin chung' : 'Basic Info',
                    icon: LayoutGrid,
                  },
                  {
                    id: 'caseStudy' as const,
                    label: 'Case Study',
                    icon: FileText,
                  },
                  {
                    id: 'media' as const,
                    label: `${vi ? 'Ảnh & Video' : 'Media & Gallery'} (${editing.media.length + (editing.thumbnailId || thumbnailPreview ? 1 : 0)})`,
                    icon: ImageIcon,
                  },
                ]
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-sm px-3.5 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-bg-inverse text-fg-inverse'
                        : 'bg-bg-secondary text-fg-secondary hover:bg-surface-hover hover:text-fg-primary'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {errorMsg && (
              <p role="alert" className="rounded-sm border border-border-strong bg-bg-secondary px-4 py-3 text-xs text-fg-primary">
                {errorMsg}
              </p>
            )}

            {/* TAB 1: BASIC INFO */}
            {activeTab === 'basic' && (
              <div className="space-y-5">
                <section className="space-y-4 rounded-md border border-border-subtle bg-bg-secondary/30 p-4">
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">
                    {vi ? 'Thông tin cơ bản' : 'Identity & Summary'}
                  </h3>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium">Title (EN) *</label>
                      <Input
                        placeholder="Project title in English"
                        value={editing.title.en}
                        onChange={(e) =>
                          setEditing({ ...editing, title: { ...editing.title, en: e.target.value } })
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium">Title (VI) *</label>
                      <Input
                        placeholder="Tên dự án bằng tiếng Việt"
                        value={editing.title.vi}
                        onChange={(e) =>
                          setEditing({ ...editing, title: { ...editing.title, vi: e.target.value } })
                        }
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium">Slug *</label>
                      <Input
                        value={editing.slug}
                        onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                        placeholder="project-slug"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium">Category</label>
                      <Select
                        value={editing.category}
                        onChange={(e) =>
                          setEditing({ ...editing, category: e.target.value as ProjectCategory })
                        }
                      >
                        <option value="Full-stack">Full-stack</option>
                        <option value="Web App">Web App</option>
                        <option value="Business">Business</option>
                        <option value="Backend">Backend</option>
                        <option value="UI Engineering">UI Engineering</option>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium">Summary (EN)</label>
                      <Textarea
                        rows={3}
                        placeholder="Short description in English"
                        value={editing.summary.en}
                        onChange={(e) =>
                          setEditing({ ...editing, summary: { ...editing.summary, en: e.target.value } })
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium">Summary (VI)</label>
                      <Textarea
                        rows={3}
                        placeholder="Mô tả ngắn bằng tiếng Việt"
                        value={editing.summary.vi}
                        onChange={(e) =>
                          setEditing({ ...editing, summary: { ...editing.summary, vi: e.target.value } })
                        }
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium">Role (EN)</label>
                      <Input
                        placeholder="e.g. Full-stack Developer"
                        value={editing.role.en}
                        onChange={(e) =>
                          setEditing({ ...editing, role: { ...editing.role, en: e.target.value } })
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium">Role (VI)</label>
                      <Input
                        placeholder="VD: Lập trình viên Full-stack"
                        value={editing.role.vi}
                        onChange={(e) =>
                          setEditing({ ...editing, role: { ...editing.role, vi: e.target.value } })
                        }
                      />
                    </div>
                  </div>
                </section>

                <section className="space-y-4 rounded-md border border-border-subtle bg-bg-secondary/30 p-4">
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">
                    {vi ? 'Xuất bản, công nghệ & liên kết' : 'Publishing, Stack & Links'}
                  </h3>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium">Status</label>
                      <Select
                        value={editing.status}
                        onChange={(e) => {
                          const nextStatus = e.target.value as ProjectStatus;
                          setEditing({
                            ...editing,
                            status: nextStatus,
                            featured: nextStatus === 'published' ? editing.featured : false,
                          });
                        }}
                      >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                        <option value="archived">Archived</option>
                      </Select>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium">
                        {vi ? 'Tiến độ' : 'Project State'}
                      </label>
                      <Select
                        aria-label="Project delivery state"
                        value={editing.projectState ?? 'completed'}
                        onChange={(e) =>
                          setEditing({ ...editing, projectState: e.target.value as Project['projectState'] })
                        }
                      >
                        <option value="planned">Planned</option>
                        <option value="active">Active</option>
                        <option value="completed">Completed</option>
                        <option value="paused">Paused</option>
                      </Select>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium">Year</label>
                      <Input
                        value={editing.year}
                        onChange={(e) => setEditing({ ...editing, year: e.target.value })}
                      />
                    </div>
                    <div className="flex items-end">
                      <label className="flex h-11 w-full cursor-pointer items-center gap-2 rounded-sm border border-border-default bg-bg-primary px-3 text-xs">
                        <input
                          type="checkbox"
                          disabled={editing.status !== 'published'}
                          checked={editing.featured}
                          onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                        />
                        <span className="truncate">{vi ? 'Nổi bật' : 'Featured'}</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium">
                      {vi ? 'Công nghệ sử dụng (cách nhau bằng dấu phẩy)' : 'Tech Stack (comma separated)'}
                    </label>
                    <Input
                      placeholder="React, Next.js, Node.js, MySQL"
                      value={stackInput}
                      onChange={(e) => setStackInput(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium">Live Demo URL</label>
                      <Input
                        placeholder="https://..."
                        value={editing.demoUrl ?? ''}
                        onChange={(e) =>
                          setEditing({ ...editing, demoUrl: e.target.value.trim() || null })
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium">GitHub URL</label>
                      <Input
                        placeholder="https://github.com/..."
                        value={editing.githubUrl ?? ''}
                        onChange={(e) =>
                          setEditing({ ...editing, githubUrl: e.target.value.trim() || null })
                        }
                      />
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* TAB 2: CASE STUDY */}
            {activeTab === 'caseStudy' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-fg-muted">
                    {vi
                      ? 'Chọn chế độ hiển thị ngôn ngữ để nhập gọn hơn.'
                      : 'Switch language view to focus on one language at a time.'}
                  </p>
                  <div className="inline-flex rounded-sm border border-border-subtle bg-bg-secondary p-0.5 text-xs">
                    {(
                      [
                        { id: 'both' as const, label: vi ? 'Cả 2 (EN + VI)' : 'Both (EN + VI)' },
                        { id: 'en' as const, label: 'English' },
                        { id: 'vi' as const, label: 'Tiếng Việt' },
                      ]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setLangMode(opt.id)}
                        className={`rounded-xs px-2.5 py-1 font-medium transition-colors ${
                          langMode === opt.id
                            ? 'bg-bg-primary text-fg-primary shadow-xs'
                            : 'text-fg-muted hover:text-fg-primary'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {(() => {
                  const langs = langMode === 'both' ? (['en', 'vi'] as const) : ([langMode] as const);
                  const gridCols = langMode === 'both' ? 'sm:grid-cols-2' : 'grid-cols-1';
                  return (
                    <>
                      {/* Group 1: Context & Goals */}
                      <section className="space-y-4 rounded-md border border-border-subtle bg-bg-secondary/30 p-4">
                        <h3 className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">
                          {vi ? 'Bối cảnh & Mục tiêu' : 'Context & Goals'}
                        </h3>

                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="rounded-xs bg-bg-tertiary px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">01</span>
                            <label className="text-xs font-medium">Overview</label>
                          </div>
                          <div className={`grid gap-3 ${gridCols}`}>
                            {langs.map((lang) => (
                              <Textarea
                                key={lang}
                                rows={3}
                                aria-label={`Overview (${lang})`}
                                placeholder={`Overview (${lang.toUpperCase()})`}
                                value={editing.caseStudy.overview[lang]}
                                onChange={(e) =>
                                  setEditing({
                                    ...editing,
                                    caseStudy: {
                                      ...editing.caseStudy,
                                      overview: { ...editing.caseStudy.overview, [lang]: e.target.value },
                                    },
                                  })
                                }
                              />
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="rounded-xs bg-bg-tertiary px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">02</span>
                            <label className="text-xs font-medium">Business Problem</label>
                          </div>
                          <div className={`grid gap-3 ${gridCols}`}>
                            {langs.map((lang) => (
                              <Textarea
                                key={lang}
                                rows={3}
                                aria-label={`Business Problem (${lang})`}
                                placeholder={`Business problem (${lang.toUpperCase()})`}
                                value={editing.caseStudy.businessProblem[lang]}
                                onChange={(e) =>
                                  setEditing({
                                    ...editing,
                                    caseStudy: {
                                      ...editing.caseStudy,
                                      businessProblem: {
                                        ...editing.caseStudy.businessProblem,
                                        [lang]: e.target.value,
                                      },
                                    },
                                  })
                                }
                              />
                            ))}
                          </div>
                        </div>

                        <LocalizedListEditor
                          badge="03"
                          label="Objectives"
                          items={editing.caseStudy.objectives}
                          vi={vi}
                          langMode={langMode}
                          placeholderEn="Objective (EN)"
                          placeholderVi="Mục tiêu (VI)"
                          onChange={(objectives) =>
                            setEditing({ ...editing, caseStudy: { ...editing.caseStudy, objectives } })
                          }
                        />
                      </section>

                      {/* Group 2: Execution & Architecture */}
                      <section className="space-y-4 rounded-md border border-border-subtle bg-bg-secondary/30 p-4">
                        <h3 className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">
                          {vi ? 'Vai trò, Tính năng & Kiến trúc' : 'Role, Features & Architecture'}
                        </h3>

                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="rounded-xs bg-bg-tertiary px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">04</span>
                            <label className="text-xs font-medium">My Role</label>
                          </div>
                          <div className={`grid gap-3 ${gridCols}`}>
                            {langs.map((lang) => (
                              <Textarea
                                key={lang}
                                rows={3}
                                aria-label={`My Role (${lang})`}
                                placeholder={`My role & responsibilities (${lang.toUpperCase()})`}
                                value={editing.caseStudy.myRole[lang]}
                                onChange={(e) =>
                                  setEditing({
                                    ...editing,
                                    caseStudy: {
                                      ...editing.caseStudy,
                                      myRole: { ...editing.caseStudy.myRole, [lang]: e.target.value },
                                    },
                                  })
                                }
                              />
                            ))}
                          </div>
                        </div>

                        <LocalizedListEditor
                          badge="05"
                          label="Core Features"
                          items={editing.caseStudy.coreFeatures}
                          vi={vi}
                          langMode={langMode}
                          placeholderEn="Core feature (EN)"
                          placeholderVi="Tính năng chính (VI)"
                          onChange={(coreFeatures) =>
                            setEditing({ ...editing, caseStudy: { ...editing.caseStudy, coreFeatures } })
                          }
                        />

                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="rounded-xs bg-bg-tertiary px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">07</span>
                            <label className="text-xs font-medium">System Architecture</label>
                          </div>
                          <div className={`grid gap-3 ${gridCols}`}>
                            {langs.map((lang) => (
                              <Textarea
                                key={lang}
                                rows={3}
                                aria-label={`System Architecture (${lang})`}
                                placeholder={`Architecture note (${lang.toUpperCase()})`}
                                value={editing.caseStudy.systemArchitecture[lang]}
                                onChange={(e) =>
                                  setEditing({
                                    ...editing,
                                    caseStudy: {
                                      ...editing.caseStudy,
                                      systemArchitecture: {
                                        ...editing.caseStudy.systemArchitecture,
                                        [lang]: e.target.value,
                                      },
                                    },
                                  })
                                }
                              />
                            ))}
                          </div>
                        </div>
                      </section>

                      {/* Group 3: Challenges, Solutions & Results */}
                      <section className="space-y-4 rounded-md border border-border-subtle bg-bg-secondary/30 p-4">
                        <h3 className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">
                          {vi ? 'Thách thức, Giải pháp & Kết quả' : 'Challenges, Solutions & Results'}
                        </h3>

                        <LocalizedListEditor
                          badge="08"
                          label="Development Challenges"
                          items={editing.caseStudy.developmentChallenges}
                          vi={vi}
                          langMode={langMode}
                          placeholderEn="Challenge (EN)"
                          placeholderVi="Thách thức kỹ thuật (VI)"
                          onChange={(developmentChallenges) =>
                            setEditing({ ...editing, caseStudy: { ...editing.caseStudy, developmentChallenges } })
                          }
                        />

                        <LocalizedListEditor
                          badge="09"
                          label="Engineering Solutions"
                          items={editing.caseStudy.solutions}
                          vi={vi}
                          langMode={langMode}
                          placeholderEn="Solution (EN)"
                          placeholderVi="Giải pháp (VI)"
                          onChange={(solutions) =>
                            setEditing({ ...editing, caseStudy: { ...editing.caseStudy, solutions } })
                          }
                        />

                        <LocalizedListEditor
                          badge="10"
                          label="Results & Outcomes"
                          items={editing.caseStudy.results}
                          vi={vi}
                          langMode={langMode}
                          placeholderEn="Result / outcome (EN)"
                          placeholderVi="Kết quả đạt được (VI)"
                          onChange={(results) =>
                            setEditing({ ...editing, caseStudy: { ...editing.caseStudy, results } })
                          }
                        />
                      </section>
                    </>
                  );
                })()}
              </div>
            )}

            {/* TAB 3: MEDIA & GALLERY */}
            {activeTab === 'media' && (
              <div className="space-y-5">
                {mediaError && (
                  <p role="alert" className="rounded-sm border border-border-strong bg-bg-secondary px-4 py-3 text-xs text-fg-primary">
                    {mediaError}
                  </p>
                )}

                <section className="space-y-3 rounded-md border border-border-subtle bg-bg-secondary/30 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-semibold">
                        {vi ? 'Ảnh đại diện dự án (Thumbnail)' : 'Project Thumbnail'}
                      </h3>
                      <p className="text-[11px] text-fg-muted">PNG, JPG, WebP · ≤ 10 MB</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={saving || isUploading}
                        onClick={() => thumbnailInputRef.current?.click()}
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>
                          {uploadingThumbnail
                            ? vi
                              ? 'Đang tải...'
                              : 'Uploading...'
                            : thumbnailPreview || editing.thumbnailId || editing.thumbnailUrl
                              ? vi
                                ? 'Đổi ảnh'
                                : 'Replace'
                              : vi
                                ? 'Tải ảnh lên'
                                : 'Upload image'}
                        </span>
                      </Button>
                      {(thumbnailPreview || editing.thumbnailId || editing.thumbnailUrl) && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={saving || isUploading}
                          onClick={() => {
                            setThumbnailPreview((prev) => {
                              if (prev) URL.revokeObjectURL(prev);
                              return null;
                            });
                            setEditing({ ...editing, thumbnailId: null, thumbnailUrl: null });
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{vi ? 'Bỏ ảnh' : 'Remove'}</span>
                        </Button>
                      )}
                    </div>
                  </div>

                  {(() => {
                    const thumbSrc =
                      thumbnailPreview ?? resolveAdminPreviewUrl(editing.thumbnailId, editing.thumbnailUrl);
                    return thumbSrc ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={thumbSrc}
                        alt={vi ? 'Xem trước ảnh đại diện dự án' : 'Project thumbnail preview'}
                        className="h-44 w-full max-w-sm rounded-sm border border-border-subtle object-cover"
                      />
                    ) : (
                      <div className="flex h-32 items-center justify-center rounded-sm border border-dashed border-border-subtle text-xs text-fg-muted">
                        {vi ? 'Chưa có ảnh đại diện. Bấm "Tải ảnh lên" để chọn.' : 'No thumbnail yet. Click "Upload image" to select one.'}
                      </div>
                    );
                  })()}
                </section>

                <section className="space-y-4 rounded-md border border-border-subtle bg-bg-secondary/30 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-semibold">
                        Gallery ({editing.media.length}/20)
                      </h3>
                      <p className="text-[11px] text-fg-muted">
                        PNG, JPG, WebP (≤ 10 MB) · MP4, WebM (≤ 50 MB)
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={saving || isUploading || editing.media.length >= 20}
                        onClick={() => galleryImageInputRef.current?.click()}
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>
                          {uploadingGalleryType === 'image'
                            ? vi
                              ? 'Đang tải ảnh...'
                              : 'Uploading...'
                            : vi
                              ? 'Tải ảnh'
                              : 'Upload Image'}
                        </span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={saving || isUploading || editing.media.length >= 20}
                        onClick={() => galleryVideoInputRef.current?.click()}
                      >
                        <Video className="h-3.5 w-3.5" />
                        <span>
                          {uploadingGalleryType === 'video'
                            ? vi
                              ? 'Đang tải video...'
                              : 'Uploading...'
                            : vi
                              ? 'Tải video'
                              : 'Upload Video'}
                        </span>
                      </Button>
                    </div>
                  </div>

                  {editing.media.length === 0 ? (
                    <p className="rounded-sm border border-dashed border-border-subtle px-4 py-8 text-center text-xs text-fg-muted">
                      {vi
                        ? 'Chưa có ảnh hoặc video. Bấm "Tải ảnh" hoặc "Tải video" để tải lên.'
                        : 'No images or videos yet. Click "Upload Image" or "Upload Video" to add media.'}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {editing.media.map((item) => {
                        const previewSrc =
                          galleryPreviews[item.id] ?? resolveAdminPreviewUrl(item.assetId, item.url);
                        const isReplacing = replacingItemId === item.id;
                        return (
                          <div
                            key={item.id}
                            className="flex flex-col gap-3 rounded-sm border border-border-subtle bg-bg-primary p-3"
                          >
                            <div className="relative overflow-hidden rounded-sm border border-border-subtle bg-bg-secondary">
                              {previewSrc ? (
                                item.type === 'video' ? (
                                  <video
                                    src={previewSrc}
                                    controls
                                    preload="metadata"
                                    className="h-40 w-full bg-black object-contain"
                                  />
                                ) : (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={previewSrc}
                                    alt={item.caption.en || item.caption.vi || 'Gallery preview'}
                                    className="h-40 w-full object-cover"
                                  />
                                )
                              ) : (
                                <div className="flex h-40 w-full items-center justify-center text-xs text-fg-muted">
                                  {item.type === 'video' ? 'No video' : 'No image'}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <Badge variant="outline">{item.type}</Badge>
                              <div className="flex items-center gap-1.5">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  disabled={saving || isUploading}
                                  onClick={() => triggerReplaceGalleryItem(item)}
                                >
                                  <Upload className="h-3.5 w-3.5" />
                                  <span>
                                    {isReplacing
                                      ? vi
                                        ? 'Đang tải...'
                                        : 'Uploading...'
                                      : vi
                                        ? 'Đổi file'
                                        : 'Replace'}
                                  </span>
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  disabled={saving || isUploading}
                                  aria-label="Remove gallery item"
                                  onClick={() => handleRemoveGalleryItem(item.id)}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>

                            <div className="space-y-2">
                              {(['en', 'vi'] as const).map((lang) => (
                                <Input
                                  key={lang}
                                  placeholder={`Caption (${lang.toUpperCase()})`}
                                  aria-label={`Caption (${lang})`}
                                  value={item.caption[lang]}
                                  onChange={(e) =>
                                    setEditing({
                                      ...editing,
                                      media: editing.media.map((entry) =>
                                        entry.id === item.id
                                          ? {
                                              ...entry,
                                              caption: { ...entry.caption, [lang]: e.target.value },
                                              alt: { ...entry.alt, [lang]: e.target.value },
                                            }
                                          : entry,
                                      ),
                                    })
                                  }
                                />
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* Sticky Footer */}
            <div className="sticky bottom-0 z-10 -mx-1 flex items-center justify-between gap-3 border-t border-border-subtle bg-bg-primary px-1 pb-1 pt-3">
              <div className="flex items-center gap-2 text-xs text-fg-muted">
                <Badge variant={editing.status === 'published' ? 'solid' : 'outline'}>
                  {editing.status}
                </Badge>
                {editing.slug && <span className="hidden font-mono sm:inline">/{editing.slug}</span>}
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="secondary" onClick={closeEditor}>
                  {t.common.cancel}
                </Button>
                <Button type="submit" disabled={saving || isUploading}>
                  {saving ? 'Saving...' : isUploading ? (vi ? 'Đang tải file...' : 'Uploading...') : t.common.save}
                </Button>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </AdminShell>
  );
}
