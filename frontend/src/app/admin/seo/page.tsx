'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import type { SeoEntry } from '@/types/domain';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminCardHeader, AdminEmptyState, AdminNotice, type AdminNoticeState } from '@/components/admin/AdminUi';
import { Button, Card, Input, LoadingSkeleton, Select, Textarea } from '@/components/ui/Primitives';

export default function AdminSeoPage() {
  const { t } = useI18n();
  const cached = peekViewCache<SeoEntry[]>('admin:seo');
  const [entries, setEntries] = useState<SeoEntry[]>(() => cached ?? []);
  const [loading, setLoading] = useState(() => !cached);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<AdminNoticeState | null>(null);

  useEffect(() => {
    void apiClient.getAdminSeo().then(rows => {
      setViewCache('admin:seo', rows);
      setEntries(rows);
    }).catch(error => setNotice({ variant: 'error', message: error.message })).finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setNotice(null);
    try {
      setEntries(await apiClient.saveSeoEntries(entries));
      setNotice({ variant: 'info', message: 'SEO metadata updated.' });
    } catch (error) {
      setNotice({
        variant: 'error',
        message: error instanceof Error ? error.message : t.common.errorFallback,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title={t.admin.nav.seo}
      subtitle="Per-route bilingual metadata, Open Graph, and canonical governance"
      actions={
        <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={() => setEntries(prev => [...prev, {
          id: crypto.randomUUID(), route: '/', locale: 'en', metaTitle: '', metaDescription: '', ogImage: null, noIndex: false,
        }])}><Plus className="h-3.5 w-3.5" /> Add page metadata</Button>
        <Button size="sm" disabled={saving} onClick={handleSave}>
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Saving...' : t.common.save}
        </Button>
        </div>
      }
    >
      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : (
        <div className="max-w-5xl space-y-5">
          {notice && <AdminNotice message={notice.message} variant={notice.variant} />}
          {entries.length === 0 && <AdminEmptyState message={t.common.emptyState} />}
          {entries.map((entry, idx) => (
            <Card key={entry.id} className="space-y-4">
              <AdminCardHeader
                eyebrow={`Entry #${idx + 1}`}
                actions={
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label="Remove SEO entry"
                    onClick={() => setEntries((prev) => prev.filter((row) => row.id !== entry.id))}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                }
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_140px]">
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Public Route *</label>
                  <Input
                    aria-label="Route"
                    placeholder="/about"
                    value={entry.route}
                    onChange={(e) =>
                      setEntries((prev) =>
                        prev.map((row) => (row.id === entry.id ? { ...row, route: e.target.value } : row)),
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Language</label>
                  <Select
                    aria-label="Language"
                    value={entry.locale}
                    onChange={(e) =>
                      setEntries((prev) =>
                        prev.map((row) =>
                          row.id === entry.id ? { ...row, locale: e.target.value === 'vi' ? 'vi' : 'en' } : row,
                        ),
                      )
                    }
                  >
                    <option value="en">English (EN)</option>
                    <option value="vi">Tiếng Việt (VI)</option>
                  </Select>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium">Meta Title *</label>
                <Input
                  aria-label="Meta title"
                  placeholder="Page meta title"
                  value={entry.metaTitle}
                  onChange={(e) =>
                    setEntries((prev) =>
                      prev.map((x) => (x.id === entry.id ? { ...x, metaTitle: e.target.value } : x)),
                    )
                  }
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium">Meta Description *</label>
                <Textarea
                  rows={2}
                  aria-label="Meta description"
                  placeholder="Search snippet description"
                  value={entry.metaDescription}
                  onChange={(e) =>
                    setEntries((prev) =>
                      prev.map((x) =>
                        x.id === entry.id ? { ...x, metaDescription: e.target.value } : x,
                      ),
                    )
                  }
                />
              </div>
            </Card>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
