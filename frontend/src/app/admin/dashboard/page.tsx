'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Bell, RefreshCw } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import type { DashboardData } from '@/types/domain';
import type { DashboardQueryParams } from '@/types/api';
import { cn } from '@/lib/cn';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminNotice } from '@/components/admin/AdminUi';
import { Badge, Button, Card, ErrorState, Input, LoadingSkeleton, Select } from '@/components/ui/Primitives';

const RANGES: Array<{ value: DashboardQueryParams['range']; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
  { value: 'custom', label: 'Custom' },
];

export default function AdminDashboardPage() {
  const { t } = useI18n();
  const [range, setRange] = useState<DashboardQueryParams['range']>('30d');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [interval, setInterval] = useState<NonNullable<DashboardQueryParams['interval']>>('daily');
  const cacheKey = `admin:dashboard:${range}:${interval}:${from}:${to}`;
  const [data, setData] = useState<DashboardData | null>(() => peekViewCache<DashboardData>(cacheKey) ?? null);
  const [loading, setLoading] = useState(() => !peekViewCache<DashboardData>(cacheKey));
  const [error, setError] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [retryError, setRetryError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const loadDashboard = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    if (range === 'custom' && (!from || !to)) {
      setLoading(false);
      setError('Choose both dates to load a custom range.');
      return;
    }
    const cached = peekViewCache<DashboardData>(cacheKey);
    if (cached) {
      setData(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await apiClient.getDashboard({ range, interval,
        from: range === 'custom' ? from : undefined, to: range === 'custom' ? to : undefined });
      if (reqId !== requestIdRef.current) return;
      setViewCache(cacheKey, res);
      setData(res);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      if (!cached) {
        setError(err instanceof Error ? err.message : t.common.errorFallback);
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [cacheKey, range, from, to, interval, t.common.errorFallback]);

  const leadsChartData = useMemo(
    () =>
      (data?.leadsByStatus ?? []).map((item) => ({
        status: t.crmStatus[item.status],
        count: item.count,
      })),
    [data?.leadsByStatus, t.crmStatus],
  );

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleRetryNotification = async (id: string) => {
    setRetryingId(id);
    setRetryError(null);
    try {
      await apiClient.retryNotification(id);
      await loadDashboard();
    } catch (err) {
      setRetryError(err instanceof Error ? err.message : t.common.errorFallback);
    } finally {
      setRetryingId(null);
    }
  };

  return (
    <AdminShell
      title={t.admin.nav.dashboard}
      subtitle="Timezone: Asia/Ho_Chi_Minh · First-party analytics & CRM metrics"
      actions={
        <div className="flex items-center gap-1 rounded-sm border border-border-default p-0.5">
          {RANGES.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setRange(item.value)}
              className={cn(
                'rounded-xs px-2.5 py-1 font-mono text-[11px] transition-colors',
                range === item.value
                  ? 'bg-bg-inverse text-fg-inverse'
                  : 'text-fg-secondary hover:text-fg-primary',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      }
    >
      <div className="mb-5 flex flex-wrap items-center gap-2.5">
        {range === 'custom' && (
          <>
            <Input
              aria-label="From date"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="h-9 w-full text-xs sm:w-40"
            />
            <Input
              aria-label="To date"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="h-9 w-full text-xs sm:w-40"
            />
          </>
        )}
        <Select
          className="h-9 w-full text-xs sm:w-36"
          aria-label="Aggregation"
          value={interval}
          onChange={(e) => setInterval(e.target.value as typeof interval)}
        >
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </Select>
      </div>
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : error || !data ? (
        <ErrorState
          title={t.common.errorTitle}
          message={error ?? t.common.errorFallback}
          onRetry={loadDashboard}
        />
      ) : (
        <div className="space-y-6">
          {/* 6 KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6">
            {[
              { label: 'Page Views', value: String(data.kpis.pageViews) },
              { label: 'Sessions', value: String(data.kpis.sessions) },
              { label: 'Project Views', value: String(data.kpis.projectViews) },
              { label: 'CV Downloads', value: String(data.kpis.cvDownloads) },
              { label: 'New Leads', value: String(data.kpis.newLeads) },
              {
                label: 'Conversion Rate',
                value:
                  data.kpis.conversionRate === null ? 'N/A' : `${data.kpis.conversionRate}%`,
              },
            ].map((kpi) => (
              <Card key={kpi.label} className="p-4 sm:p-5">
                <p className="mono-label truncate">{kpi.label}</p>
                <p className="mt-2.5 font-display text-xl font-semibold text-fg-primary sm:mt-3 sm:text-2xl">
                  {kpi.value}
                </p>
              </Card>
            ))}
          </div>

          {/* Primary Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold">
                  Page Views & Sessions Over Time
                </h2>
                <span className="mono-label">{range}</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.trafficSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} allowDecimals={false} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-primary)',
                        border: '1px solid var(--border-default)',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="pageViews"
                      name="Page Views"
                      stroke="var(--fg-primary)"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="sessions"
                      name="Sessions"
                      stroke="var(--fg-muted)"
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      dot={{ r: 2 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold">Leads by CRM Status</h2>
                <Link href="/admin/inquiries" className="font-mono text-xs underline">
                  Open CRM
                </Link>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={leadsChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                    <XAxis dataKey="status" tick={{ fontSize: 10, fill: 'var(--fg-muted)' }} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--fg-muted)' }} allowDecimals={false} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-primary)',
                        border: '1px solid var(--border-default)',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="count"
                      name="Leads"
                      fill="var(--fg-primary)"
                      radius={[2, 2, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Secondary Breakdown */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
            <Card>
              <h2 className="mono-label mb-4">Traffic Sources</h2>
              <ul className="space-y-2.5 text-sm">
                {data.trafficSources.map((src) => (
                  <li key={src.source} className="flex justify-between">
                    <span className="text-fg-secondary">{src.source}</span>
                    <span className="font-mono font-medium">{src.sessions}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card>
              <h2 className="mono-label mb-4">Devices</h2>
              <ul className="space-y-2.5 text-sm">
                {data.devices.map((d) => (
                  <li key={d.device} className="flex justify-between">
                    <span className="text-fg-secondary">{d.device}</span>
                    <span className="font-mono font-medium">{d.sessions}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card>
              <h2 className="mono-label mb-4">Popular Projects</h2>
              {data.popularProjects.length === 0 ? (
                <p className="text-xs text-fg-muted">{t.common.emptyState}</p>
              ) : (
                <ul className="space-y-2.5 text-sm">
                  {data.popularProjects.map((p) => (
                    <li key={p.slug} className="flex justify-between gap-2">
                      <span className="truncate text-fg-secondary">{p.title}</span>
                      <span className="font-mono font-medium">{p.views}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <h2 className="mono-label mb-4">Popular Services</h2>
              {data.popularServices.length === 0 ? (
                <p className="text-xs text-fg-muted">{t.common.emptyState}</p>
              ) : (
                <ul className="space-y-2.5 text-sm">
                  {data.popularServices.map((s) => (
                    <li key={s.serviceId} className="flex justify-between gap-2">
                      <span className="truncate text-fg-secondary">{s.title}</span>
                      <span className="font-mono font-medium">{s.inquiries}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          {/* Notifications & Recent Inquiries */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold">Recent Inquiries</h2>
                <Link href="/admin/inquiries" className="font-mono text-xs underline">
                  Manage all
                </Link>
              </div>
              {data.recentInquiries.length === 0 ? (
                <p className="text-xs text-fg-muted">{t.common.emptyState}</p>
              ) : (
                <div className="divide-y divide-border-subtle">
                  {data.recentInquiries.map((inq) => (
                    <div key={inq.id} className="flex items-center justify-between gap-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{inq.customerName}</p>
                        <p className="truncate text-xs text-fg-muted">
                          {inq.serviceTitle ?? 'General Contact'} · {inq.customerEmail}
                        </p>
                      </div>
                      <Badge variant="outline">{t.crmStatus[inq.status]}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="lg:col-span-5">
              <div className="mb-4 flex items-center gap-2">
                <Bell className="h-4 w-4 text-fg-muted" />
                <h2 className="font-display text-sm font-semibold">Notifications & Telegram Log</h2>
              </div>
              {retryError && <AdminNotice message={retryError} variant="error" className="mb-3" />}
              {data.notifications.length === 0 ? (
                <p className="text-xs text-fg-muted">{t.common.emptyState}</p>
              ) : (
                <div className="divide-y divide-border-subtle">
                  {data.notifications.map((n) => (
                    <div key={n.id} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold">{n.title}</p>
                        <Badge variant="subtle">{n.status}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-fg-secondary">{n.message}</p>
                      {n.status === 'failed' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={retryingId === n.id}
                          onClick={() => handleRetryNotification(n.id)}
                          className="mt-2 h-7 px-2 text-xs"
                        >
                          <RefreshCw className={cn('h-3 w-3', retryingId === n.id && 'animate-spin')} />
                          {retryingId === n.id ? 'Retrying...' : 'Retry'}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
