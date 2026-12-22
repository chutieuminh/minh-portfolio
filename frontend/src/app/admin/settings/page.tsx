'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Trash2, Upload } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { API_BASE_URL, PROJECT_MEDIA_CONSTRAINTS } from '@/lib/api/config';
import { useI18n } from '@/lib/i18n/context';
import type { SiteSettings } from '@/types/domain';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminCardHeader, AdminNotice, type AdminNoticeState } from '@/components/admin/AdminUi';
import { Badge, Button, Card, ErrorState, Input, LoadingSkeleton } from '@/components/ui/Primitives';

function resolveAssetPreview(id?: string | null, fallbackUrl?: string | null): string | null {
  if (fallbackUrl?.startsWith('blob:')) return fallbackUrl;
  if (id) return `${API_BASE_URL.replace(/\/+$/, '')}/admin/media/${id}/download`;
  return fallbackUrl || null;
}

export default function AdminSettingsPage() {
  const router = useRouter();
  const { locale, t } = useI18n();
  const vi = locale === 'vi';
  const [settings, setSettings] = useState<SiteSettings | null>(() => peekViewCache<SiteSettings>('admin:settings') ?? null);
  const [loading, setLoading] = useState(() => !peekViewCache<SiteSettings>('admin:settings'));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<AdminNoticeState | null>(null);
  const [uploadingField, setUploadingField] = useState<'logo' | 'favicon' | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [faviconPreview, setFaviconPreview] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (logoPreview) return () => URL.revokeObjectURL(logoPreview);
  }, [logoPreview]);

  useEffect(() => {
    if (faviconPreview) return () => URL.revokeObjectURL(faviconPreview);
  }, [faviconPreview]);

  const loadSettings = useCallback(async () => {
    const hasCache = Boolean(peekViewCache<SiteSettings>('admin:settings'));
    if (!hasCache) setLoading(true);
    setLoadError(null);
    try {
      setSettings(setViewCache('admin:settings', await apiClient.getAdminSettings()));
    } catch (error) {
      if (!hasCache) setLoadError(error instanceof Error ? error.message : t.common.errorFallback);
    } finally {
      setLoading(false);
    }
  }, [t.common.errorFallback]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleBrandUpload = async (e: React.ChangeEvent<HTMLInputElement>, kind: 'logo' | 'favicon') => {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file || saving || uploadingField) return;
    setUploadError(null);
    const allowed = PROJECT_MEDIA_CONSTRAINTS.allowedImageMimeTypes as readonly string[];
    if (!allowed.includes(file.type) || file.size === 0 || file.size > PROJECT_MEDIA_CONSTRAINTS.maxImageSizeBytes) {
      setUploadError(vi ? 'Chọn ảnh PNG, JPG hoặc WebP tối đa 10 MB.' : 'Choose a PNG, JPG, or WebP image up to 10 MB.');
      return;
    }
    setUploadingField(kind);
    try {
      const asset = await apiClient.uploadMediaAsset(file, 'public', 'general');
      const preview = URL.createObjectURL(file);
      if (kind === 'logo') {
        setLogoPreview(preview);
        setSettings((prev) => (prev ? { ...prev, logoId: asset.id, logoUrl: asset.url } : prev));
      } else {
        setFaviconPreview(preview);
        setSettings((prev) => (prev ? { ...prev, faviconId: asset.id, faviconUrl: asset.url } : prev));
      }
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : t.common.errorFallback);
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings || saving || uploadingField) return;
    setSaving(true);
    setNotice(null);
    try {
      const updated = await apiClient.saveSettings(settings);
      setSettings(setViewCache('admin:settings', updated));
      setLogoPreview(null);
      setFaviconPreview(null);
      setNotice({ variant: 'info', message: 'System settings saved.' });
      router.refresh();
    } catch (error) {
      setNotice({
        variant: 'error',
        message: error instanceof Error ? error.message : t.common.errorFallback,
      });
    } finally {
      setSaving(false);
    }
  };

  const logoSrc = logoPreview ?? resolveAssetPreview(settings?.logoId, settings?.logoUrl);
  const faviconSrc = faviconPreview ?? resolveAssetPreview(settings?.faviconId, settings?.faviconUrl);

  return (
    <AdminShell
      title={t.admin.nav.settings}
      subtitle="Domain, branding, upload constraints, privacy retention, and Telegram notification status"
      actions={
        settings ? (
          <Button
            type="submit"
            form="admin-settings-form"
            size="sm"
            disabled={saving || Boolean(uploadingField)}
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : t.common.save}</span>
          </Button>
        ) : undefined
      }
    >
      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : loadError || !settings ? (
        <ErrorState
          title={t.common.errorTitle}
          message={loadError ?? t.common.errorFallback}
          onRetry={loadSettings}
          retryLabel={t.common.retry}
        />
      ) : (
        <form id="admin-settings-form" onSubmit={handleSave} className="max-w-5xl space-y-5">
          {notice && <AdminNotice message={notice.message} variant={notice.variant} />}
          <input
            ref={logoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            disabled={saving || Boolean(uploadingField)}
            onChange={(e) => void handleBrandUpload(e, 'logo')}
          />
          <input
            ref={faviconInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            disabled={saving || Boolean(uploadingField)}
            onChange={(e) => void handleBrandUpload(e, 'favicon')}
          />

          {/* Section 1: General & Branding */}
          <Card className="space-y-5">
            <AdminCardHeader eyebrow={vi ? 'Thông tin website & Nhận diện' : 'Site Identity & Branding'} />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium">Site Name</label>
                <Input
                  value={settings.siteName}
                  onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium">Domain</label>
                <Input value={settings.domain} readOnly />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium">Contact Email</label>
                <Input
                  type="email"
                  value={settings.contactEmail}
                  onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                />
              </div>
            </div>

            {uploadError && <AdminNotice message={uploadError} variant="error" />}

            <div className="grid grid-cols-1 gap-4 border-t border-border-subtle pt-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-xs font-medium">Logo</label>
                <div className="flex flex-wrap items-center gap-3">
                  {logoSrc && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={logoSrc} alt="Logo preview" className="h-10 w-10 rounded-sm border border-border-subtle object-contain p-1" />
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={saving || Boolean(uploadingField)}
                    onClick={() => logoInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploadingField === 'logo' ? (vi ? 'Đang tải...' : 'Uploading...') : (vi ? 'Tải logo' : 'Upload logo')}</span>
                  </Button>
                  {logoSrc && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={saving || Boolean(uploadingField)}
                      onClick={() => {
                        setLogoPreview(null);
                        setSettings({ ...settings, logoId: null, logoUrl: null });
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium">Favicon</label>
                <div className="flex flex-wrap items-center gap-3">
                  {faviconSrc && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={faviconSrc} alt="Favicon preview" className="h-10 w-10 rounded-sm border border-border-subtle object-contain p-1" />
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={saving || Boolean(uploadingField)}
                    onClick={() => faviconInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploadingField === 'favicon' ? (vi ? 'Đang tải...' : 'Uploading...') : (vi ? 'Tải favicon' : 'Upload favicon')}</span>
                  </Button>
                  {faviconSrc && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={saving || Boolean(uploadingField)}
                      onClick={() => {
                        setFaviconPreview(null);
                        setSettings({ ...settings, faviconId: null, faviconUrl: null });
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </Card>

          {/* Section 2: Limits & Integrations */}
          <Card className="space-y-5">
            <AdminCardHeader eyebrow={vi ? 'Giới hạn & Tích hợp' : 'Limits, Privacy & Integrations'} />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium">Featured Projects Limit</label>
                <Input
                  type="number"
                  min={1}
                  max={12}
                  value={settings.featuredProjectsLimit}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      featuredProjectsLimit: Number(e.target.value) || 3,
                    })
                  }
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium">Privacy Retention (Days)</label>
                <Input
                  type="number"
                  min={30}
                  max={3650}
                  value={settings.privacyRetentionDays ?? ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      privacyRetentionDays: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium">Max Upload Size (MB)</label>
                <Input type="number" min={1} max={50} value={settings.maxUploadSizeMb} readOnly />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border-subtle bg-bg-secondary p-4">
              <div>
                <p className="text-xs font-semibold">Telegram Bot Integration (Server-side)</p>
                <p className="mt-0.5 text-xs text-fg-muted">
                  Secrets remain exclusively on the Express.js Backend (BR14).
                </p>
              </div>
              <Badge variant="outline">{settings.telegramStatus}</Badge>
            </div>

            <div className="flex items-center gap-4 border-t border-border-subtle pt-4">
              <Button type="submit" disabled={saving || Boolean(uploadingField)}>
                <Save className="h-4 w-4" />
                <span>{saving ? 'Saving...' : t.common.save}</span>
              </Button>
              {notice && <span className="font-mono text-xs text-fg-secondary">{notice.message}</span>}
            </div>
          </Card>
        </form>
      )}
    </AdminShell>
  );
}
