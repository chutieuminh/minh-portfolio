'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import type { SkillGroup } from '@/types/domain';
import { AdminShell } from '@/components/admin/AdminShell';
import { Button, Card, Input, LoadingSkeleton } from '@/components/ui/Primitives';

export default function AdminSkillsPage() {
  const { t } = useI18n();
  const cached = peekViewCache<SkillGroup[]>('admin:skills');
  const [groups, setGroups] = useState<SkillGroup[]>(() => cached ?? []);
  const [baseline, setBaseline] = useState<typeof groups>(() => cached ?? []);
  const [loading, setLoading] = useState(() => !cached);
  const [saving, setSaving] = useState(false);
  const [newSkillText, setNewSkillText] = useState<Record<string, string>>({});
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    void apiClient.getAdminSkills().then(rows => {
      setViewCache('admin:skills', rows);
      setGroups(rows);
      setBaseline(rows);
    }).catch(error => setSavedMsg(error.message)).finally(() => setLoading(false));
  }, []);

  const addSkill = (groupId: string) => {
    const name = (newSkillText[groupId] ?? '').trim();
    if (!name) return;
    setGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? {
              ...g,
              skills: [
                ...g.skills,
                {
                  id: `sk-${Date.now()}`,
                  groupId,
                  name,
                  sortOrder: g.skills.length + 1,
                  visible: true,
                },
              ],
            }
          : g,
      ),
    );
    setNewSkillText((prev) => ({ ...prev, [groupId]: '' }));
  };

  const removeSkill = (groupId: string, skillId: string) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.id === groupId ? { ...g, skills: g.skills.filter((s) => s.id !== skillId) } : g,
      ),
    );
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const rows = await apiClient.saveSkillGroups(groups, baseline);
      setGroups(rows);
      setBaseline(rows);
      setSavedMsg('Skills updated.');
    } catch (error) {
      setSavedMsg(error instanceof Error ? error.message : t.common.errorFallback);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title={t.admin.nav.skills}
      subtitle="Manage technical groups and skills without arbitrary percentage bars"
      actions={
        <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={() => setGroups(previous => [...previous, {
          id: 'group-' + crypto.randomUUID(), name: { en: '', vi: '' }, description: { en: '', vi: '' },
          sortOrder: previous.length, visible: true, skills: [],
        }])}><Plus className="h-3.5 w-3.5" /> Add group</Button>
        <Button size="sm" disabled={saving} onClick={handleSave}>
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? 'Saving...' : t.common.save}</span>
        </Button>
        </div>
      }
    >
      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : (
        <div className="space-y-5">
          {savedMsg && <p className="font-mono text-xs text-fg-secondary">{savedMsg}</p>}
          {groups.length === 0 ? (
            <Card>
              <p className="text-xs text-fg-muted">{t.common.emptyState}</p>
            </Card>
          ) : (
            groups.map((group, idx) => (
              <Card key={group.id} className="space-y-4">
                <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                  <span className="mono-label">Group #{idx + 1}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Remove group"
                    onClick={() => setGroups((prev) => prev.filter((item) => item.id !== group.id))}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {(['en', 'vi'] as const).map((lang) => (
                    <div key={lang}>
                      <label className="mb-1.5 block text-xs font-medium">
                        Group Name ({lang.toUpperCase()}) *
                      </label>
                      <Input
                        value={group.name[lang]}
                        aria-label={`Group name (${lang})`}
                        placeholder={lang === 'en' ? 'e.g. Frontend Engineering' : 'VD: Phát triển Frontend'}
                        onChange={(e) =>
                          setGroups((prev) =>
                            prev.map((item) =>
                              item.id === group.id
                                ? { ...item, name: { ...item.name, [lang]: e.target.value } }
                                : item,
                            ),
                          )
                        }
                      />
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {group.skills.map((skill) => (
                    <span
                      key={skill.id}
                      className="inline-flex items-center gap-1.5 rounded-sm border border-border-default bg-bg-secondary px-2.5 py-1 font-mono text-xs"
                    >
                      <span>{skill.name}</span>
                      <button
                        type="button"
                        onClick={() => removeSkill(group.id, skill.id)}
                        aria-label={`Remove ${skill.name}`}
                        className="text-fg-muted hover:text-fg-primary"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex max-w-md gap-2">
                  <Input
                    value={newSkillText[group.id] ?? ''}
                    onChange={(e) =>
                      setNewSkillText((prev) => ({ ...prev, [group.id]: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSkill(group.id);
                      }
                    }}
                    placeholder="Add technology..."
                    className="h-9 text-xs"
                  />
                  <Button type="button" variant="secondary" size="sm" onClick={() => addSkill(group.id)}>
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      )}
    </AdminShell>
  );
}
