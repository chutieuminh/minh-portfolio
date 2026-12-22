'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, Moon, Sun } from 'lucide-react';
import { apiClient } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import { useTheme } from '@/lib/theme/context';
import type { AdminUser } from '@/types/domain';
import { LoadingSkeleton } from '@/components/ui/Primitives';
import { useAdminLayout } from './AdminLayoutClient';
import { AdminSidebar, getNavGroupLabelForPath } from './AdminSidebar';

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

  const sectionLabel = getNavGroupLabelForPath(pathname, t);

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

  const renderHeader = (onOpenMenu: () => void) => (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-bg-primary/90 backdrop-blur-md">
      <div className="flex min-h-16 items-center justify-between gap-3 px-4 py-2.5 md:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border-default text-fg-secondary transition-colors hover:border-border-strong hover:bg-surface-hover hover:text-fg-primary lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            {sectionLabel && (
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-muted">
                {sectionLabel}
              </p>
            )}
            <h1 className="truncate font-display text-base font-semibold leading-tight text-fg-primary md:text-lg">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-0.5 hidden truncate text-xs text-fg-muted sm:block">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {actions && <div className="hidden items-center gap-2 sm:flex">{actions}</div>}
          {actions && (
            <span
              className="mx-1 hidden h-5 w-px bg-border-subtle sm:inline-block"
              aria-hidden="true"
            />
          )}
          <button
            type="button"
            onClick={toggleLocale}
            title={t.locale.switchLabel}
            className="h-8 rounded-md border border-border-default bg-bg-primary px-2.5 font-mono text-[11px] uppercase text-fg-secondary transition-colors hover:border-border-strong hover:bg-surface-hover hover:text-fg-primary"
          >
            {locale.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            title={t.theme.toggle}
            aria-label={t.theme.toggle}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-border-default bg-bg-primary text-fg-secondary transition-colors hover:border-border-strong hover:bg-surface-hover hover:text-fg-primary"
          >
            {mounted && theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Dedicated mobile action row so buttons never crowd the top header */}
      {actions && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle/80 px-4 py-2.5 sm:hidden">
          {actions}
        </div>
      )}
    </header>
  );

  if (hasPersistentShell && layoutCtx) {
    return (
      <>
        {renderHeader(() => layoutCtx.setSidebarOpen(true))}
        <main key={pathname} className="admin-page-enter flex-1 px-4 py-5 md:px-8 md:py-7">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </>
    );
  }

  const handleSignOut = async () => {
    await apiClient.adminLogout();
    router.replace('/admin/login');
  };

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
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border-subtle bg-bg-primary lg:flex">
        <AdminSidebar t={t} pathname={pathname} user={user} onSignOut={handleSignOut} />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="h-full w-72 max-w-[85vw] border-r border-border-subtle bg-bg-primary shadow-xl">
            <AdminSidebar
              t={t}
              pathname={pathname}
              user={user}
              onSignOut={handleSignOut}
              mobile
              onCloseMobile={() => setSidebarOpen(false)}
            />
          </div>
          <div
            className="flex-1 bg-bg-inverse/40 backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {renderHeader(() => setSidebarOpen(true))}
        <main className="flex-1 px-4 py-5 md:px-8 md:py-7">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
