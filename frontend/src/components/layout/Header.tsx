'use client';

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { PublicSettings } from '@/types/domain';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, FileDown, Menu, Moon, Sun, X } from 'lucide-react';
import { apiClient } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import { useTheme } from '@/lib/theme/context';
import { gsap, MOTION, prefersReducedMotion } from '@/lib/motion/gsap';
import { cn } from '@/lib/cn';
import { Tooltip } from '@/components/ui/Primitives';

export function Header({ settings }: { settings?: PublicSettings | null }) {
  const pathname = usePathname();
  const { locale, toggleLocale, t } = useI18n();
  const { theme, mounted, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });
  const drawerRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  const navItems = useMemo(
    () => [
      { href: '/', label: t.nav.home },
      { href: '/about', label: t.nav.about },
      { href: '/projects', label: t.nav.projects },
      { href: '/experience', label: t.nav.experience },
      { href: '/services', label: t.nav.services },
      { href: '/contact', label: t.nav.contact },
    ],
    [t.nav.home, t.nav.about, t.nav.projects, t.nav.experience, t.nav.services, t.nav.contact],
  );

  const warmRouteData = useCallback(
    (href: string) => {
      if (href === '/') {
        void apiClient.getProfile(locale).catch(() => {});
        void apiClient.getProjects({ locale }).catch(() => {});
      } else if (href === '/about') {
        void apiClient.getProfile(locale).catch(() => {});
        void apiClient.getSkillGroups(locale).catch(() => {});
        void apiClient.getExperiences(locale).catch(() => {});
      } else if (href === '/projects') {
        void apiClient.getProjects({ locale }).catch(() => {});
      } else if (href === '/experience') {
        void apiClient.getExperiences(locale).catch(() => {});
      } else if (href === '/services') {
        void apiClient.getServices(locale).catch(() => {});
      } else if (href === '/resume') {
        void apiClient.getProfile(locale).catch(() => {});
        void apiClient.getCv(locale).catch(() => {});
      }
    },
    [locale],
  );

  const activePath = pendingHref ?? pathname;

  const isActive = useCallback(
    (href: string) => {
      if (href === '/') return activePath === '/';
      return activePath === href || activePath.startsWith(`${href}/`);
    },
    [activePath],
  );

  useEffect(() => {
    setMobileOpen(false);
    setPendingHref(null);
  }, [pathname]);

  const updateIndicator = useCallback(() => {
    const activeItem = navItems.find((item) => isActive(item.href));
    const el = activeItem ? linkRefs.current[activeItem.href] : null;
    if (!el) {
      setIndicator((prev) => (prev.width === 0 ? prev : { left: prev.left, width: 0, ready: prev.ready }));
      return;
    }
    const pad = 12; // matches px-3
    setIndicator({
      left: el.offsetLeft + pad,
      width: Math.max(0, el.offsetWidth - pad * 2),
      ready: true,
    });
  }, [navItems, isActive]);

  const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

  useIsoLayoutEffect(() => {
    updateIndicator();
  }, [updateIndicator, locale]);

  useEffect(() => {
    const onResize = () => updateIndicator();
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [updateIndicator]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isHome = pathname === '/';
  const overDarkHero = isHome && !scrolled && !mobileOpen;

  useEffect(() => {
    if (!mobileOpen || !drawerRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        drawerRef.current,
        { opacity: 0, y: -10 },
        { opacity: 1, y: 0, duration: MOTION.durationFast, ease: MOTION.easeEditorial },
      );
      gsap.fromTo(
        '[data-mobile-nav-item]',
        { opacity: 0, x: -12 },
        {
          opacity: 1,
          x: 0,
          duration: 0.35,
          stagger: 0.04,
          ease: MOTION.easeEditorial,
        },
      );
    }, drawerRef);
    return () => ctx.revert();
  }, [mobileOpen]);

  return (
    <header
      className={cn(
        'no-print top-0 z-40 w-full transition-[background-color,border-color,color,box-shadow] duration-200',
        isHome ? 'fixed left-0 right-0' : 'sticky',
        overDarkHero
          ? 'border-b border-transparent bg-gradient-to-b from-black/55 to-transparent text-white'
          : scrolled
            ? 'border-b border-border-subtle bg-bg-primary shadow-sm'
            : 'border-b border-transparent bg-bg-primary',
      )}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-bg-inverse focus:px-4 focus:py-2 focus:text-sm focus:text-fg-inverse"
      >
        {t.nav.skipToContent}
      </a>

      <div className="container-editorial flex h-[var(--header-height)] items-center justify-between gap-2 sm:gap-4">
        {/* Brand Identity */}
        <Link
          href="/"
          className={cn(
            'group flex min-w-0 items-center gap-2.5 transition-opacity hover:opacity-80 sm:gap-3.5',
            overDarkHero ? 'text-white' : 'text-fg-primary',
          )}
        >
          {settings?.logoUrl ? <Image src={settings.logoUrl} alt="" width={32} height={32} unoptimized
            className="h-8 w-8 shrink-0 rounded-sm object-contain sm:h-9 sm:w-9" /> :
            <span
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border font-mono text-xs font-medium tracking-wider transition-colors sm:h-9 sm:w-9',
                overDarkHero
                  ? 'border-white/30 bg-white text-black'
                  : 'border-border-strong bg-bg-inverse text-fg-inverse',
              )}
            >
              NM
            </span>}

          <div className="flex min-w-0 flex-col gap-[3px]">
            <span className="truncate font-display text-[15px] font-semibold leading-[1.25] tracking-[0.025em] [word-spacing:0.18em] sm:text-[17px]">
              {settings?.siteName ?? "Trần Ngọc Minh"}
            </span>
            <span
              className={cn(
                'whitespace-nowrap font-mono text-[10px] uppercase leading-3 tracking-[0.12em] transition-colors',
                overDarkHero ? 'text-white/60' : 'text-fg-muted',
              )}
            >
              Full-stack Dev
            </span>
          </div>
        </Link>

        {/* Primary Desktop Navigation */}
        <nav
          ref={navRef}
          aria-label="Primary navigation"
          className="relative hidden items-center gap-1 lg:flex"
        >
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                ref={(node) => {
                  linkRefs.current[item.href] = node;
                }}
                onMouseEnter={() => warmRouteData(item.href)}
                onClick={() => {
                  if (item.href !== pathname) setPendingHref(item.href);
                }}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative rounded-sm px-3 py-2 text-sm transition-colors duration-200',
                  overDarkHero
                    ? active
                      ? 'font-medium text-white'
                      : 'text-white/70 hover:text-white'
                    : active
                      ? 'font-medium text-fg-primary'
                      : 'text-fg-secondary hover:text-fg-primary',
                )}
              >
                {item.label}
              </Link>
            );
          })}
          {/* Sliding Active Indicator */}
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute bottom-0.5 left-0 h-[1.5px] transition-[transform,width,opacity,background-color] duration-300 ease-editorial',
              overDarkHero ? 'bg-white' : 'bg-fg-primary',
            )}
            style={{
              transform: `translate3d(${indicator.left}px, 0, 0)`,
              width: `${indicator.width}px`,
              opacity: indicator.ready && indicator.width > 0 ? 1 : 0,
            }}
          />
        </nav>

        {/* Utility Controls */}
        <div className="flex items-center gap-2">
          {/* Language Switcher */}
          <Tooltip label={t.locale.switchLabel} side="bottom">
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={t.locale.switchLabel}
              className={cn(
                'flex h-9 items-center rounded-sm border px-2.5 font-mono text-xs uppercase tracking-wider transition-colors',
                overDarkHero
                  ? 'border-white/20 bg-white/5 text-white hover:border-white/40 hover:bg-white/10'
                  : 'border-border-default bg-bg-primary text-fg-primary hover:border-border-strong hover:bg-surface-hover',
              )}
            >
              <span className={cn(locale === 'en' ? 'font-semibold' : 'opacity-45')}>EN</span>
              <span className="mx-1 opacity-30">/</span>
              <span className={cn(locale === 'vi' ? 'font-semibold' : 'opacity-45')}>VI</span>
            </button>
          </Tooltip>

          {/* Theme Switcher */}
          <Tooltip label={t.theme.toggle} side="bottom">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={t.theme.toggle}
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-sm border transition-colors',
                overDarkHero
                  ? 'border-white/20 bg-white/5 text-white hover:border-white/40 hover:bg-white/10'
                  : 'border-border-default bg-bg-primary text-fg-primary hover:border-border-strong hover:bg-surface-hover',
              )}
            >
              {mounted && theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </Tooltip>

          {/* Download CV CTA */}
          <Link
            href="/resume"
            onMouseEnter={() => warmRouteData('/resume')}
            className={cn(
              'hidden h-9 items-center gap-1.5 rounded-sm border px-3.5 text-xs font-medium transition-opacity hover:opacity-85 sm:inline-flex',
              overDarkHero
                ? 'border-white bg-white text-black'
                : 'border-bg-inverse bg-bg-inverse text-fg-inverse',
            )}
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>{t.nav.downloadCv}</span>
          </Link>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? t.nav.close : t.nav.menu}
            className={cn(
              'flex h-9 w-9 items-center justify-center rounded-sm border transition-colors lg:hidden',
              overDarkHero
                ? 'border-white/20 bg-white/5 text-white hover:border-white/40'
                : 'border-border-default text-fg-primary hover:border-border-strong',
            )}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation"
          ref={drawerRef}
          className="border-t border-border-subtle bg-bg-primary lg:hidden"
        >
          <div className="container-editorial flex flex-col py-6">
            <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-border-subtle">
              {navItems.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    data-mobile-nav-item
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center justify-between py-3.5 text-base transition-colors',
                      active ? 'font-semibold text-fg-primary' : 'text-fg-secondary',
                    )}
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-4 w-4 opacity-50" />
                  </Link>
                );
              })}
              <Link
                href="/resume"
                data-mobile-nav-item
                className="flex items-center justify-between py-3.5 text-base font-medium text-fg-primary"
              >
                <span>{t.nav.downloadCv}</span>
                <FileDown className="h-4 w-4" />
              </Link>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
