'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquarePlus, Paperclip, Search } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import {
  ALL_CRM_STATUSES,
  ALLOWED_CRM_TRANSITIONS,
  requiresTransitionReason,
} from '@/lib/crm/transitions';
import { useI18n } from '@/lib/i18n/context';
import type { Inquiry, InquiryStatus } from '@/types/domain';
import { cn } from '@/lib/cn';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminNotice } from '@/components/admin/AdminUi';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  LoadingSkeleton,
  Textarea,
} from '@/components/ui/Primitives';

export default function AdminInquiriesPage() {
  const { t } = useI18n();
  const cachedRows = peekViewCache<Inquiry[]>('admin:inquiries');
  const [inquiries, setInquiries] = useState<Inquiry[]>(() => cachedRows ?? []);
  const [selectedId, setSelectedId] = useState<string | null>(() => cachedRows?.[0]?.id ?? null);
  const [statusFilter, setStatusFilter] = useState<InquiryStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(() => !cachedRows);
  const [error, setError] = useState<string | null>(null);

  const [transitionNote, setTransitionNote] = useState('');
  const [newNote, setNewNote] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [addingNote, setAddingNote] = useState(false);

  const loadData = useCallback(async () => {
    const hasCache = Boolean(peekViewCache<Inquiry[]>('admin:inquiries'));
    if (!hasCache) setLoading(true);
    setError(null);
    try {
      const rows = setViewCache('admin:inquiries', await apiClient.getInquiries());
      const linked = new URLSearchParams(window.location.search).get('id');
      const linkedRow = linked ? rows.find((row) => row.id === linked) : undefined;
      setInquiries(rows);
      setSelectedId((prev) => linkedRow?.id ?? prev ?? rows[0]?.id ?? null);
    } catch (err) {
      if (!hasCache) setError(err instanceof Error ? err.message : t.common.errorFallback);
    } finally {
      setLoading(false);
    }
  }, [t.common.errorFallback]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    return inquiries.filter((i) => {
      if (statusFilter !== 'all' && i.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${i.customerName} ${i.customerEmail} ${i.brief} ${i.serviceTitle ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [inquiries, statusFilter, search]);

  useEffect(() => {
    setActionError(null);
    setTransitionNote('');
    if (!selectedId) return;
    let active = true;
    void apiClient.getInquiry(selectedId).then(row => {
      if (active && row) setInquiries(prev => prev.map(item => item.id === row.id ? row : item));
    }).catch(error => { if (active) setActionError(error.message); });
    return () => { active = false; };
  }, [selectedId]);

  const selected = inquiries.find((i) => i.id === selectedId) ?? null;

  const handleStatusChange = async (nextStatus: InquiryStatus) => {
    if (!selected || updatingStatus) return;
    setActionError(null);
    if (requiresTransitionReason(selected.status, nextStatus) && !transitionNote.trim()) {
      setActionError('Please enter a transition reason/note before cancelling or reopening.');
      return;
    }
    setUpdatingStatus(true);
    try {
      const updated = await apiClient.updateInquiryStatus(selected.id, {
        status: nextStatus,
        note: transitionNote.trim() || undefined,
      });
      setInquiries((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setTransitionNote('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !newNote.trim() || addingNote) return;
    setActionError(null);
    setAddingNote(true);
    try {
      const updated = await apiClient.addInquiryNote(selected.id, newNote);
      setInquiries((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setNewNote('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to add note.');
    } finally {
      setAddingNote(false);
    }
  };

  return (
    <AdminShell
      title={t.admin.nav.inquiries}
      subtitle="CRM Workflow: New → Consulting → Quoted → In Progress → Completed / Cancelled"
    >
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : error ? (
        <ErrorState title={t.common.errorTitle} message={error} onRetry={loadData} />
      ) : (
        <div className="space-y-5">
          {/* Status Pipeline Filters */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="admin-sidebar-scroll flex flex-nowrap gap-1.5 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible md:pb-0">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={cn(
                  'shrink-0 whitespace-nowrap rounded-md border px-3 py-1.5 font-mono text-xs transition-colors',
                  statusFilter === 'all'
                    ? 'border-bg-inverse bg-bg-inverse text-fg-inverse'
                    : 'border-border-default bg-bg-primary text-fg-secondary hover:border-border-strong hover:text-fg-primary',
                )}
              >
                All ({inquiries.length})
              </button>
              {ALL_CRM_STATUSES.map((st) => {
                const count = inquiries.filter((i) => i.status === st).length;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={cn(
                      'shrink-0 whitespace-nowrap rounded-md border px-3 py-1.5 font-mono text-xs transition-colors',
                      statusFilter === st
                        ? 'border-bg-inverse bg-bg-inverse text-fg-inverse'
                        : 'border-border-default bg-bg-primary text-fg-secondary hover:border-border-strong hover:text-fg-primary',
                    )}
                  >
                    {t.crmStatus[st]} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full shrink-0 md:w-64 lg:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-muted" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search leads..."
                className="h-9 pl-9 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-6">
            {/* Lead List */}
            <Card className="overflow-hidden p-0 sm:p-0 lg:col-span-5">
              <div className="admin-sidebar-scroll divide-y divide-border-subtle lg:max-h-[calc(100vh-14rem)] lg:overflow-y-auto">
                {filtered.length === 0 ? (
                  <p className="p-6 text-xs text-fg-muted">{t.common.emptyState}</p>
                ) : (
                  filtered.map((inq) => (
                    <button
                      key={inq.id}
                      type="button"
                      onClick={() => setSelectedId(inq.id)}
                      className={cn(
                        'block w-full p-4 text-left transition-colors',
                        selectedId === inq.id ? 'bg-bg-secondary' : 'hover:bg-surface-hover',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold">{inq.customerName}</span>
                        <Badge variant={selectedId === inq.id ? 'solid' : 'outline'}>
                          {t.crmStatus[inq.status]}
                        </Badge>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-fg-muted">
                        {inq.customerEmail} · {inq.serviceTitle ?? 'General'}
                      </p>
                      <p className="mt-2 line-clamp-2 text-xs text-fg-secondary">{inq.brief}</p>
                    </button>
                  ))
                )}
              </div>
            </Card>

            {/* Lead Detail & CRM Controls */}
            <Card className="lg:col-span-7">
              {!selected ? (
                <p className="text-sm text-fg-muted">Select an inquiry to inspect details.</p>
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-4">
                    <div>
                      <h2 className="font-display text-lg font-semibold">
                        {selected.customerName}
                      </h2>
                      <p className="font-mono text-xs text-fg-muted">
                        {selected.customerEmail}
                        {selected.customerPhone ? ` · ${selected.customerPhone}` : ''}
                      </p>
                    </div>
                    <Badge variant="solid">{t.crmStatus[selected.status]}</Badge>
                  </div>

                  {/* Brief Details */}
                  <div className="grid grid-cols-1 gap-3 rounded-sm bg-bg-secondary p-4 text-xs sm:grid-cols-3">
                    <div>
                      <span className="mono-label">Service</span>
                      <p className="mt-1 font-medium text-fg-primary">
                        {selected.serviceTitle ?? 'General Inquiry'}
                      </p>
                    </div>
                    <div>
                      <span className="mono-label">Est. Budget</span>
                      <p className="mt-1 font-medium text-fg-primary">
                        {selected.estimatedBudget ?? 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <span className="mono-label">Desired Timeline</span>
                      <p className="mt-1 font-medium text-fg-primary">
                        {selected.desiredTimeline ?? 'Not specified'}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h3 className="mono-label mb-2">Client Brief</h3>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-fg-primary">
                      {selected.brief}
                    </p>
                  </div>

                  {/* Private Attachments (BR10) */}
                  {selected.attachments.length > 0 && (
                    <div>
                      <h3 className="mono-label mb-2">Private Attachments (Admin Only)</h3>
                      <ul className="space-y-1.5">
                        {selected.attachments.map((att) => (
                          <li
                            key={att.id}
                            className="flex flex-wrap items-center gap-2 rounded-sm border border-border-subtle px-3 py-2 font-mono text-xs"
                          >
                            <Paperclip className="h-3.5 w-3.5 shrink-0 text-fg-muted" />
                            <span className="min-w-0 truncate">
                              {att.url ? <a className="underline" href={att.url}>{att.fileName}</a> : att.fileName}
                            </span>
                            <span className="text-fg-muted">
                              ({(att.sizeBytes / 1024).toFixed(0)} KB)
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Controlled CRM Transitions (UC03) */}
                  <div className="border-t border-border-subtle pt-5">
                    <h3 className="mono-label mb-3">Transition Status</h3>
                    <Input
                      value={transitionNote}
                      onChange={(e) => setTransitionNote(e.target.value)}
                      placeholder="Optional note (required for Cancel / Reopen)..."
                      className="mb-3 h-9 text-xs"
                    />
                    {actionError && <AdminNotice message={actionError} variant="error" className="mb-3" />}
                    <div className="flex flex-wrap gap-2">
                      {ALLOWED_CRM_TRANSITIONS[selected.status].map((next) => (
                        <Button
                          key={next}
                          variant={next === 'cancelled' ? 'danger' : 'secondary'}
                          size="sm"
                          disabled={updatingStatus}
                          onClick={() => handleStatusChange(next)}
                        >
                          Move to {t.crmStatus[next]}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Internal Notes */}
                  <div className="border-t border-border-subtle pt-5">
                    <h3 className="mono-label mb-3">Internal Notes</h3>
                    <form onSubmit={handleAddNote} className="mb-4 flex flex-col gap-2 sm:flex-row">
                      <Textarea
                        rows={2}
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        placeholder="Add private consultation note..."
                        className="text-xs"
                      />
                      <Button type="submit" size="sm" disabled={addingNote} className="w-full sm:w-auto sm:self-end">
                        <MessageSquarePlus className="h-3.5 w-3.5" />
                        {addingNote ? 'Adding...' : 'Add'}
                      </Button>
                    </form>
                    <div className="space-y-2">
                      {selected.notes.map((n) => (
                        <div
                          key={n.id}
                          className="rounded-sm border border-border-subtle bg-bg-secondary p-3 text-xs"
                        >
                          <p className="text-fg-primary">{n.content}</p>
                          <p className="mt-1 font-mono text-[10px] text-fg-muted">
                            {new Date(n.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Status History Log */}
                  <div className="border-t border-border-subtle pt-5">
                    <h3 className="mono-label mb-3">Status History</h3>
                    <ul className="space-y-2 text-xs">
                      {selected.statusHistory.map((h) => (
                        <li
                          key={h.id}
                          className="flex flex-wrap items-baseline justify-between gap-2 border-l-2 border-border-default pl-3"
                        >
                          <span>
                            <strong>
                              {h.fromStatus ? `${t.crmStatus[h.fromStatus]} → ` : ''}
                              {t.crmStatus[h.toStatus]}
                            </strong>{' '}
                            — {h.note}
                          </span>
                          <span className="font-mono text-[10px] text-fg-muted">
                            {new Date(h.changedAt).toLocaleString()}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
