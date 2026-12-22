'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, ExternalLink, Layers, Maximize2, X } from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { ApiClientError } from '@/lib/api/errors';
import { useI18n } from '@/lib/i18n/context';
import type { Project } from '@/types/domain';
import { RevealSection } from '@/components/motion/RevealSection';
import { Badge, ErrorState, LoadingSkeleton } from '@/components/ui/Primitives';

interface LightboxImage {
  src: string;
  alt: string;
  caption?: string;
}

export function CaseStudyClient({
  slug,
  initialData,
}: {
  slug: string;
  initialData?: { project: Project; related: Project[] };
}) {
  const { locale, t, localize } = useI18n();
  const vi = locale === 'vi';
  const cacheKey = `public:project:${slug}:${locale}`;
  const cached = peekViewCache<{ project: Project; related: Project[] }>(cacheKey);
  const seeded = cached ?? initialData ?? null;
  const [project, setProject] = useState<Project | null>(() => seeded?.project ?? null);
  const [related, setRelated] = useState<Project[]>(() => seeded?.related ?? []);
  const [loading, setLoading] = useState(() => !seeded);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<LightboxImage | null>(null);

  const loadedSlugRef = useRef<string | null>(seeded ? slug : null);
  const requestIdRef = useRef(0);

  const loadCaseStudy = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    const hit = peekViewCache<{ project: Project; related: Project[] }>(cacheKey);
    if (hit) {
      loadedSlugRef.current = slug;
      setProject(hit.project);
      setRelated(hit.related);
      setLoading(false);
    } else if (loadedSlugRef.current !== slug) {
      setLoading(true);
    }
    setError(null);
    setNotFound(false);
    try {
      const res = setViewCache(cacheKey, await apiClient.getProjectBySlug(slug, locale));
      if (reqId !== requestIdRef.current) return;
      loadedSlugRef.current = slug;
      setProject(res.project);
      setRelated(res.related);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      if (err instanceof ApiClientError && err.isNotFound) {
        setNotFound(true);
      } else if (!hit) {
        setError(err instanceof Error ? err.message : t.common.errorFallback);
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [cacheKey, slug, locale, t.common.errorFallback]);

  useEffect(() => {
    void loadCaseStudy();
  }, [loadCaseStudy]);

  useEffect(() => {
    if (!lightbox) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightbox]);

  if (loading) {
    return (
      <div className="container-editorial section-padding">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="container-editorial section-padding">
        <div className="rounded-md border border-border-default bg-bg-secondary p-12 text-center">
          <p className="mono-label">404</p>
          <h1 className="mt-3 font-display text-2xl font-semibold text-fg-primary">
            {vi ? 'Không tìm thấy Case Study' : 'Case Study Not Found'}
          </h1>
          <Link
            href="/projects"
            className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-fg-primary underline"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t.common.backToProjects}</span>
          </Link>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="container-editorial section-padding">
        <ErrorState
          title={t.common.errorTitle}
          message={error ?? t.common.errorFallback}
          onRetry={loadCaseStudy}
          retryLabel={t.common.retry}
        />
      </div>
    );
  }

  const cs = project.caseStudy;
  const labels = t.projects.caseStudy;

  const overviewText = localize(cs.overview).trim();
  const businessProblemText = localize(cs.businessProblem).trim();
  const objectives = cs.objectives.map((item) => localize(item).trim()).filter(Boolean);
  const myRoleText = localize(cs.myRole).trim();
  const coreFeatures = cs.coreFeatures.map((item) => localize(item).trim()).filter(Boolean);
  const architectureText = localize(cs.systemArchitecture).trim();
  const challenges = cs.developmentChallenges.map((item) => localize(item).trim()).filter(Boolean);
  const solutions = cs.solutions.map((item) => localize(item).trim()).filter(Boolean);
  const results = cs.results.map((item) => localize(item).trim()).filter(Boolean);
  const roleText = localize(project.role).trim();

  const hasOverviewSection = Boolean(overviewText || businessProblemText || objectives.length);
  const hasGallerySection = project.media.length > 0;
  const hasFeaturesSection = coreFeatures.length > 0;
  const hasArchitectureSection = Boolean(myRoleText || architectureText);
  const hasChallengesSection = challenges.length > 0 || solutions.length > 0;
  const hasResultsSection = results.length > 0;

  const tocItems: Array<{ id: string; num: string; label: string }> = [];
  const pushToc = (id: string, label: string) => {
    const num = String(tocItems.length + 1).padStart(2, '0');
    tocItems.push({ id, num, label });
    return num;
  };

  const overviewNum = hasOverviewSection
    ? pushToc('overview', vi ? 'Tổng quan & Bối cảnh' : 'Overview & Context')
    : '';
  const galleryNum = hasGallerySection
    ? pushToc('gallery', vi ? 'Hình ảnh & Demo' : 'Screenshots & Demo')
    : '';
  const featuresNum = hasFeaturesSection
    ? pushToc('features', vi ? 'Tính năng chính' : 'Core Features')
    : '';
  const architectureNum = hasArchitectureSection
    ? pushToc('architecture', vi ? 'Vai trò & Kiến trúc' : 'Role & Architecture')
    : '';
  const challengesNum = hasChallengesSection
    ? pushToc('challenges', vi ? 'Thách thức & Giải pháp' : 'Challenges & Solutions')
    : '';
  const resultsNum = hasResultsSection
    ? pushToc('results', vi ? 'Kết quả đạt được' : 'Results & Outcomes')
    : '';

  return (
    <article>
      {/* Editorial Hero + Wide Thumbnail Cover */}
      <header className="border-b border-border-subtle py-12 md:py-16">
        <div className="container-editorial">
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-fg-muted transition-colors hover:text-fg-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.common.backToProjects}</span>
          </Link>

          <div className="mt-7 max-w-4xl space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">{project.category}</Badge>
              {project.featured && <Badge variant="solid">{t.projects.featuredBadge}</Badge>}
              {project.isPlaceholder && <Badge variant="subtle">Draft Scope</Badge>}
            </div>

            <h1 className="font-display text-display-lg font-semibold text-fg-primary">
              {localize(project.title)}
            </h1>

            <p className="max-w-3xl text-base leading-relaxed text-fg-secondary md:text-lg">
              {localize(project.summary)}
            </p>

            {(project.demoUrl || project.githubUrl) && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {project.demoUrl && (
                  <a
                    href={project.demoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-sm bg-bg-inverse px-4 py-2 text-xs font-medium text-fg-inverse transition-opacity hover:opacity-90"
                  >
                    <span>{t.common.liveDemo}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {project.githubUrl && (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-sm border border-border-default bg-bg-primary px-4 py-2 text-xs font-medium text-fg-primary transition-colors hover:border-border-strong hover:bg-surface-hover"
                  >
                    <span>{t.common.sourceCode}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Wide Cover Thumbnail */}
          {project.thumbnailUrl && (
            <button
              type="button"
              onClick={() =>
                setLightbox({
                  src: project.thumbnailUrl!,
                  alt: localize(project.title),
                  caption: localize(project.title),
                })
              }
              className="group relative mt-8 block w-full overflow-hidden rounded-md border border-border-subtle bg-bg-secondary text-left"
              aria-label={vi ? 'Phóng to ảnh bìa dự án' : 'Expand project cover image'}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={project.thumbnailUrl}
                alt={localize(project.title)}
                className="mx-auto block max-h-[680px] w-full object-contain transition-transform duration-500 group-hover:scale-[1.01]"
              />
              <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-sm bg-bg-inverse/80 px-2.5 py-1 font-mono text-[11px] text-fg-inverse opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">
                <Maximize2 className="h-3 w-3" />
                <span>{vi ? 'Phóng to' : 'Expand'}</span>
              </span>
            </button>
          )}

          {/* Compact Metadata & Tech Stack Strip */}
          <div className="mt-8 grid grid-cols-2 gap-6 border-t border-border-subtle pt-6 sm:grid-cols-4">
            <div>
              <span className="mono-label">{labels.year}</span>
              <p className="mt-1.5 text-sm font-medium text-fg-primary">{project.year}</p>
            </div>
            <div>
              <span className="mono-label">{labels.category}</span>
              <p className="mt-1.5 text-sm font-medium text-fg-primary">{project.category}</p>
            </div>
            {roleText && (
              <div>
                <span className="mono-label">{labels.role}</span>
                <p className="mt-1.5 text-sm font-medium text-fg-primary">{roleText}</p>
              </div>
            )}
            {project.techStack.length > 0 && (
              <div className={roleText ? 'col-span-2 sm:col-span-4 lg:col-span-1' : 'col-span-2'}>
                <span className="mono-label">{vi ? 'Công nghệ' : 'Tech Stack'}</span>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {project.techStack.map((tech) => (
                    <Badge key={tech} variant="outline" className="px-2 py-0.5 text-[11px]">
                      {tech}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Case Study Structured Body with Sticky TOC */}
      {tocItems.length > 0 && (
        <div className="container-editorial py-12 md:py-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Sticky Table of Contents (Desktop) */}
            <aside className="hidden lg:col-span-3 lg:block">
              <nav
                aria-label={vi ? 'Mục lục bài viết' : 'Case study navigation'}
                className="sticky top-24 space-y-1 border-l border-border-subtle pl-4"
              >
                <p className="mono-label mb-3">{vi ? 'Nội dung' : 'On this page'}</p>
                {tocItems.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className="block py-1.5 text-xs text-fg-muted transition-colors hover:text-fg-primary"
                  >
                    <span className="mr-2 font-mono text-[11px]">{item.num}</span>
                    <span>{item.label}</span>
                  </a>
                ))}
              </nav>
            </aside>

            {/* Main Content Column */}
            <div className="space-y-12 lg:col-span-9">
              {/* Overview, Business Problem & Objectives */}
              {hasOverviewSection && (
                <section id="overview" className="scroll-mt-24 space-y-5">
                  <h2 className="mono-label">
                    {overviewNum} / {vi ? 'Tổng quan & Bối cảnh' : 'Overview & Context'}
                  </h2>

                  {overviewText && (
                    <p className="text-base leading-relaxed text-fg-primary">{overviewText}</p>
                  )}

                  {businessProblemText && (
                    <div className="rounded-md border border-border-subtle bg-bg-secondary p-5">
                      <p className="mono-label mb-2">{labels.businessProblem}</p>
                      <p className="text-sm leading-relaxed text-fg-secondary md:text-base">
                        {businessProblemText}
                      </p>
                    </div>
                  )}

                  {objectives.length > 0 && (
                    <div className="space-y-3 pt-1">
                      <p className="mono-label">{labels.objectives}</p>
                      <ul className="space-y-2.5">
                        {objectives.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-3 text-sm leading-relaxed text-fg-secondary md:text-base"
                          >
                            <span className="mt-1 font-mono text-xs text-fg-muted">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              )}

              {/* Screenshots & Demo Videos */}
              {hasGallerySection && (
                <RevealSection
                  variant="scale"
                  className={
                    hasOverviewSection ? 'scroll-mt-24 space-y-5 border-t border-border-subtle pt-10' : 'scroll-mt-24 space-y-5'
                  }
                >
                  <div id="gallery" className="flex items-baseline justify-between gap-2 scroll-mt-24">
                    <h2 className="mono-label">
                      {galleryNum} / {vi ? 'Hình ảnh & Video demo' : 'Screenshots & Demo'}
                    </h2>
                    <span className="hidden font-mono text-[11px] text-fg-muted sm:inline">
                      {vi ? 'Bấm vào ảnh để phóng to' : 'Click image to expand'}
                    </span>
                  </div>

                  <div
                    className={`grid grid-cols-1 gap-5 ${
                      project.media.length > 1 ? 'sm:grid-cols-2' : ''
                    }`}
                  >
                    {project.media.map((item) => {
                      const captionText = localize(item.caption).trim();
                      const altText = localize(item.alt).trim() || captionText || localize(project.title);
                      return (
                        <figure
                          key={item.id}
                          className={`overflow-hidden rounded-md border border-border-subtle bg-bg-secondary ${
                            item.type === 'video' && project.media.length > 1 ? 'sm:col-span-2' : ''
                          }`}
                        >
                          {item.type === 'video' ? (
                            <video
                              src={item.url}
                              controls
                              preload="metadata"
                              className="max-h-[480px] w-full bg-black object-contain"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setLightbox({
                                  src: item.url,
                                  alt: altText,
                                  caption: captionText || undefined,
                                })
                              }
                              className="group relative block w-full text-left"
                              aria-label={vi ? `Phóng to ${altText}` : `Expand ${altText}`}
                            >
                              <div className="relative aspect-[16/10] w-full bg-bg-secondary">
                                <Image
                                  src={item.url}
                                  unoptimized={!item.url.startsWith('/') || item.url.startsWith('/api/v1/media/')}
                                  alt={altText}
                                  fill
                                  sizes="(max-width: 1024px) 100vw, 45vw"
                                  className="object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                                />
                              </div>
                            </button>
                          )}
                          {captionText && (
                            <figcaption className="border-t border-border-subtle px-4 py-2.5 font-mono text-xs text-fg-muted">
                              {captionText}
                            </figcaption>
                          )}
                        </figure>
                      );
                    })}
                  </div>
                </RevealSection>
              )}

              {/* Core Features */}
              {hasFeaturesSection && (
                <RevealSection
                  variant="slide-up"
                  className="space-y-5 border-t border-border-subtle pt-10"
                >
                  <h2 id="features" className="mono-label scroll-mt-24">
                    {featuresNum} / {vi ? 'Tính năng chính' : 'Core Features'}
                  </h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {coreFeatures.map((feat, idx) => (
                      <div
                        key={idx}
                        className="rounded-sm border border-border-subtle bg-bg-secondary p-4 text-sm leading-relaxed text-fg-primary"
                      >
                        {feat}
                      </div>
                    ))}
                  </div>
                </RevealSection>
              )}

              {/* My Role & System Architecture */}
              {hasArchitectureSection && (
                <RevealSection
                  variant="clip-reveal"
                  className="space-y-5 border-t border-border-subtle pt-10"
                >
                  <h2 id="architecture" className="mono-label scroll-mt-24">
                    {architectureNum} / {vi ? 'Vai trò & Kiến trúc hệ thống' : 'Role & System Architecture'}
                  </h2>
                  <div
                    className={`grid grid-cols-1 gap-4 ${
                      myRoleText && architectureText ? 'sm:grid-cols-2' : ''
                    }`}
                  >
                    {myRoleText && (
                      <div className="rounded-md border border-border-subtle bg-bg-secondary p-5">
                        <p className="mono-label mb-2.5">{labels.myRole}</p>
                        <p className="text-sm leading-relaxed text-fg-secondary md:text-base">
                          {myRoleText}
                        </p>
                      </div>
                    )}
                    {architectureText && (
                      <div className="rounded-md border border-border-default bg-bg-secondary p-5">
                        <div className="mb-2.5 flex items-center gap-2 font-mono text-xs text-fg-muted">
                          <Layers className="h-3.5 w-3.5" />
                          <span>{labels.systemArchitecture}</span>
                        </div>
                        <p className="text-sm leading-relaxed text-fg-primary md:text-base">
                          {architectureText}
                        </p>
                      </div>
                    )}
                  </div>
                </RevealSection>
              )}

              {/* Challenges & Solutions (Side-by-side) */}
              {hasChallengesSection && (
                <RevealSection
                  variant="slide-up"
                  className="space-y-5 border-t border-border-subtle pt-10"
                >
                  <h2 id="challenges" className="mono-label scroll-mt-24">
                    {challengesNum} / {vi ? 'Thách thức & Giải pháp kỹ thuật' : 'Challenges & Solutions'}
                  </h2>
                  <div
                    className={`grid grid-cols-1 gap-4 ${
                      challenges.length > 0 && solutions.length > 0 ? 'sm:grid-cols-2' : ''
                    }`}
                  >
                    {challenges.length > 0 && (
                      <div className="space-y-3 rounded-md border border-border-subtle bg-bg-secondary p-5">
                        <p className="mono-label">{labels.challenges}</p>
                        <ul className="space-y-2.5 text-sm leading-relaxed text-fg-secondary">
                          {challenges.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-2.5">
                              <span className="mt-1 font-mono text-[11px] text-fg-muted">•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {solutions.length > 0 && (
                      <div className="space-y-3 rounded-md border border-border-subtle bg-surface-card p-5">
                        <p className="mono-label">{labels.solutions}</p>
                        <ul className="space-y-2.5 text-sm leading-relaxed text-fg-primary">
                          {solutions.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-2.5">
                              <span className="mt-1 font-mono text-[11px] text-fg-muted">→</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </RevealSection>
              )}

              {/* Results & Outcomes */}
              {hasResultsSection && (
                <RevealSection
                  variant="slide-up"
                  className="space-y-5 border-t border-border-subtle pt-10"
                >
                  <h2 id="results" className="mono-label scroll-mt-24">
                    {resultsNum} / {vi ? 'Kết quả đạt được' : 'Results & Outcomes'}
                  </h2>
                  <div
                    className={`grid grid-cols-1 gap-3 ${
                      results.length >= 3 ? 'sm:grid-cols-3' : results.length === 2 ? 'sm:grid-cols-2' : ''
                    }`}
                  >
                    {results.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-sm border border-border-subtle bg-surface-card p-4 text-sm font-medium leading-relaxed text-fg-primary"
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </RevealSection>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Related Projects */}
      {related.length > 0 && (
        <section className="border-t border-border-subtle bg-bg-secondary py-14">
          <div className="container-editorial">
            <h2 className="mono-label mb-8">{labels.relatedProjects}</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={`/projects/${item.slug}`}
                  className="group flex flex-col justify-between overflow-hidden rounded-md border border-border-subtle bg-bg-primary transition-colors hover:border-border-strong"
                >
                  <div>
                    {item.thumbnailUrl && (
                      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border-subtle bg-bg-secondary">
                        <Image
                          src={item.thumbnailUrl}
                          unoptimized={!item.thumbnailUrl.startsWith('/') || item.thumbnailUrl.startsWith('/api/v1/media/')}
                          alt={localize(item.title)}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                    )}
                    <div className="p-5">
                      <Badge variant="outline">{item.category}</Badge>
                      <h3 className="mt-3 font-display text-lg font-semibold text-fg-primary">
                        {localize(item.title)}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-sm text-fg-secondary">
                        {localize(item.summary)}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-5 pb-5 text-xs font-medium text-fg-primary">
                    <span>{t.common.viewCaseStudy}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Image Lightbox */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.alt}
          onClick={() => setLightbox(null)}
          className="modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-bg-inverse/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="modal-panel-enter relative max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-md border border-border-default bg-bg-primary p-3"
          >
            <div className="mb-2 flex items-center justify-between gap-3 px-1">
              <p className="truncate font-mono text-xs text-fg-muted">
                {lightbox.caption ?? lightbox.alt}
              </p>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label={vi ? 'Đóng ảnh phóng to' : 'Close image preview'}
                className="rounded-sm p-1.5 text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex max-h-[80vh] items-center justify-center overflow-auto rounded-sm bg-bg-secondary">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightbox.src}
                alt={lightbox.alt}
                className="max-h-[78vh] w-auto max-w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
