'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import type { AdminUser } from '@/types/domain';
import { cn } from '@/lib/cn';
import { LoadingSkeleton } from '@/components/ui/Primitives';
import { AdminSidebar } from './AdminSidebar';

const SIDEBAR_COLLAPSED_STORAGE_KEY = 'tnm-admin-sidebar-collapsed';

interface AdminLayoutContextValue {
  user: AdminUser | null;
  checking: boolean;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  sidebarCollapsed: boolean;
  toggleSidebarCollapsed: () => void;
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY);
      if (saved === 'true') {
        setSidebarCollapsed(true);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, []);

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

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
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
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
    try {
      await apiClient.adminLogout();
    } catch {
      // Clear local session state even if server logout fails or session already expired
    } finally {
      setUser(null);
      router.replace('/admin/login');
    }
  }, [router]);

  const contextValue = useMemo<AdminLayoutContextValue>(
    () => ({
      user,
      checking,
      sidebarOpen,
      setSidebarOpen,
      sidebarCollapsed,
      toggleSidebarCollapsed,
      refreshSession,
      signOut,
      hasPersistentShell: !isLoginRoute,
    }),
    [
      user,
      checking,
      sidebarOpen,
      sidebarCollapsed,
      toggleSidebarCollapsed,
      refreshSession,
      signOut,
      isLoginRoute,
    ],
  );

  if (isLoginRoute) {
    return (
      <AdminLayoutContext.Provider value={contextValue}>
        {children}
      </AdminLayoutContext.Provider>
    );
  }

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
        {/* Persistent Sticky Desktop Sidebar */}
        <aside
          className={cn(
            'sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border-subtle bg-bg-primary transition-[width] duration-200 ease-editorial lg:flex',
            sidebarCollapsed ? 'w-[72px]' : 'w-64',
          )}
        >
          <AdminSidebar
            t={t}
            pathname={pathname}
            pendingHref={pendingHref}
            onNavigate={(href) => {
              if (href !== pathname) setPendingHref(href);
            }}
            user={user}
            onSignOut={signOut}
            collapsed={sidebarCollapsed}
            onToggleCollapse={toggleSidebarCollapsed}
          />
        </aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="h-full w-72 max-w-[85vw] border-r border-border-subtle bg-bg-primary shadow-xl">
              <AdminSidebar
                t={t}
                pathname={pathname}
                pendingHref={pendingHref}
                onNavigate={(href) => {
                  if (href !== pathname) setPendingHref(href);
                }}
                user={user}
                onSignOut={signOut}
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

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </div>
    </AdminLayoutContext.Provider>
  );
}
