'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  ExternalLink,
  FileDown,
  Layers,
  MapPin,
} from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import type {
  CertificationItem,
  EducationItem,
  Profile,
  SkillGroup,
} from '@/types/domain';
import { RevealSection } from '@/components/motion/RevealSection';
import { Badge, ErrorState, LoadingSkeleton } from '@/components/ui/Primitives';

interface AboutData {
  profile: Profile;
  skillGroups: SkillGroup[];
  education: EducationItem[];
  certifications: CertificationItem[];
}

export function AboutClient({ initialData }: { initialData?: AboutData } = {}) {
  const { locale, t, localize } = useI18n();
  const vi = locale === 'vi';
  const cacheKey = `public:about:${locale}`;
  const cached = peekViewCache<AboutData>(cacheKey);
  const seeded = cached ?? initialData ?? null;
  const [data, setData] = useState<AboutData | null>(() => seeded);
  const [loading, setLoading] = useState(() => !seeded);
  const [error, setError] = useState<string | null>(null);

  const hasLoadedRef = useRef(Boolean(seeded));
  const requestIdRef = useRef(0);

  const loadData = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    const hit = peekViewCache<AboutData>(cacheKey);
    if (hit) {
      hasLoadedRef.current = true;
      setData(hit);
      setLoading(false);
    } else if (!hasLoadedRef.current) {
      setLoading(true);
    }
    setError(null);
    try {
      const [profile, skillGroups, expBundle] = await Promise.all([
        apiClient.getProfile(locale),
        apiClient.getSkillGroups(locale),
        apiClient.getExperiences(locale),
      ]);
      if (reqId !== requestIdRef.current) return;
      hasLoadedRef.current = true;
      const next: AboutData = {
        profile,
        skillGroups,
        education: expBundle.education,
        certifications: expBundle.certifications,
      };
      setViewCache(cacheKey, next);
      setData(next);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      if (!hasLoadedRef.current) {
        setError(err instanceof Error ? err.message : t.common.errorFallback);
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [cacheKey, locale, t.common.errorFallback]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="container-editorial section-padding">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container-editorial section-padding">
        <ErrorState
          title={t.common.errorTitle}
          message={error ?? t.common.errorFallback}
          onRetry={loadData}
          retryLabel={t.common.retry}
        />
      </div>
    );
  }

  const { profile, skillGroups, education, certifications } = data;
  const visibleSkillGroups = skillGroups
    .map((g) => ({ ...g, visibleSkills: g.skills.filter((s) => s.visible) }))
    .filter((g) => g.visibleSkills.length > 0);
  const isAvailable =
    profile.availability === 'open_to_work' || profile.availability === 'available_for_freelance';
  const focusText = localize(profile.focusAreas).trim();
  const longBioText = localize(profile.longBio).trim();
  const locationText = localize(profile.location).trim();

  const socialLinks: Array<{ label: string; href: string; title?: string }> = [];
  const resolvedGithub =
    profile.githubUrl || (profile.githubUsername ? `https://github.com/${profile.githubUsername}` : '');
  if (resolvedGithub) socialLinks.push({ label: 'GitHub', href: resolvedGithub });
  if (profile.linkedinUrl) socialLinks.push({ label: 'LinkedIn', href: profile.linkedinUrl });
  for (const link of profile.socialLinks ?? []) {
    if (link.label.trim() && link.url.trim()) {
      socialLinks.push({ label: link.label.trim(), href: link.url.trim() });
    }
  }
  if (profile.email) {
    socialLinks.push({
      label: 'Email',
      href: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(profile.email)}`,
      title: profile.email,
    });
  }

  const hasEducation = education.length > 0;
  const hasCertifications = certifications.length > 0;

  return (
    <div>
      {/* 1. Editorial Header & Profile Card */}
      <section className="border-b border-border-subtle py-14 md:py-20">
        <div className="container-editorial">
          <p className="mono-label">{t.about.eyebrow}</p>
          <h1 className="mt-4 max-w-4xl font-display text-display-lg font-semibold text-fg-primary">
            {t.about.heading}
          </h1>

          <div className="mt-10 grid grid-cols-1 items-start gap-8 border-t border-border-subtle pt-10 lg:grid-cols-12 lg:gap-10">
            {/* Profile Card (Left) */}
            <aside className="rounded-md border border-border-subtle bg-surface-card p-6 lg:col-span-4">
              <div className="flex items-center gap-4">
                {profile.avatarUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    className="h-16 w-16 shrink-0 rounded-full border border-border-default object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-border-strong bg-bg-secondary font-display text-lg font-semibold text-fg-primary">
                    {profile.initials}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate font-display text-base font-semibold text-fg-primary">
                    {profile.fullName}
                  </p>
                  <p className="truncate text-xs text-fg-secondary">{localize(profile.title)}</p>
                  {locationText && (
                    <p className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-fg-muted">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{locationText}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2 rounded-sm border border-border-subtle bg-bg-secondary px-3 py-2 font-mono text-[11px] uppercase tracking-wider text-fg-primary">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    isAvailable ? 'animate-pulse bg-emerald-500' : 'bg-fg-muted'
                  }`}
                />
                <span className="truncate">{t.availability[profile.availability]}</span>
              </div>

              {socialLinks.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {socialLinks.map((social) => (
                    <a
                      key={`${social.label}-${social.href}`}
                      href={social.href}
                      title={social.title ?? social.label}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-sm border border-border-default bg-bg-primary px-2.5 py-1 font-mono text-[11px] text-fg-secondary transition-colors hover:border-border-strong hover:text-fg-primary"
                    >
                      <span>{social.label}</span>
                      <ArrowUpRight className="h-3 w-3 opacity-60" />
                    </a>
                  ))}
                </div>
              )}

              <div className="mt-5 grid grid-cols-2 gap-2 border-t border-border-subtle pt-4">
                <Link
                  href="/resume"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-sm bg-bg-inverse px-3 text-xs font-medium text-fg-inverse transition-opacity hover:opacity-85"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  <span>{t.nav.downloadCv}</span>
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-sm border border-border-default bg-bg-primary px-3 text-xs font-medium text-fg-primary transition-colors hover:border-border-strong hover:bg-surface-hover"
                >
                  <span>{t.nav.contact}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </aside>

            {/* Bio & Focus Narrative (Right) */}
            <div className="space-y-6 lg:col-span-8">
              <div>
                <p className="mono-label mb-3">{t.about.bioTitle}</p>
                <p className="border-l-2 border-fg-primary pl-4 text-base font-medium leading-relaxed text-fg-primary md:text-lg">
                  {localize(profile.shortBio)}
                </p>
              </div>

              {longBioText && (
                <p className="whitespace-pre-line text-sm leading-relaxed text-fg-secondary md:text-base">
                  {longBioText}
                </p>
              )}

              {focusText && (
                <div className="rounded-md border border-border-subtle bg-bg-secondary p-5">
                  <div className="mb-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-fg-muted">
                    <Layers className="h-3.5 w-3.5" />
                    <span>{t.home.focusLabel}</span>
                  </div>
                  <p className="text-sm font-medium leading-relaxed text-fg-primary md:text-base">
                    {focusText}
                  </p>
                  {localize(profile.availabilityNote).trim() && (
                    <p className="mt-2 text-xs leading-relaxed text-fg-secondary">
                      {localize(profile.availabilityNote)}
                    </p>
                  )}
                </div>
              )}

              {profile.isPlaceholder && (
                <p className="rounded-sm border border-border-default bg-bg-secondary px-4 py-2.5 font-mono text-xs text-fg-muted">
                  {t.common.placeholderNotice}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Engineering Principles */}
      <section className="section-padding border-b border-border-subtle bg-bg-secondary">
        <div className="container-editorial">
          <p className="mono-label mb-8">{t.about.workingPrinciplesTitle}</p>
          <RevealSection variant="stagger" className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
            {t.about.principles.map((item, idx) => (
              <div
                key={item.title}
                data-reveal-item
                className="flex flex-col justify-between rounded-md border border-border-subtle border-t-2 border-t-fg-primary bg-bg-primary p-5 sm:p-7"
              >
                <div>
                  <span className="font-display text-2xl font-semibold text-fg-muted/60">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h2 className="mt-3 font-display text-lg font-semibold text-fg-primary">
                    {item.title}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-fg-secondary">{item.body}</p>
                </div>
              </div>
            ))}
          </RevealSection>
        </div>
      </section>

      {/* 3. Technical Capabilities */}
      {visibleSkillGroups.length > 0 && (
        <section className="section-padding border-b border-border-subtle">
          <div className="container-editorial">
            <p className="mono-label mb-8">{t.about.skillsTitle}</p>
            <RevealSection
              variant="stagger"
              className={`grid grid-cols-1 gap-4 md:gap-6 ${
                visibleSkillGroups.length === 1 ? '' : 'md:grid-cols-2'
              }`}
            >
              {visibleSkillGroups.map((group) => (
                <div
                  key={group.id}
                  data-reveal-item
                  className="editorial-card rounded-md border border-border-subtle bg-surface-card p-5 hover:border-border-strong sm:p-7"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold text-fg-primary">
                      {localize(group.name)}
                    </h2>
                    <span className="font-mono text-[11px] text-fg-muted">
                      {group.visibleSkills.length} {vi ? 'công nghệ' : 'skills'}
                    </span>
                  </div>
                  {localize(group.description).trim() && (
                    <p className="mt-1.5 text-sm text-fg-secondary">
                      {localize(group.description)}
                    </p>
                  )}
                  <div className="mt-5 flex flex-wrap gap-2">
                    {group.visibleSkills.map((skill) => (
                      <Badge key={skill.id} variant="outline" className="px-2.5 py-1 text-xs">
                        {skill.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </RevealSection>
          </div>
        </section>
      )}

      {/* 4. Education & Certifications */}
      {(hasEducation || hasCertifications) && (
        <section className="section-padding border-b border-border-subtle bg-bg-secondary">
          <div
            className={`container-editorial grid grid-cols-1 gap-10 ${
              hasEducation && hasCertifications ? 'lg:grid-cols-2 lg:gap-12' : ''
            }`}
          >
            {hasEducation && (
              <div>
                <div className="mb-5 flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-fg-muted" />
                  <h2 className="mono-label">{t.about.educationTitle}</h2>
                </div>
                <RevealSection variant="stagger" className="space-y-4">
                  {education.map((edu) => (
                    <div
                      key={edu.id}
                      data-reveal-item
                      className="editorial-card rounded-md border border-border-subtle bg-bg-primary p-5 hover:border-border-strong sm:p-6"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display text-base font-semibold text-fg-primary">
                          {edu.institution}
                        </h3>
                        <span className="font-mono text-xs text-fg-muted">{edu.period}</span>
                      </div>
                      <p className="mt-1 text-sm text-fg-secondary">
                        {localize(edu.degree)} — {localize(edu.field)}
                      </p>
                      {localize(edu.details).trim() && (
                        <p className="mt-3 text-xs leading-relaxed text-fg-muted">
                          {localize(edu.details)}
                        </p>
                      )}
                    </div>
                  ))}
                </RevealSection>
              </div>
            )}

            {hasCertifications && (
              <div>
                <div className="mb-5 flex items-center gap-2">
                  <Award className="h-4 w-4 text-fg-muted" />
                  <h2 className="mono-label">{t.about.certificationsTitle}</h2>
                </div>
                <RevealSection variant="stagger" className="space-y-4">
                  {certifications.map((cert) => (
                    <div
                      key={cert.id}
                      data-reveal-item
                      className="editorial-card rounded-md border border-border-subtle bg-bg-primary p-5 hover:border-border-strong sm:p-6"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display text-base font-semibold text-fg-primary">
                          {cert.name}
                        </h3>
                        <span className="font-mono text-xs text-fg-muted">{cert.issueDate}</span>
                      </div>
                      <p className="mt-1 text-sm text-fg-secondary">{cert.issuer}</p>
                      {cert.credentialUrl && (
                        <a
                          href={cert.credentialUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 inline-flex items-center gap-1 font-mono text-xs text-fg-primary hover:underline"
                        >
                          <span>{t.about.verifyCredential}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </RevealSection>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 5. Bottom CTA Band */}
      <section className="bg-bg-inverse text-fg-inverse">
        <div className="container-editorial py-14 md:py-20">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-[0.12em] opacity-65">
                {t.home.ctaEyebrow}
              </p>
              <h2 className="mt-3 font-display text-2xl font-semibold sm:text-3xl">
                {t.home.ctaHeading}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/projects"
                className="inline-flex h-11 items-center gap-2 rounded-sm bg-fg-inverse px-5 text-xs font-semibold text-bg-inverse transition-opacity hover:opacity-90"
              >
                <span>{t.common.viewProjects}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/experience"
                className="inline-flex h-11 items-center gap-2 rounded-sm border border-fg-inverse/30 px-5 text-xs font-medium text-fg-inverse transition-colors hover:border-fg-inverse"
              >
                <span>{t.nav.experience}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex h-11 items-center gap-2 rounded-sm border border-fg-inverse/30 px-5 text-xs font-medium text-fg-inverse transition-colors hover:border-fg-inverse"
              >
                <span>{t.common.contactMe}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
