'use client';

import React from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowUpRight,
  Award,
  BarChart3,
  Briefcase,
  Cpu,
  FileText,
  FolderKanban,
  Globe,
  GraduationCap,
  Image as ImageIcon,
  Inbox,
  Layers,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  User,
  Users,
  X,
} from 'lucide-react';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { AdminUser } from '@/types/domain';
import { cn } from '@/lib/cn';

export interface AdminNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export interface AdminNavGroup {
  id: 'overview' | 'crm' | 'portfolio' | 'profile' | 'system';
  label: string;
  items: AdminNavItem[];
}

export function getAdminNavGroups(t: Dictionary): AdminNavGroup[] {
  return [
    {
      id: 'overview',
      label: t.admin.navGroups.overview,
      items: [{ href: '/admin/dashboard', label: t.admin.nav.dashboard, icon: BarChart3 }],
    },
    {
      id: 'crm',
      label: t.admin.navGroups.crm,
      items: [
        { href: '/admin/inquiries', label: t.admin.nav.inquiries, icon: Inbox },
        { href: '/admin/customers', label: t.admin.nav.customers, icon: Users },
      ],
    },
    {
      id: 'portfolio',
      label: t.admin.navGroups.portfolio,
      items: [
        { href: '/admin/projects', label: t.admin.nav.projects, icon: FolderKanban },
        { href: '/admin/services', label: t.admin.nav.services, icon: Layers },
        { href: '/admin/media', label: t.admin.nav.media, icon: ImageIcon },
      ],
    },
    {
      id: 'profile',
      label: t.admin.navGroups.profile,
      items: [
        { href: '/admin/profile', label: t.admin.nav.profile, icon: User },
        { href: '/admin/experience', label: t.admin.nav.experience, icon: Briefcase },
        { href: '/admin/skills', label: t.admin.nav.skills, icon: Cpu },
        { href: '/admin/education', label: t.admin.nav.education, icon: GraduationCap },
        { href: '/admin/certifications', label: t.admin.nav.certifications, icon: Award },
        { href: '/admin/resume', label: t.admin.nav.resume, icon: FileText },
      ],
    },
    {
      id: 'system',
      label: t.admin.navGroups.system,
      items: [
        { href: '/admin/seo', label: t.admin.nav.seo, icon: Globe },
        { href: '/admin/settings', label: t.admin.nav.settings, icon: Settings },
      ],
    },
  ];
}

export function getNavGroupLabelForPath(pathname: string, t: Dictionary): string | null {
  const groups = getAdminNavGroups(t);
  for (const group of groups) {
    if (group.items.some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))) {
      return group.label;
    }
  }
  return null;
}

interface AdminSidebarProps {
  t: Dictionary;
  pathname: string;
  pendingHref?: string | null;
  onNavigate?: (href: string) => void;
  user: AdminUser | null;
  onSignOut: () => void | Promise<void>;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  mobile?: boolean;
  onCloseMobile?: () => void;
}

