'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import type { PublicSettings } from '@/types/domain';
import { useI18n } from '@/lib/i18n/context';

export function Footer({ settings }: { settings?: PublicSettings | null }) {
  const siteName = settings?.siteName ?? "Trần Ngọc Minh";
  const { t } = useI18n();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="no-print border-t border-border-subtle bg-bg-secondary">
      <div className="container-editorial py-16">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              {settings?.logoUrl ? (
                <Image
                  src={settings.logoUrl}
                  alt=""
                  width={36}
                  height={36}
                  unoptimized
                  className="h-8 w-8 shrink-0 rounded-sm object-contain sm:h-9 sm:w-9"
                />
              ) : (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-border-strong bg-bg-inverse font-mono text-xs font-medium tracking-wider text-fg-inverse sm:h-9 sm:w-9">
                  NM
                </span>
              )}
              <span className="font-display text-base font-semibold text-fg-primary">
                {siteName}
              </span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-fg-secondary">
              Full-stack Web Developer{settings?.domain ? " — " + settings.domain : ""}
            </p>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-fg-muted">
              {t.footer.privacySummary}
            </p>
          </div>

          {/* Navigation Column */}
          <div className="md:col-span-3">
            <h2 className="mono-label mb-4">{t.footer.navigation}</h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/" className="editorial-link text-fg-secondary hover:text-fg-primary">
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link href="/about" className="editorial-link text-fg-secondary hover:text-fg-primary">
                  {t.nav.about}
                </Link>
              </li>
              <li>
                <Link href="/projects" className="editorial-link text-fg-secondary hover:text-fg-primary">
                  {t.nav.projects}
                </Link>
              </li>
              <li>
                <Link href="/experience" className="editorial-link text-fg-secondary hover:text-fg-primary">
                  {t.nav.experience}
                </Link>
              </li>
              <li>
                <Link href="/services" className="editorial-link text-fg-secondary hover:text-fg-primary">
                  {t.nav.services}
                </Link>
              </li>
              <li>
                <Link href="/resume" className="editorial-link text-fg-secondary hover:text-fg-primary">
                  {t.nav.downloadCv}
                </Link>
              </li>
            </ul>
          </div>

          {/* Connect Column */}
          <div className="md:col-span-4">
            <h2 className="mono-label mb-4">{t.footer.connect}</h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/contact" className="editorial-link text-fg-secondary hover:text-fg-primary">
                  <span>{t.nav.contact}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              {settings?.contactEmail && (
                <li><a className="editorial-link text-fg-secondary hover:text-fg-primary" href={`mailto:${settings.contactEmail}`}>
                  {settings.contactEmail}
                </a></li>
              )}
              {settings?.socialLinks?.map(link => (
                <li key={link.label + link.url}><a className="editorial-link text-fg-secondary hover:text-fg-primary" href={link.url}
                  target="_blank" rel="noopener noreferrer">{link.label}<ArrowUpRight className="h-3.5 w-3.5" /></a></li>
              ))}
              <li>
                <Link
                  href="/admin/login"
                  className="editorial-link text-fg-muted hover:text-fg-primary"
                >
                  {t.nav.admin}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-border-subtle pt-6 sm:flex-row sm:items-center">
          <p className="font-mono text-xs text-fg-muted">
            © {new Date().getFullYear()} {siteName}. {t.footer.rights}
          </p>
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-fg-secondary transition-colors hover:text-fg-primary"
          >
            <span>{t.footer.backToTop}</span>
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}
