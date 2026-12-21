'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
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
  Menu,
  Moon,
  Settings,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import { apiClient } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import { useTheme } from '@/lib/theme/context';
import type { AdminUser } from '@/types/domain';
import { cn } from '@/lib/cn';
import { LoadingSkeleton } from '@/components/ui/Primitives';
import { useAdminLayout } from './AdminLayoutClient';

export function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const layoutCtx = useAdminLayout();
  const hasPersistentShell = Boolean(layoutCtx?.hasPersistentShell);

  const pathname = usePathname();
  const router = useRouter();
  const { locale, toggleLocale, t } = useI18n();
  const { theme, mounted, toggleTheme } = useTheme();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(!hasPersistentShell);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (hasPersistentShell) return;
    let active = true;
    void apiClient.getAdminSession().then((session) => {
      if (!active) return;
      if (!session) {
        router.replace('/admin/login');
        return;
      }
      setUser(session);
      setChecking(false);
    });
    return () => {
      active = false;
    };
  }, [hasPersistentShell, router]);

  if (hasPersistentShell && layoutCtx) {
    return (
      <>
        <header className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-bg-primary px-4 py-3 md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => layoutCtx.setSidebarOpen(true)}
              aria-label="Open menu"
              className="shrink-0 rounded-sm border border-border-default p-1.5 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-semibold leading-tight md:text-lg">
                {title}
              </h1>
              {subtitle && <p className="truncate text-xs text-fg-muted">{subtitle}</p>}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {actions}
            <button
              type="button"
              onClick={toggleLocale}
              className="h-8 rounded-sm border border-border-default px-2 font-mono text-[11px] uppercase transition-colors hover:border-border-strong"
            >
              {locale.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={t.theme.toggle}
              className="flex h-8 w-8 items-center justify-center rounded-sm border border-border-default transition-colors hover:border-border-strong"
            >
              {mounted && theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </header>

        <main key={pathname} className="admin-page-enter flex-1 p-4 md:p-8">
          {children}
        </main>
      </>
    );
  }

  const handleSignOut = async () => {
    await apiClient.adminLogout();
    router.replace('/admin/login');
  };

  const navLinks = [
    { href: '/admin/dashboard', label: t.admin.nav.dashboard, icon: BarChart3 },
    { href: '/admin/inquiries', label: t.admin.nav.inquiries, icon: Inbox },
    { href: '/admin/customers', label: t.admin.nav.customers, icon: Users },
    { href: '/admin/projects', label: t.admin.nav.projects, icon: FolderKanban },
    { href: '/admin/profile', label: t.admin.nav.profile, icon: User },
    { href: '/admin/skills', label: t.admin.nav.skills, icon: Cpu },
    { href: '/admin/experience', label: t.admin.nav.experience, icon: Briefcase },
    { href: '/admin/education', label: t.admin.nav.education, icon: GraduationCap },
    { href: '/admin/certifications', label: t.admin.nav.certifications, icon: Award },
    { href: '/admin/services', label: t.admin.nav.services, icon: Layers },
    { href: '/admin/resume', label: t.admin.nav.resume, icon: FileText },
    { href: '/admin/media', label: t.admin.nav.media, icon: ImageIcon },
    { href: '/admin/seo', label: t.admin.nav.seo, icon: Globe },
    { href: '/admin/settings', label: t.admin.nav.settings, icon: Settings },
  ];

  if (checking) {
    return (
      <div className="mx-auto max-w-6xl p-8">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-bg-secondary text-fg-primary">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border-subtle bg-bg-primary lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-border-subtle px-5">
          <div>
            <p className="font-display text-sm font-semibold">{t.admin.brandTitle}</p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-fg-muted">
              {t.admin.brandSubtitle}
            </p>
          </div>
          <Link
            href="/"
            className="font-mono text-[10px] uppercase tracking-wider text-fg-muted hover:text-fg-primary"
          >
            Site ↗
          </Link>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto p-3">
          <ul className="space-y-0.5">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      'flex items-center gap-2.5 rounded-sm px-3 py-2 text-xs font-medium transition-colors',
                      active
                        ? 'bg-bg-inverse text-fg-inverse'
                        : 'text-fg-secondary hover:bg-surface-hover hover:text-fg-primary',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-border-subtle p-4">
          <p className="truncate font-mono text-[11px] text-fg-muted">{user?.email}</p>
          <button
            type="button"
            onClick={handleSignOut}
            className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-fg-secondary hover:text-fg-primary"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t.admin.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 border-r border-border-subtle bg-bg-primary p-4">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-sm font-semibold">{t.admin.brandTitle}</span>
              <button type="button" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="space-y-1">
              {navLinks.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        'flex items-center gap-2.5 rounded-sm px-3 py-2 text-xs font-medium',
                        active
                          ? 'bg-bg-inverse text-fg-inverse'
                          : 'text-fg-secondary hover:bg-surface-hover',
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="flex-1 bg-bg-inverse/40" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-border-subtle bg-bg-primary px-4 md:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="rounded-sm border border-border-default p-1.5 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="font-display text-base font-semibold leading-tight md:text-lg">
                {title}
              </h1>
              {subtitle && <p className="text-xs text-fg-muted">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {actions}
            <button
              type="button"
              onClick={toggleLocale}
              className="h-8 rounded-sm border border-border-default px-2 font-mono text-[11px] uppercase"
            >
              {locale.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={t.theme.toggle}
              className="flex h-8 w-8 items-center justify-center rounded-sm border border-border-default"
            >
              {mounted && theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
