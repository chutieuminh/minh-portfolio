'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import type { ServiceItem } from '@/types/domain';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge, Button, Card, Input, LoadingSkeleton, Textarea } from '@/components/ui/Primitives';

export default function AdminServicesPage() {
  const { t } = useI18n();
  const cached = peekViewCache<ServiceItem[]>('admin:services');
  const [services, setServices] = useState<ServiceItem[]>(() => cached ?? []);
  const [baseline, setBaseline] = useState<typeof services>(() => cached ?? []);
  const [loading, setLoading] = useState(() => !cached);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    void apiClient.getAdminServices().then(rows => {
      setViewCache('admin:services', rows);
      setServices(rows);
      setBaseline(rows);
    }).catch(error => setSavedMsg(error.message)).finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const rows = await apiClient.saveServices(services, baseline);
      setServices(rows);
      setBaseline(rows);
      setSavedMsg('Services updated.');
    } catch (error) {
      setSavedMsg(error instanceof Error ? error.message : t.common.errorFallback);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title={t.admin.nav.services}
      subtitle="Manage Website Design, Development, Deployment, and Maintenance offerings"
      actions={
        <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={() => setServices(prev => [...prev, {
          id: 'service-' + crypto.randomUUID(), slug: '', title: { en: '', vi: '' }, summary: { en: '', vi: '' },
          description: { en: '', vi: '' }, deliverables: [], processSteps: [], visible: false, sortOrder: prev.length,
        }])}><Plus className="h-3.5 w-3.5" /> Add service</Button>
        <Button size="sm" disabled={saving} onClick={handleSave}>
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Saving...' : t.common.save}
        </Button>
        </div>
      }
    >
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <div className="space-y-4">
          {savedMsg && <p className="font-mono text-xs text-fg-secondary">{savedMsg}</p>}
          {services.length === 0 && (
            <Card>
              <p className="text-xs text-fg-muted">{t.common.emptyState}</p>
            </Card>
          )}
          {services.map((srv, idx) => (
            <Card key={srv.id} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3">
                <div className="flex items-center gap-2">
                  <span className="mono-label">Service #{idx + 1}</span>
                  {srv.status === 'archived' ? (
                    <Badge variant="subtle">Archived</Badge>
                  ) : (
                    <Badge variant={srv.visible ? 'solid' : 'outline'}>
                      {srv.visible ? 'Published' : 'Draft'}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <label className="flex cursor-pointer items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={srv.visible}
                      onChange={(e) =>
                        setServices((prev) =>
                          prev.map((x) =>
                            x.id === srv.id
                              ? {
                                  ...x,
                                  visible: e.target.checked,
                                  status: e.target.checked ? 'published' : 'draft',
                                }
                              : x,
                          ),
                        )
                      }
                    />
                    <span>Visible on public site</span>
                  </label>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Archive service"
                    onClick={() =>
                      setServices((prev) =>
                        prev.map((item) =>
                          item.id === srv.id ? { ...item, status: 'archived', visible: false } : item,
                        ),
                      )
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium">Slug *</label>
                <Input
                  aria-label="Service slug"
                  placeholder="website-design"
                  value={srv.slug}
                  onChange={(e) =>
                    setServices((prev) =>
                      prev.map((x) => (x.id === srv.id ? { ...x, slug: e.target.value } : x)),
                    )
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Title (EN) *</label>
                  <Input
                    value={srv.title.en}
                    placeholder="Service title in English"
                    onChange={(e) =>
                      setServices((prev) =>
                        prev.map((x) =>
                          x.id === srv.id ? { ...x, title: { ...x.title, en: e.target.value } } : x,
                        ),
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Title (VI) *</label>
                  <Input
                    value={srv.title.vi}
                    placeholder="Tên dịch vụ bằng tiếng Việt"
                    onChange={(e) =>
                      setServices((prev) =>
                        prev.map((x) =>
                          x.id === srv.id ? { ...x, title: { ...x.title, vi: e.target.value } } : x,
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
                    rows={2}
                    value={srv.summary.en}
                    placeholder="Short summary in English"
                    onChange={(e) =>
                      setServices((prev) =>
                        prev.map((x) =>
                          x.id === srv.id
                            ? { ...x, summary: { ...x.summary, en: e.target.value } }
                            : x,
                        ),
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Summary (VI) *</label>
                  <Textarea
                    rows={2}
                    value={srv.summary.vi}
                    placeholder="Tóm tắt ngắn bằng tiếng Việt"
                    onChange={(e) =>
                      setServices((prev) =>
                        prev.map((x) =>
                          x.id === srv.id
                            ? { ...x, summary: { ...x.summary, vi: e.target.value } }
                            : x,
                        ),
                      )
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {(['en', 'vi'] as const).map((lang) => (
                  <div key={lang}>
                    <label className="mb-1.5 block text-xs font-medium">
                      Description ({lang.toUpperCase()}) *
                    </label>
                    <Textarea
                      rows={3}
                      placeholder={`Description (${lang.toUpperCase()})`}
                      value={srv.description[lang]}
                      onChange={(e) =>
                        setServices((prev) =>
                          prev.map((item) =>
                            item.id === srv.id
                              ? { ...item, description: { ...item.description, [lang]: e.target.value } }
                              : item,
                          ),
                        )
                      }
                    />
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
