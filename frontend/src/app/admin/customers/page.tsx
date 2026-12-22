'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import type { Customer } from '@/types/domain';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminEmptyState } from '@/components/admin/AdminUi';
import { Badge, Card, ErrorState, Input, LoadingSkeleton } from '@/components/ui/Primitives';

export default function AdminCustomersPage() {
  const { t } = useI18n();
  const [customers, setCustomers] = useState<Customer[]>(() => peekViewCache<Customer[]>('admin:customers') ?? []);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(() => !peekViewCache<Customer[]>('admin:customers'));
  const [error, setError] = useState<string | null>(null);

  const loadCustomers = useCallback(async () => {
    const hasCache = Boolean(peekViewCache<Customer[]>('admin:customers'));
    if (!hasCache) setLoading(true);
    setError(null);
    try {
      const list = setViewCache('admin:customers', await apiClient.getCustomers());
      setCustomers(list);
    } catch (err) {
      if (!hasCache) setError(err instanceof Error ? err.message : t.common.errorFallback);
    } finally {
      setLoading(false);
    }
  }, [t.common.errorFallback]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const filtered = useMemo(() => {
    if (!search.trim()) return customers;
    const q = search.trim().toLowerCase();
    return customers.filter(
      (c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q),
    );
  }, [customers, search]);

  return (
    <AdminShell
      title={t.admin.nav.customers}
      subtitle="Client directory linked to inquiries by verified email (BR11)"
    >
      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : error ? (
        <ErrorState
          title={t.common.errorTitle}
          message={error}
          onRetry={loadCustomers}
          retryLabel={t.common.retry}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-muted" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or email..."
                className="h-9 pl-9 text-xs"
              />
            </div>
            <span className="font-mono text-xs text-fg-muted">
              {filtered.length} / {customers.length}
            </span>
          </div>

          {filtered.length === 0 ? (
            <AdminEmptyState message={t.common.emptyState} />
          ) : (
            <Card className="overflow-hidden p-0 sm:p-0">
              {/* Mobile card list */}
              <div className="divide-y divide-border-subtle md:hidden">
                {filtered.map((c) => (
                  <div key={c.id} className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-fg-primary">{c.name}</p>
                        <p className="truncate font-mono text-xs text-fg-muted">{c.email}</p>
                      </div>
                      <Badge variant="subtle">{c.inquiriesCount} inquiries</Badge>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-fg-muted">
                      <span>{c.phone ?? 'No phone'}</span>
                      <span>
                        {c.lastInquiryAt ? new Date(c.lastInquiryAt).toLocaleDateString() : '—'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border-subtle bg-bg-secondary font-mono text-[11px] uppercase text-fg-muted">
                    <tr>
                      <th className="px-5 py-3">Customer</th>
                      <th className="px-5 py-3">Email</th>
                      <th className="px-5 py-3">Phone</th>
                      <th className="px-5 py-3">Inquiries</th>
                      <th className="px-5 py-3">Last Inquiry</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {filtered.map((c) => (
                      <tr key={c.id} className="transition-colors hover:bg-surface-hover">
                        <td className="px-5 py-3.5 font-medium text-fg-primary">{c.name}</td>
                        <td className="px-5 py-3.5 font-mono text-xs">{c.email}</td>
                        <td className="px-5 py-3.5 font-mono text-xs text-fg-muted">
                          {c.phone ?? '—'}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs">{c.inquiriesCount}</td>
                        <td className="px-5 py-3.5 font-mono text-xs text-fg-muted">
                          {c.lastInquiryAt ? new Date(c.lastInquiryAt).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}
    </AdminShell>
  );
}
