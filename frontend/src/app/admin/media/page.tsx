'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import type { MediaAsset, MediaVisibility } from '@/types/domain';
import { AdminShell } from '@/components/admin/AdminShell';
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
        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-display text-sm font-semibold">Upload Media</h2>
            <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-8">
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
              <div className="md:col-span-2">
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

          {error && (
            <p role="alert" className="rounded-sm border border-border-strong bg-bg-secondary px-4 py-3 text-xs text-fg-primary">
              {error}
            </p>
          )}
          <Card>
            {assets.length === 0 ? (
              <p className="text-xs text-fg-muted">{t.common.emptyState}</p>
            ) : (
              <div className="divide-y divide-border-subtle">
                {assets.map((asset) => (
                  <div key={asset.id} className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium">{asset.fileName}</span>
                        <Badge variant={asset.visibility === 'private' ? 'solid' : 'outline'}>
                          {asset.visibility}
                        </Badge>
                      </div>
                      <p className="truncate font-mono text-xs text-fg-muted">{asset.id}</p><a className="text-xs underline" href={asset.url}>Download</a>
                    </div>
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
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </AdminShell>
  );
}
