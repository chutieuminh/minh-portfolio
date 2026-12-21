'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import type { CertificationItem } from '@/types/domain';
import { AdminShell } from '@/components/admin/AdminShell';
import { Button, Card, Input, LoadingSkeleton } from '@/components/ui/Primitives';

export default function AdminCertificationsPage() {
  const { t } = useI18n();
  const cached = peekViewCache<CertificationItem[]>('admin:certifications');
  const [items, setItems] = useState<CertificationItem[]>(() => cached ?? []);
  const [baseline, setBaseline] = useState<typeof items>(() => cached ?? []);
  const [loading, setLoading] = useState(() => !cached);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    void apiClient.getAdminCertifications().then(rows => {
      setViewCache('admin:certifications', rows);
      setItems(rows);
      setBaseline(rows);
    }).catch(error => setSavedMsg(error.message)).finally(() => setLoading(false));
  }, []);

  const addItem = () => {
    setItems((prev) => [
      {
        id: `cert-${Date.now()}`,
        name: '',
        issuer: '',
        issueDate: '',
        credentialUrl: null,
        sortOrder: prev.length + 1,
        isPlaceholder: false,
      },
      ...prev,
    ]);
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const rows = await apiClient.saveCertifications(items, baseline);
      setItems(rows);
      setBaseline(rows);
      setSavedMsg('Certifications saved.');
    } catch (error) {
      setSavedMsg(error instanceof Error ? error.message : t.common.errorFallback);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title={t.admin.nav.certifications}
      subtitle="Verified credentials and issuing organizations"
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
        <div className="space-y-4">
          {savedMsg && <p className="font-mono text-xs text-fg-secondary">{savedMsg}</p>}
          {items.length === 0 && (
            <Card>
              <p className="text-xs text-fg-muted">{t.common.emptyState}</p>
            </Card>
          )}
          {items.map((item, idx) => (
            <Card key={item.id} className="space-y-4">
              <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                <span className="mono-label">Entry #{idx + 1}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove certification #${idx + 1}`}
                  onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Certification Name *</label>
                  <Input
                    value={item.name}
                    placeholder="e.g. AWS Certified Developer"
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, name: e.target.value, isPlaceholder: false } : x,
                        ),
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Issuer *</label>
                  <Input
                    value={item.issuer}
                    placeholder="e.g. Amazon Web Services"
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) => (x.id === item.id ? { ...x, issuer: e.target.value } : x)),
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Issue Date *</label>
                  <Input
                    type="date"
                    aria-label="Issue date"
                    value={item.issueDate}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) => (x.id === item.id ? { ...x, issueDate: e.target.value } : x)),
                      )
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium">Credential Verification URL</label>
                  <Input
                    value={item.credentialUrl ?? ''}
                    placeholder="https://..."
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, credentialUrl: e.target.value.trim() || null } : x,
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
