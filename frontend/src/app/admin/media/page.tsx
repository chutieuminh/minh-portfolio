'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import type { MediaAsset, MediaVisibility } from '@/types/domain';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminCardHeader, AdminEmptyState, AdminNotice } from '@/components/admin/AdminUi';
import { Badge, Button, Card, Input, LoadingSkeleton, Select } from '@/components/ui/Primitives';

export default function AdminMediaPage() {
  const { t } = useI18n();
  const cached = peekViewCache<MediaAsset[]>('admin:media');
  const [assets, setAssets] = useState<MediaAsset[]>(() => cached ?? []);
  const [loading, setLoading] = useState(() => !cached);
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<MediaVisibility>('private');

  useEffect(() => {
    void apiClient.getAdminMedia().then(rows => {
      setViewCache('admin:media', rows);
      setAssets(rows);
    }).catch(error => setError(error.message)).finally(() => setLoading(false));
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || saving) return;
    setSaving(true);
    setError(null);
    try {
      setAssets(await apiClient.addMediaAsset(file, visibility));
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (error) {
      setError(error instanceof Error ? error.message : t.common.errorFallback);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(t.common.confirmDelete)) return;
    setDeletingId(id);
    setError(null);
    try {
      setAssets(await apiClient.deleteMediaAsset(id));
    } catch (error) {
      setError(error instanceof Error ? error.message : t.common.errorFallback);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AdminShell
      title={t.admin.nav.media}
      subtitle="Separated public showcase assets and private operational documents (FR-A11)"
    >
      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : (
        <div className="max-w-5xl space-y-5">
          <Card className="space-y-4">
            <AdminCardHeader title="Upload Media" />
            <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-7">
                <Input
                  ref={fileInputRef}
                  type="file"
                  aria-label="Media file"
                  accept=".pdf,.png,.jpeg,.jpg,.webp,.mp4,.webm"
                  required
                  className="py-2 file:mr-3 file:rounded-xs file:border-0 file:bg-bg-tertiary file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-fg-primary"
                  onChange={e => setFile(e.target.files?.[0] ?? null)}
                />
              </div>
              <div className="md:col-span-3">
                <Select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as MediaVisibility)}
                >
                  <option value="public">Public</option>
                  <option value="private">Private</option>
                </Select>
              </div>
              <div className="md:col-span-2">
                <Button type="submit" className="h-11 w-full" disabled={saving}>
                  <Plus className="h-3.5 w-3.5" />
                  {saving ? 'Uploading...' : 'Add'}
                </Button>
              </div>
            </form>
          </Card>

          {error && <AdminNotice message={error} variant="error" />}

          {assets.length === 0 ? (
            <AdminEmptyState message={t.common.emptyState} />
          ) : (
            <Card className="overflow-hidden p-0 sm:p-0">
              <div className="divide-y divide-border-subtle">
                {assets.map((asset) => (
                  <div
                    key={asset.id}
                    className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-surface-hover sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-medium text-fg-primary">
                          {asset.fileName}
                        </span>
                        <Badge variant={asset.visibility === 'private' ? 'solid' : 'outline'}>
                          {asset.visibility}
                        </Badge>
                      </div>
                      <p className="truncate font-mono text-[11px] text-fg-muted">{asset.id}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <a
                        href={asset.url}
                        className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-border-default bg-bg-primary px-3 text-xs font-medium text-fg-secondary transition-colors hover:border-border-strong hover:bg-surface-hover hover:text-fg-primary"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download</span>
                      </a>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={deletingId === asset.id}
                        onClick={() => handleDelete(asset.id)}
                        aria-label={`Delete ${asset.fileName}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </AdminShell>
  );
}