export function AdminSidebar({
  t,
  pathname,
  pendingHref,
  onNavigate,
  user,
  onSignOut,
  collapsed = false,
  onToggleCollapse,
  mobile = false,
  onCloseMobile,
}: AdminSidebarProps) {
  const navGroups = getAdminNavGroups(t);
  const effectiveCollapsed = !mobile && collapsed;
  const activePath = pendingHref ?? pathname;
  const userInitial = (user?.email?.trim()?.[0] ?? 'A').toUpperCase();

  return (
    <div className="flex h-full flex-col bg-bg-primary">
      {/* Brand Header */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-border-subtle',
          effectiveCollapsed ? 'justify-center px-2' : 'justify-between px-4',
        )}
      >
        {!effectiveCollapsed ? (
          <Link
            href="/admin/dashboard"
            onClick={() => {
              onNavigate?.('/admin/dashboard');
              onCloseMobile?.();
            }}
            className="min-w-0"
          >
            <p className="truncate font-display text-sm font-semibold tracking-tight text-fg-primary">
              {t.admin.brandTitle}
            </p>
          </Link>
        ) : null}

        {mobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={t.nav.close}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg-primary"
          >
            <X className="h-4 w-4" />
          </button>
        ) : onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={effectiveCollapsed ? t.admin.expandSidebar : t.admin.collapseSidebar}
            aria-label={effectiveCollapsed ? t.admin.expandSidebar : t.admin.collapseSidebar}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg-primary"
          >
            {effectiveCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        ) : null}
      </div>

      {/* Categorized Navigation */}
      <nav
        aria-label={mobile ? 'Mobile admin navigation' : 'Admin navigation'}
        className={cn(
          'admin-sidebar-scroll flex-1 overflow-y-auto py-4',
          effectiveCollapsed ? 'px-2' : 'px-3',
        )}
      >
        <div className={cn(effectiveCollapsed ? 'space-y-3' : 'space-y-5')}>
          {navGroups.map((group, groupIndex) => (
            <div key={group.id}>
              {!effectiveCollapsed ? (
                <p className="mb-1.5 px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-fg-muted">
                  {group.label}
                </p>
              ) : groupIndex > 0 ? (
                <div className="mx-auto mb-2.5 h-px w-6 bg-border-subtle" aria-hidden="true" />
              ) : null}

              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    activePath === item.href || activePath.startsWith(`${item.href}/`);

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        title={effectiveCollapsed ? item.label : undefined}
                        aria-label={effectiveCollapsed ? item.label : undefined}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => {
                          onNavigate?.(item.href);
                          onCloseMobile?.();
                        }}
                        className={cn(
                          'group relative flex items-center rounded-md font-medium transition-colors duration-150',
                          effectiveCollapsed
                            ? 'mx-auto h-9 w-9 justify-center'
                            : 'gap-2.5 px-2.5 py-2 text-[13px]',
                          active
                            ? 'bg-bg-inverse text-fg-inverse shadow-sm'
                            : 'text-fg-secondary hover:bg-surface-hover hover:text-fg-primary',
                        )}
                      >
                        <Icon
                          className={cn(
                            'h-4 w-4 shrink-0 transition-colors',
                            active
                              ? 'text-fg-inverse'
                              : 'text-fg-muted group-hover:text-fg-primary',
                          )}
                        />
                        {!effectiveCollapsed && <span className="truncate">{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      {/* Footer: Public Site + Account */}
      <div className={cn('shrink-0 border-t border-border-subtle', effectiveCollapsed ? 'p-2' : 'p-3')}>
        <Link
          href="/"
          title={effectiveCollapsed ? t.admin.backToSite : undefined}
          aria-label={effectiveCollapsed ? t.admin.backToSite : undefined}
          onClick={() => onCloseMobile?.()}
          className={cn(
            'flex items-center rounded-md border border-border-subtle text-xs font-medium text-fg-secondary transition-colors hover:border-border-default hover:bg-surface-hover hover:text-fg-primary',
            effectiveCollapsed
              ? 'mx-auto h-9 w-9 justify-center'
              : 'justify-between px-3 py-2',
          )}
        >
          {!effectiveCollapsed && <span>{t.admin.backToSite}</span>}
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-fg-muted" />
        </Link>

        {!effectiveCollapsed ? (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-md border border-border-subtle bg-bg-secondary/70 p-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border-default bg-bg-primary font-mono text-xs font-semibold text-fg-primary">
                {userInitial}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-fg-primary">
                  {user?.email ?? 'admin'}
                </p>
                <p className="truncate font-mono text-[10px] uppercase tracking-wider text-fg-muted">
                  {t.admin.roleAdmin}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onCloseMobile?.();
                void onSignOut();
              }}
              title={t.admin.signOut}
              aria-label={t.admin.signOut}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg-primary"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void onSignOut()}
            title={t.admin.signOut}
            aria-label={t.admin.signOut}
            className="mx-auto mt-2 flex h-9 w-9 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg-primary"
          >
            <LogOut className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
