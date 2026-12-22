'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, BookOpen, ExternalLink } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import type { CertificationItem, EducationItem, ExperienceItem } from '@/types/domain';
import { RevealSection } from '@/components/motion/RevealSection';
import { Badge, ErrorState, LoadingSkeleton } from '@/components/ui/Primitives';

export function ExperienceClient({
  initialData,
}: {
  initialData?: {
    experiences: ExperienceItem[];
    education: EducationItem[];
    certifications: CertificationItem[];
  };
} = {}) {
  const { locale, t, localize } = useI18n();
  const cacheKey = `public:experience:${locale}`;
  const cached = peekViewCache<{
    experiences: ExperienceItem[];
    education: EducationItem[];
    certifications: CertificationItem[];
  }>(cacheKey);
  const seeded = cached ?? initialData ?? null;
  const [experiences, setExperiences] = useState<ExperienceItem[]>(() => seeded?.experiences ?? []);
  const [education, setEducation] = useState<EducationItem[]>(() => seeded?.education ?? []);
  const [certifications, setCertifications] = useState<CertificationItem[]>(
    () => seeded?.certifications ?? [],
  );
  const [loading, setLoading] = useState(() => !seeded);
  const [error, setError] = useState<string | null>(null);

  const hasLoadedRef = useRef(Boolean(seeded));
  const requestIdRef = useRef(0);

  const loadData = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    const hit = peekViewCache<{
      experiences: ExperienceItem[];
      education: EducationItem[];
      certifications: CertificationItem[];
    }>(cacheKey);
    if (hit) {
      hasLoadedRef.current = true;
      setExperiences(hit.experiences);
      setEducation(hit.education);
      setCertifications(hit.certifications);
      setLoading(false);
    } else if (!hasLoadedRef.current) {
      setLoading(true);
    }
    setError(null);
    try {
      const res = setViewCache(cacheKey, await apiClient.getExperiences(locale));
      if (reqId !== requestIdRef.current) return;
      hasLoadedRef.current = true;
      setExperiences(res.experiences);
      setEducation(res.education);
      setCertifications(res.certifications);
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

  if (error) {
    return (
      <div className="container-editorial section-padding">
        <ErrorState
          title={t.common.errorTitle}
          message={error}
          onRetry={loadData}
          retryLabel={t.common.retry}
        />
      </div>
    );
  }

  return (
    <div className="container-editorial section-padding">
      <div className="mb-14 border-b border-border-subtle pb-10">
        <p className="mono-label">{t.experience.eyebrow}</p>
        <h1 className="mt-3 max-w-3xl font-display text-display-lg font-semibold text-fg-primary">
          {t.experience.heading}
        </h1>
        <p className="mt-4 max-w-2xl text-base text-fg-secondary">{t.experience.subheading}</p>
      </div>

      {/* Career Timeline */}
      {experiences.length === 0 ? (
        <div className="rounded-md border border-border-subtle bg-surface-card p-6 text-center text-sm text-fg-muted">
          {t.common.emptyState}
        </div>
      ) : (
        <RevealSection variant="stagger" className="relative space-y-6 border-l border-border-default pl-5 sm:space-y-8 sm:pl-6 md:pl-10">
          {experiences.map((exp) => {
            const hasResponsibilities = exp.responsibilities.length > 0;
            const hasOutcomes = exp.outcomes.length > 0;
            return (
              <article
                key={exp.id}
                data-reveal-item
                className="relative rounded-md border border-border-subtle bg-surface-card p-5 sm:p-7 md:p-9"
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[25px] top-7 h-2.5 w-2.5 rounded-full border border-fg-primary bg-bg-primary sm:-left-[31px] sm:top-9 md:-left-[47px]"
                />
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-fg-primary md:text-2xl">
                      {localize(exp.role)}
                    </h2>
                    <p className="mt-1 text-sm font-medium text-fg-secondary">
                      {exp.organization}
                      {localize(exp.location).trim() ? ` · ${localize(exp.location)}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {exp.isPlaceholder && <Badge variant="subtle">Placeholder</Badge>}
                    {exp.period && <Badge variant="outline">{exp.period}</Badge>}
                  </div>
                </div>

                {localize(exp.summary).trim() && (
                  <p className="mt-4 text-sm leading-relaxed text-fg-secondary sm:mt-5 md:text-base">
                    {localize(exp.summary)}
                  </p>
                )}

                {(hasResponsibilities || hasOutcomes) && (
                  <div
                    className={`mt-6 grid grid-cols-1 gap-6 border-t border-border-subtle pt-5 sm:mt-7 sm:pt-6 ${
                      hasResponsibilities && hasOutcomes ? 'md:grid-cols-2' : ''
                    }`}
                  >
                    {hasResponsibilities && (
                      <div>
                        <h3 className="mono-label mb-3">{t.experience.responsibilities}</h3>
                        <ul className="space-y-2 text-sm text-fg-secondary">
                          {exp.responsibilities.map((r, i) => (
                            <li key={i} className="flex items-start gap-2.5">
                              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-fg-primary" />
                              <span>{localize(r)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {hasOutcomes && (
                      <div>
                        <h3 className="mono-label mb-3">{t.experience.outcomes}</h3>
                        <ul className="space-y-2 text-sm text-fg-secondary">
                          {exp.outcomes.map((o, i) => (
                            <li key={i} className="flex items-start gap-2.5">
                              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-fg-primary" />
                              <span>{localize(o)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </RevealSection>
      )}

      {/* Education & Certifications */}
      {(education.length > 0 || certifications.length > 0) && (
        <div
          className={`mt-16 grid grid-cols-1 gap-10 border-t border-border-subtle pt-12 sm:mt-20 sm:pt-14 ${
            education.length > 0 && certifications.length > 0 ? 'lg:grid-cols-2' : ''
          }`}
        >
          {education.length > 0 && (
            <div>
              <div className="mb-6 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-fg-muted" />
                <h2 className="mono-label">{t.experience.educationEyebrow}</h2>
              </div>
              <div className="space-y-4">
                {education.map((edu) => (
                  <div
                    key={edu.id}
                    className="rounded-md border border-border-subtle bg-surface-card p-5 sm:p-6"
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
              </div>
            </div>
          )}

          {certifications.length > 0 && (
            <div>
              <div className="mb-6 flex items-center gap-2">
                <Award className="h-4 w-4 text-fg-muted" />
                <h2 className="mono-label">{t.experience.certificationsEyebrow}</h2>
              </div>
              <div className="space-y-4">
                {certifications.map((cert) => (
                  <div
                    key={cert.id}
                    className="rounded-md border border-border-subtle bg-surface-card p-5 sm:p-6"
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
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
