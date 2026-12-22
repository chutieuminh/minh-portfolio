'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import type { EducationItem } from '@/types/domain';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminCardHeader, AdminEmptyState, AdminNotice, type AdminNoticeState } from '@/components/admin/AdminUi';
import { Button, Card, Input, LoadingSkeleton, Textarea } from '@/components/ui/Primitives';

export default function AdminEducationPage() {
  const { t } = useI18n();
  const cached = peekViewCache<EducationItem[]>('admin:education');
  const [items, setItems] = useState<EducationItem[]>(() => cached ?? []);
  const [baseline, setBaseline] = useState<typeof items>(() => cached ?? []);
  const [loading, setLoading] = useState(() => !cached);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<AdminNoticeState | null>(null);

  useEffect(() => {
    void apiClient.getAdminEducation().then(rows => {
      setViewCache('admin:education', rows);
      setItems(rows);
      setBaseline(rows);
    }).catch(error => setNotice({ variant: 'error', message: error.message })).finally(() => setLoading(false));
  }, []);

  const addItem = () => {
    setItems((prev) => [
      {
        id: `edu-${Date.now()}`,
        institution: '',
        degree: { en: '', vi: '' },
        field: { en: '', vi: '' },
        period: '',
        startDate: '',
        endDate: null,
        details: { en: '', vi: '' },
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
      const rows = await apiClient.saveEducation(items, baseline);
      setItems(rows);
      setBaseline(rows);
      setNotice({ variant: 'info', message: 'Education records saved.' });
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
      title={t.admin.nav.education}
      subtitle="Academic degrees and institutions"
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
        <LoadingSkeleton rows={2} />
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
                    aria-label={`Remove education #${idx + 1}`}
                    onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                }
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Institution *</label>
                  <Input
                    value={item.institution}
                    placeholder="University or School"
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, institution: e.target.value, isPlaceholder: false } : x,
                        ),
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Display Period</label>
                  <Input
                    value={item.period}
                    placeholder="e.g. 2022 – 2026"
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
                  <label className="mb-1.5 block text-xs font-medium">Start Date *</label>
                  <Input
                    type="date"
                    aria-label="Start date"
                    value={item.startDate ?? ''}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) => (x.id === item.id ? { ...x, startDate: e.target.value } : x)),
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
                  <label className="mb-1.5 block text-xs font-medium">Degree (EN) *</label>
                  <Input
                    value={item.degree.en}
                    placeholder="e.g. Bachelor of Engineering"
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, degree: { ...x.degree, en: e.target.value } } : x,
                        ),
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Degree (VI) *</label>
                  <Input
                    aria-label="Degree (VI)"
                    placeholder="VD: Kỹ sư / Cử nhân"
                    value={item.degree.vi}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, degree: { ...x.degree, vi: e.target.value } } : x,
                        ),
                      )
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Field of Study (EN) *</label>
                  <Input
                    value={item.field.en}
                    placeholder="e.g. Software Engineering"
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, field: { ...x.field, en: e.target.value } } : x,
                        ),
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Field of Study (VI) *</label>
                  <Input
                    aria-label="Field (VI)"
                    placeholder="VD: Kỹ thuật phần mềm"
                    value={item.field.vi}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, field: { ...x.field, vi: e.target.value } } : x,
                        ),
                      )
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Details (EN)</label>
                  <Textarea
                    rows={3}
                    value={item.details.en}
                    placeholder="Coursework, GPA, achievements..."
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id
                            ? { ...x, details: { ...x.details, en: e.target.value } }
                            : x,
                        ),
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Details (VI)</label>
                  <Textarea
                    rows={3}
                    aria-label="Details (VI)"
                    value={item.details.vi}
                    placeholder="Chuyên ngành, thành tích..."
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id
                            ? { ...x, details: { ...x.details, vi: e.target.value } }
                            : x,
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
