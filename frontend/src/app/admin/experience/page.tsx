'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import type { ExperienceItem } from '@/types/domain';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminCardHeader, AdminEmptyState, AdminNotice, type AdminNoticeState } from '@/components/admin/AdminUi';
import { Button, Card, Input, LoadingSkeleton, Textarea } from '@/components/ui/Primitives';

export default function AdminExperiencePage() {
  const { t } = useI18n();
  const cached = peekViewCache<ExperienceItem[]>('admin:experience');
  const [items, setItems] = useState<ExperienceItem[]>(() => cached ?? []);
  const [baseline, setBaseline] = useState<typeof items>(() => cached ?? []);
  const [loading, setLoading] = useState(() => !cached);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<AdminNoticeState | null>(null);

  useEffect(() => {
    void apiClient.getAdminExperience().then(rows => {
      setViewCache('admin:experience', rows);
      setItems(rows);
      setBaseline(rows);
    }).catch(error => setNotice({ variant: 'error', message: error.message })).finally(() => setLoading(false));
  }, []);

  const addItem = () => {
    setItems((prev) => [
      {
        id: `exp-${Date.now()}`,
        organization: '',
        role: { en: '', vi: '' },
        period: '',
        startDate: null,
        endDate: null,
        location: { en: 'Vietnam', vi: 'Việt Nam' },
        summary: { en: '', vi: '' },
        responsibilities: [],
        outcomes: [],
        sortOrder: prev.length + 1,
        isPlaceholder: false,
      },
      ...prev,
    ]);
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setNotice(null);
    try {
      const rows = await apiClient.saveExperiences(items, baseline);
      setItems(rows);
      setBaseline(rows);
      setNotice({ variant: 'info', message: 'Experience entries saved.' });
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
      title={t.admin.nav.experience}
      subtitle="Chronological work history and role contributions"
      actions={
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={addItem}>
            <Plus className="h-3.5 w-3.5" />
            Add
          </Button>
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
          {items.length === 0 && <AdminEmptyState message={t.common.emptyState} />}
          {items.map((item, idx) => (
            <Card key={item.id} className="space-y-4">
              <AdminCardHeader
                eyebrow={`Entry #${idx + 1}`}
                actions={
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove experience #${idx + 1}`}
                    onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                }
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Organization *</label>
                  <Input
                    value={item.organization}
                    placeholder="Company or Organization"
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, organization: e.target.value } : x,
                        ),
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Display Period</label>
                  <Input
                    value={item.period}
                    placeholder="e.g. 2024 – Present"
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) => (x.id === item.id ? { ...x, period: e.target.value } : x)),
                      )
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Start Date</label>
                  <Input
                    type="date"
                    aria-label="Start date"
                    value={item.startDate ?? ''}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) => (x.id === item.id ? { ...x, startDate: e.target.value || null } : x)),
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">End Date</label>
                  <Input
                    type="date"
                    aria-label="End date"
                    value={item.endDate ?? ''}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) => (x.id === item.id ? { ...x, endDate: e.target.value || null } : x)),
                      )
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Role (EN) *</label>
                  <Input
                    value={item.role.en}
                    placeholder="Role in English"
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, role: { ...x.role, en: e.target.value } } : x,
                        ),
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Role (VI) *</label>
                  <Input
                    value={item.role.vi}
                    placeholder="Chức vụ bằng tiếng Việt"
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, role: { ...x.role, vi: e.target.value } } : x,
                        ),
                      )
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Summary (EN) *</label>
                  <Textarea
                    rows={3}
                    value={item.summary.en}
                    placeholder="Summary in English"
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id
                            ? { ...x, summary: { ...x.summary, en: e.target.value }, isPlaceholder: false }
                            : x,
                        ),
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Summary (VI) *</label>
                  <Textarea
                    rows={3}
                    aria-label="Vietnamese summary"
                    placeholder="Mô tả công việc bằng tiếng Việt"
                    value={item.summary.vi}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, summary: { ...x.summary, vi: e.target.value } } : x,
                        ),
                      )
                    }
                  />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
