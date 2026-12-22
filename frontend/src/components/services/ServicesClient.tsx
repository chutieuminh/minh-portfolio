'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import type { ServiceItem } from '@/types/domain';
import { RevealSection } from '@/components/motion/RevealSection';
import { ErrorState, LoadingSkeleton } from '@/components/ui/Primitives';

export function ServicesClient({ initialServices }: { initialServices?: ServiceItem[] } = {}) {
  const { locale, t, localize } = useI18n();
  const cacheKey = `public:services:${locale}`;
  const cached = peekViewCache<ServiceItem[]>(cacheKey);
  const seeded = cached ?? initialServices ?? null;
  const [services, setServices] = useState<ServiceItem[]>(() => seeded ?? []);
  const [loading, setLoading] = useState(() => !seeded);
  const [error, setError] = useState<string | null>(null);

  const hasLoadedRef = useRef(Boolean(seeded));
  const requestIdRef = useRef(0);

  const loadServices = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    const hit = peekViewCache<ServiceItem[]>(cacheKey);
    if (hit) {
      hasLoadedRef.current = true;
      setServices(hit);
      setLoading(false);
    } else if (!hasLoadedRef.current) {
      setLoading(true);
    }
    setError(null);
    try {
      const list = setViewCache(cacheKey, await apiClient.getServices(locale));
      if (reqId !== requestIdRef.current) return;
      hasLoadedRef.current = true;
      setServices(list);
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
    void loadServices();
  }, [loadServices]);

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
          onRetry={loadServices}
          retryLabel={t.common.retry}
        />
      </div>
    );
  }

  return (
    <div>
      <section className="border-b border-border-subtle py-16 md:py-24">
        <div className="container-editorial">
          <p className="mono-label">{t.services.eyebrow}</p>
          <h1 className="mt-3 max-w-4xl font-display text-display-lg font-semibold text-fg-primary">
            {t.services.heading}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-fg-secondary">{t.services.subheading}</p>
        </div>
      </section>

      <section className="section-padding border-b border-border-subtle">
        <div className="container-editorial space-y-6">
          {services.map((service, idx) => {
            const hasDeliverables = service.deliverables.length > 0;
            const hasProcess = service.processSteps.length > 0;
            const hasDetails = hasDeliverables || hasProcess;
            return (
              <RevealSection key={service.id} variant="slide-up">
                <article className="editorial-card grid grid-cols-1 gap-6 rounded-md border border-border-subtle bg-surface-card p-5 hover:border-border-strong sm:p-7 lg:grid-cols-12 lg:gap-8 lg:p-10">
                  <div className={hasDetails ? 'lg:col-span-5' : 'lg:col-span-12'}>
                    <span className="font-mono text-xs text-fg-muted">
                      {String(idx + 1).padStart(2, '0')} / SERVICE
                    </span>
                    <h2 className="mt-3 font-display text-2xl font-semibold text-fg-primary md:text-3xl">
                      {localize(service.title)}
                    </h2>
                    <p className="mt-4 max-w-3xl text-sm leading-relaxed text-fg-secondary md:text-base">
                      {localize(service.description)}
                    </p>
                    <div className="mt-6 sm:mt-7">
                      <Link
                        href={`/contact?service=${service.id}`}
                        className="inline-flex h-11 items-center gap-2 rounded-sm border border-bg-inverse bg-bg-inverse px-5 text-xs font-medium text-fg-inverse transition-opacity hover:opacity-85"
                      >
                        <span>{t.services.requestService}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>

                  {hasDetails && (
                    <div
                      className={`grid grid-cols-1 gap-6 border-t border-border-subtle pt-6 lg:col-span-7 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0 ${
                        hasDeliverables && hasProcess ? 'sm:grid-cols-2' : ''
                      }`}
                    >
                      {hasDeliverables && (
                        <div>
                          <h3 className="mono-label mb-4">{t.services.deliverables}</h3>
                          <ul className="space-y-3 text-sm text-fg-primary">
                            {service.deliverables.map((d, i) => (
                              <li key={i} className="flex items-start gap-2.5">
                                <Check className="mt-0.5 h-4 w-4 shrink-0 text-fg-primary" />
                                <span>{localize(d)}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {hasProcess && (
                        <div>
                          <h3 className="mono-label mb-4">{t.services.process}</h3>
                          <ol className="space-y-3 text-sm text-fg-secondary">
                            {service.processSteps.map((step, i) => (
                              <li key={i} className="flex items-start gap-2.5">
                                <span className="font-mono text-xs text-fg-muted">
                                  {String(i + 1).padStart(2, '0')}
                                </span>
                                <span>{localize(step)}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              </RevealSection>
            );
          })}

          <p className="rounded-sm border border-border-default bg-bg-secondary px-5 py-4 text-xs leading-relaxed text-fg-secondary">
            {t.services.pricingNote}
          </p>
        </div>
      </section>

      {/* Engagement Workflow */}
      <section className="section-padding bg-bg-secondary">
        <div className="container-editorial">
          <p className="mono-label mb-8">{t.services.workflowTitle}</p>
          <RevealSection variant="stagger" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.services.workflowSteps.map((item) => (
              <div
                key={item.step}
                data-reveal-item
                className="editorial-card rounded-md border border-border-subtle bg-bg-primary p-6 hover:border-border-strong"
              >
                <span className="font-mono text-xs text-fg-muted">{item.step}</span>
                <h2 className="mt-3 font-display text-lg font-semibold text-fg-primary">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-fg-secondary">{item.body}</p>
              </div>
            ))}
          </RevealSection>
        </div>
      </section>
    </div>
  );
}
