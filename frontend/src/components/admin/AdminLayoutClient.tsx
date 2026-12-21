'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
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
  Settings,
  User,
  Users,
  X,
} from 'lucide-react';
import { apiClient } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import type { AdminUser } from '@/types/domain';
import { cn } from '@/lib/cn';
import { LoadingSkeleton } from '@/components/ui/Primitives';

interface AdminLayoutContextValue {
  user: AdminUser | null;
  checking: boolean;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  refreshSession: () => Promise<void>;
  signOut: () => Promise<void>;
  hasPersistentShell: boolean;
}

const AdminLayoutContext = createContext<AdminLayoutContextValue | null>(null);

export function useAdminLayout(): AdminLayoutContextValue | null {
  return useContext(AdminLayoutContext);
}

export function AdminLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useI18n();
  const isLoginRoute = pathname === '/admin/login';

  const [user, setUser] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(!isLoginRoute);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  const refreshSession = useCallback(async () => {
    const session = await apiClient.getAdminSession();
    setUser(session);
    setChecking(false);
    if (!session && !isLoginRoute) {
      router.replace('/admin/login');
    }
  }, [isLoginRoute, router]);

  useEffect(() => {
    setSidebarOpen(false);
    setPendingHref(null);
  }, [pathname]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  useEffect(() => {
    if (isLoginRoute) {
      setChecking(false);
      return;
    }
    if (user) {
      setChecking(false);
      return;
    }
    let active = true;
    setChecking(true);
    void apiClient.getAdminSession().then((session) => {
      if (!active) return;
      if (!session) {
        setUser(null);
        setChecking(false);
        router.replace('/admin/login');
        return;
      }
      setUser(session);
      setChecking(false);
    });
    return () => {
      active = false;
    };
  }, [isLoginRoute, user, router]);

  const signOut = useCallback(async () => {
    await apiClient.adminLogout();
    setUser(null);
    router.replace('/admin/login');
  }, [router]);

  const contextValue = useMemo<AdminLayoutContextValue>(
    () => ({
      user,
      checking,
      sidebarOpen,
      setSidebarOpen,
      refreshSession,
      signOut,
      hasPersistentShell: !isLoginRoute,
    }),
    [user, checking, sidebarOpen, refreshSession, signOut, isLoginRoute],
  );

  if (isLoginRoute) {
    return (
      <AdminLayoutContext.Provider value={contextValue}>
        {children}
      </AdminLayoutContext.Provider>
    );
  }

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

  if (checking || !user) {
    return (
      <AdminLayoutContext.Provider value={contextValue}>
        <div className="mx-auto max-w-6xl p-8">
          <LoadingSkeleton rows={4} />
        </div>
      </AdminLayoutContext.Provider>
    );
  }

  return (
    <AdminLayoutContext.Provider value={contextValue}>
      <div className="flex min-h-screen bg-bg-secondary text-fg-primary">
        {/* Persistent Desktop Sidebar */}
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
                const active = (pendingHref ?? pathname) === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => {
                        if (item.href !== pathname) setPendingHref(item.href);
                      }}
                      className={cn(
                        'group relative flex items-center gap-2.5 rounded-sm px-3 py-2 text-xs font-medium transition-colors duration-100',
                        active
                          ? 'bg-bg-inverse text-fg-inverse shadow-sm'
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
            <p className="truncate font-mono text-[11px] text-fg-muted">{user.email}</p>
            <button
              type="button"
              onClick={signOut}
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
            <div className="flex h-full w-64 flex-col border-r border-border-subtle bg-bg-primary">
              <div className="flex h-16 shrink-0 items-center justify-between border-b border-border-subtle px-4">
                <span className="font-display text-sm font-semibold">{t.admin.brandTitle}</span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close menu"
                  className="rounded-sm p-1 text-fg-muted hover:bg-surface-hover hover:text-fg-primary"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav aria-label="Mobile admin navigation" className="flex-1 overflow-y-auto p-3">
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
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
              <div className="shrink-0 border-t border-border-subtle p-4">
                <p className="truncate font-mono text-[11px] text-fg-muted">{user.email}</p>
                <div className="mt-2.5 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarOpen(false);
                      void signOut();
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-fg-secondary hover:text-fg-primary"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>{t.admin.signOut}</span>
                  </button>
                  <Link
                    href="/"
                    onClick={() => setSidebarOpen(false)}
                    className="font-mono text-[10px] uppercase tracking-wider text-fg-muted hover:text-fg-primary"
                  >
                    Site ↗
                  </Link>
                </div>
              </div>
            </div>
            <div className="flex-1 bg-bg-inverse/40" onClick={() => setSidebarOpen(false)} />
          </div>
        )}

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </div>
    </AdminLayoutContext.Provider>
  );
}
