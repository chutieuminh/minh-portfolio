'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Upload } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { USE_MOCK_API } from '@/lib/api/config';
import { useI18n } from '@/lib/i18n/context';
import type { CvVersion, Locale } from '@/types/domain';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminCardHeader, AdminNotice, type AdminNoticeState } from '@/components/admin/AdminUi';
import { Badge, Button, Card, Input, LoadingSkeleton, Select } from '@/components/ui/Primitives';

export default function AdminResumePage() {
  const { t, locale: uiLocale } = useI18n();
  const vi = uiLocale === 'vi';
  const cached = peekViewCache<CvVersion[]>('admin:cv');
  const [versions, setVersions] = useState<CvVersion[]>(() => cached ?? []);
  const [loading, setLoading] = useState(() => !cached);
  const [locale, setLocale] = useState<Locale>('en');
  const [versionTag, setVersionTag] = useState('v1.1');
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<AdminNoticeState | null>(null);

  useEffect(() => {
    void apiClient.getAdminCv().then(rows => {
      setViewCache('admin:cv', rows);
      setVersions(rows);
    }).catch(error => setNotice({ variant: 'error', message: error.message })).finally(() => setLoading(false));
  }, []);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (!file) return setNotice({ variant: 'error', message: 'Choose a PDF file.' });
    setSaving(true);
    try {
      setVersions(await apiClient.publishCvVersion(locale, versionTag.trim(), file));
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setNotice({
        variant: 'info',
        message: `Published ${versionTag} (${locale.toUpperCase()}) as the current uploaded PDF.`,
      });
    } catch (error) {
      setNotice({
        variant: 'error',
        message: error instanceof Error ? error.message : t.common.errorFallback,
      });
      await apiClient.getAdminCv().then(setVersions).catch(() => {});
    } finally { setSaving(false); }
  };

  return (
    <AdminShell
      title={t.admin.nav.resume}
      subtitle={vi ? 'CV chính tự cập nhật theo nội dung portfolio.' : 'Your main CV updates with your portfolio content.'}
      actions={
        <Link href="/resume" className="editorial-link text-sm font-medium">
          {vi ? 'Xem CV chính' : 'View main CV'}
        </Link>
      }
    >
      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-6">
          <Card className="space-y-4 lg:col-span-5">
            <AdminCardHeader title={vi ? 'Tải lên bản PDF bổ sung' : 'Upload an additional PDF version'} />
            <form onSubmit={handlePublish} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium">Language</label>
                <Select value={locale} onChange={(e) => setLocale(e.target.value as Locale)}>
                  <option value="en">English (EN)</option>
                  <option value="vi">Vietnamese (VI)</option>
                </Select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium">Version Label</label>
                <Input value={versionTag} onChange={(e) => setVersionTag(e.target.value)} />
              </div>
              <div>
                <label htmlFor="cv-upload" className="mb-1.5 block text-xs font-medium">PDF file</label>
                <Input
                  ref={fileInputRef}
                  id="cv-upload"
                  type="file"
                  accept="application/pdf,.pdf"
                  required
                  className="py-2 file:mr-3 file:rounded-xs file:border-0 file:bg-bg-tertiary file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-fg-primary"
                  onChange={e => setFile(e.target.files?.[0] ?? null)}
                />
              </div>
              {notice && <AdminNotice message={notice.message} variant={notice.variant} />}
              <Button type="submit" size="sm" disabled={saving} className="w-full sm:w-auto">
                <Upload className="h-3.5 w-3.5" />
                <span>{saving ? 'Publishing...' : 'Publish & Set Current'}</span>
              </Button>
            </form>
          </Card>

          <Card className="space-y-4 lg:col-span-7">
            <AdminCardHeader title="Version History" />
            <div className="divide-y divide-border-subtle">
              {versions.length === 0 ? (
                <p className="py-4 text-xs text-fg-muted">{t.common.emptyState}</p>
              ) : (
                versions.map((cv) => (
                  <div
                    key={cv.id}
                    className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-medium text-fg-primary">{cv.fileName}</span>
                        <Badge variant="outline">{cv.locale.toUpperCase()}</Badge>
                        {cv.isCurrent && <Badge variant="solid">Current</Badge>}
                      </div>
                      <p className="mt-1 font-mono text-xs text-fg-muted">
                        {cv.version} · {cv.downloadsCount} downloads
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                      <span className="font-mono text-xs text-fg-muted">
                        {cv.publishedAt ? new Date(cv.publishedAt).toLocaleDateString() : 'Unpublished'}
                      </span>
                      {!USE_MOCK_API && cv.status !== 'archived' && (
                        <Button size="sm" variant="secondary" disabled={saving} onClick={async () => {
                          setSaving(true);
                          try {
                            if (cv.isCurrent) await apiClient.archiveCvVersion(cv.id);
                            else await apiClient.publishCvDraft(cv.id);
                            setVersions(await apiClient.getAdminCv());
                          } catch (error) { setNotice({ variant: 'error', message: error instanceof Error ? error.message : t.common.errorFallback }); }
                          finally { setSaving(false); }
                        }}>{cv.isCurrent ? 'Archive' : 'Publish'}</Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}
    </AdminShell>
  );
}
