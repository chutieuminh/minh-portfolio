'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import { dictionaries } from '@/lib/i18n/dictionaries';
import type { Locale, LocalizedText } from '@/types/domain';
import { downloadResumePdf, localizeResume, type ResumeData } from './resumePdf';
import { cn } from '@/lib/cn';
import { RevealSection } from '@/components/motion/RevealSection';
import { Button, ErrorState, LoadingSkeleton } from '@/components/ui/Primitives';

export function ResumeClient({ initialData }: { initialData?: ResumeData } = {}) {
  const { locale, t } = useI18n();
  const [cvLocale, setCvLocale] = useState<Locale>(locale);
  const localizeCv = (val: LocalizedText | null | undefined) => localizeResume(val, cvLocale);
  const cvText = dictionaries[cvLocale];
  const cacheKey = `public:resume:${cvLocale}`;
  const cached = peekViewCache<ResumeData>(cacheKey);
  const seeded = cached ?? initialData ?? null;
  const [data, setData] = useState<ResumeData | null>(() => seeded);
  const [loading, setLoading] = useState(() => !seeded);
  const [error, setError] = useState<string | null>(null);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setCvLocale(locale);
  }, [locale]);

  const hasLoadedRef = useRef(Boolean(seeded));
  const requestIdRef = useRef(0);

  const loadResume = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    const hit = peekViewCache<ResumeData>(cacheKey);
    if (hit) {
      hasLoadedRef.current = true;
      setData(hit);
      setLoading(false);
    } else if (!hasLoadedRef.current) {
      setLoading(true);
    }
    setError(null);
    try {
      const [profile, skillGroups, expBundle, projects] = await Promise.all([
        apiClient.getProfile(cvLocale),
        apiClient.getSkillGroups(cvLocale),
        apiClient.getExperiences(cvLocale),
        apiClient.getProjects({ locale: cvLocale }),
      ]);
      if (reqId !== requestIdRef.current) return;
      hasLoadedRef.current = true;
      const next: ResumeData = {
        profile,
        skillGroups,
        experiences: expBundle.experiences,
        education: expBundle.education,
        certifications: expBundle.certifications,
        projects,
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
  }, [cacheKey, cvLocale, t.common.errorFallback]);

  useEffect(() => {
    void loadResume();
  }, [loadResume]);

  const handleDownloadPdf = async () => {
    if (!data || downloading) return;
    setDownloading(true);
    setDownloadMsg(null);
    try {
      await downloadResumePdf(data, cvLocale);
      void apiClient.recordGeneratedCvDownload(cvLocale).catch(() => {});
    } catch {
      setDownloadMsg(t.resume.downloadFailed);
    } finally {
      setDownloading(false);
    }
  };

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
          onRetry={loadResume}
          retryLabel={t.common.retry}
        />
      </div>
    );
  }

  const { profile, skillGroups, experiences, education, certifications, projects } = data;

  return (
    <div className="container-editorial section-padding">
      {/* Controls Header */}
      <div className="no-print mb-10 flex flex-col justify-between gap-6 border-b border-border-subtle pb-8 md:flex-row md:items-end">
        <div>
          <p className="mono-label">{t.resume.eyebrow}</p>
          <h1 className="mt-3 font-display text-display-md font-semibold text-fg-primary">
            {t.resume.heading}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-fg-secondary">{t.resume.subheading}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-sm border border-border-default p-0.5">
            {(['en', 'vi'] as Locale[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setCvLocale(lang)}
                className={cn(
                  'rounded-xs px-3 py-1.5 font-mono text-xs uppercase transition-colors',
                  cvLocale === lang
                    ? 'bg-bg-inverse text-fg-inverse'
                    : 'text-fg-secondary hover:text-fg-primary',
                )}
              >
                {lang === 'en' ? 'English' : 'Tiếng Việt'}
              </button>
            ))}
          </div>

          <Button
            variant="primary"
            disabled={downloading}
            onClick={handleDownloadPdf}
          >
            <Download className="h-4 w-4" />
            <span>{downloading ? t.resume.downloadingPdf : t.resume.downloadPdf}</span>
          </Button>

          <Button variant="secondary" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            <span>{t.resume.printCv}</span>
          </Button>
        </div>
      </div>

      {downloadMsg && <p role="alert" className="no-print mb-4 text-sm text-fg-primary">{downloadMsg}</p>}

      {/* Structured Printable Online CV Document */}
      <RevealSection variant="slide-up">
      <section className="mx-auto max-w-4xl rounded-md border border-border-default bg-surface-card p-5 sm:p-8 md:p-12">
        <div className="border-b border-border-default pb-6">
          <h2 className="font-display text-2xl font-semibold text-fg-primary sm:text-3xl">
            {profile.fullName}
          </h2>
          <p className="mt-1 text-base text-fg-secondary">{localizeCv(profile.title)}</p>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 font-mono text-xs text-fg-muted">
            {localizeCv(profile.location) && <span>{localizeCv(profile.location)}</span>}
            {profile.email && <span className="break-all">{profile.email}</span>}
            {profile.websiteDomain && profile.websiteDomain !== 'localhost' && (
              <span>{profile.websiteDomain}</span>
            )}
          </div>
          {localizeCv(profile.shortBio) && (
            <p className="mt-4 text-sm leading-relaxed text-fg-secondary">
              {localizeCv(profile.shortBio)}
            </p>
          )}
        </div>

        {/* Skills */}
        {skillGroups.some((g) => g.skills.some((s) => s.visible)) && (
          <div className="border-b border-border-subtle py-6">
            <h3 className="mono-label mb-4">{cvText.about.skillsTitle}</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {skillGroups
                .filter((g) => g.skills.some((s) => s.visible))
                .map((group) => (
                  <div key={group.id}>
                    <p className="text-xs font-semibold uppercase tracking-wider text-fg-primary">
                      {localizeCv(group.name)}
                    </p>
                    <p className="mt-1 text-sm text-fg-secondary">
                      {group.skills
                        .filter((s) => s.visible)
                        .map((s) => s.name)
                        .join(', ')}
                    </p>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Experience */}
        {experiences.length > 0 && (
          <div className="border-b border-border-subtle py-6">
            <h3 className="mono-label mb-4">{cvText.nav.experience}</h3>
            <div className="space-y-5">
              {experiences.map((exp) => (
                <div key={exp.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-semibold text-fg-primary">{localizeCv(exp.role)}</p>
                    <span className="font-mono text-xs text-fg-muted">{exp.period}</span>
                  </div>
                  <p className="text-sm text-fg-secondary">{exp.organization}</p>
                  {localizeCv(exp.summary) && (
                    <p className="mt-1.5 text-sm text-fg-secondary">{localizeCv(exp.summary)}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Selected Projects */}
        {projects.length > 0 && (
          <div className="border-b border-border-subtle py-6">
            <h3 className="mono-label mb-4">{cvText.nav.projects}</h3>
            <div className="space-y-4">
              {projects.map((p) => (
                <div key={p.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-semibold text-fg-primary">{localizeCv(p.title)}</p>
                    {p.techStack.length > 0 && (
                      <span className="font-mono text-xs text-fg-muted">{p.techStack.join(' · ')}</span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-fg-secondary">{localizeCv(p.summary)}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Education & Certifications */}
        {(education.length > 0 || certifications.length > 0) && (
          <div
            className={cn(
              'grid grid-cols-1 gap-6 pt-6',
              education.length > 0 && certifications.length > 0 && 'sm:grid-cols-2',
            )}
          >
            {education.length > 0 && (
              <div>
                <h3 className="mono-label mb-3">{cvText.about.educationTitle}</h3>
                {education.map((edu) => (
                  <div key={edu.id} className="mb-3">
                    <p className="text-sm font-semibold text-fg-primary">{edu.institution}</p>
                    <p className="text-xs text-fg-secondary">
                      {localizeCv(edu.degree)} · {edu.period}
                    </p>
                  </div>
                ))}
              </div>
            )}
            {certifications.length > 0 && (
              <div>
                <h3 className="mono-label mb-3">{cvText.about.certificationsTitle}</h3>
                {certifications.map((cert) => (
                  <div key={cert.id} className="mb-3">
                    <p className="text-sm font-semibold text-fg-primary">{cert.name}</p>
                    <p className="text-xs text-fg-secondary">
                      {cert.issuer} · {cert.issueDate}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
      </RevealSection>
    </div>
  );
}
