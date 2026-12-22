'use client';

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ExternalLink,
  LayoutGrid,
  List,
  Search,
  X,
} from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import { ensureGsapPlugins, Flip, gsap, MOTION, prefersReducedMotion } from '@/lib/motion/gsap';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
import type { Project, ProjectCategory } from '@/types/domain';
import { cn } from '@/lib/cn';
import { Badge, Button, ErrorState, Input, LoadingSkeleton } from '@/components/ui/Primitives';

const CATEGORIES: Array<ProjectCategory | 'all'> = [
  'all',
  'Full-stack',
  'Web App',
  'Business',
  'Backend',
  'UI Engineering',
];

export function ProjectsClient({ initialProjects }: { initialProjects?: Project[] } = {}) {
  const { locale, t, localize } = useI18n();
  const cacheKey = `public:projects:${locale}`;
  const cached = peekViewCache<Project[]>(cacheKey);
  const seeded = cached ?? initialProjects ?? null;
  const [projects, setProjects] = useState<Project[]>(() => seeded ?? []);
  const [loading, setLoading] = useState(() => !seeded);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ProjectCategory | 'all'>('all');
  const [tech, setTech] = useState<string>('all');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');

  const gridRef = useRef<HTMLDivElement>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const hasLoadedRef = useRef(Boolean(seeded));
  const requestIdRef = useRef(0);

  const loadProjects = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    const hit = peekViewCache<Project[]>(cacheKey);
    if (hit) {
      hasLoadedRef.current = true;
      setProjects(hit);
      setLoading(false);
    } else if (!hasLoadedRef.current) {
      setLoading(true);
    }
    setError(null);
    try {
      const list = setViewCache(cacheKey, await apiClient.getProjects({ locale }));
      if (reqId !== requestIdRef.current) return;
      hasLoadedRef.current = true;
      setProjects(list);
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
    void loadProjects();
  }, [loadProjects]);

  const allTechs = useMemo(() => {
    const set = new Set<string>();
    projects.forEach((p) => p.techStack.forEach((item) => set.add(item)));
    return Array.from(set).sort();
  }, [projects]);

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (featuredOnly && !p.featured) return false;
      if (category !== 'all' && p.category !== category) return false;
      if (tech !== 'all' && !p.techStack.includes(tech)) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = [
          p.title.en,
          p.title.vi,
          p.summary.en,
          p.summary.vi,
          ...p.techStack,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [projects, featuredOnly, category, tech, search]);

  const captureFlipState = () => {
    if (prefersReducedMotion() || !gridRef.current) return;
    ensureGsapPlugins();
    const cards = gridRef.current.querySelectorAll('[data-flip-card]');
    if (cards.length > 0) {
      flipStateRef.current = Flip.getState(cards);
    }
  };

  useIsomorphicLayoutEffect(() => {
    if (!flipStateRef.current || prefersReducedMotion()) return;
    const state = flipStateRef.current;
    flipStateRef.current = null;

    const ctx = gsap.context(() => {
      Flip.from(state, {
        duration: 0.45,
        ease: MOTION.easeEditorial,
        stagger: 0.025,
        absolute: false,
        clearProps: 'transform',
      });
    }, gridRef);

    return () => ctx.revert();
  }, [layout, category, tech, featuredOnly]);

  const handleLayoutSwitch = (next: 'grid' | 'list') => {
    if (next === layout) return;
    captureFlipState();
    setLayout(next);
  };

  const handleCategoryChange = (next: ProjectCategory | 'all') => {
    captureFlipState();
    setCategory(next);
  };

  const resetFilters = () => {
    captureFlipState();
    setSearch('');
    setCategory('all');
    setTech('all');
    setFeaturedOnly(false);
  };

  const hasActiveFilters =
    search.trim() !== '' || category !== 'all' || tech !== 'all' || featuredOnly;

  return (
    <div className="container-editorial section-padding">
      {/* Header */}
      <div className="mb-12 border-b border-border-subtle pb-10">
        <p className="mono-label">{t.projects.eyebrow}</p>
        <h1 className="mt-3 font-display text-display-lg font-semibold text-fg-primary">
          {t.projects.heading}
        </h1>
        <p className="mt-4 max-w-2xl text-base text-fg-secondary">{t.projects.subheading}</p>
      </div>

      {/* Filter & Layout Controls */}
      <div className="mb-10 space-y-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.projects.searchPlaceholder}
              aria-label={t.projects.searchPlaceholder}
              className="pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label={t.projects.filterTech}
              value={tech}
              onChange={(e) => {
                captureFlipState();
                setTech(e.target.value);
              }}
              className="h-11 rounded-sm border border-border-default bg-bg-primary px-3 text-xs font-mono text-fg-primary focus:border-border-strong focus:outline-none"
            >
              <option value="all">
                {t.projects.filterTech}: {t.common.all}
              </option>
              {allTechs.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                captureFlipState();
                setFeaturedOnly((v) => !v);
              }}
              className={cn(
                'h-11 rounded-sm border px-3.5 font-mono text-xs uppercase tracking-wider transition-colors',
                featuredOnly
                  ? 'border-bg-inverse bg-bg-inverse text-fg-inverse'
                  : 'border-border-default bg-bg-primary text-fg-secondary hover:border-border-strong',
              )}
            >
              {t.projects.featuredBadge}
            </button>

            <div
              role="group"
              aria-label="Layout toggle"
              className="inline-flex h-11 overflow-hidden rounded-sm border border-border-default"
            >
              <button
                type="button"
                onClick={() => handleLayoutSwitch('grid')}
                aria-label={t.projects.layoutGrid}
                aria-pressed={layout === 'grid'}
                className={cn(
                  'flex w-10 items-center justify-center transition-colors',
                  layout === 'grid'
                    ? 'bg-bg-inverse text-fg-inverse'
                    : 'bg-bg-primary text-fg-secondary hover:bg-surface-hover',
                )}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleLayoutSwitch('list')}
                aria-label={t.projects.layoutList}
                aria-pressed={layout === 'list'}
                className={cn(
                  'flex w-10 items-center justify-center border-l border-border-default transition-colors',
                  layout === 'list'
                    ? 'bg-bg-inverse text-fg-inverse'
                    : 'bg-bg-primary text-fg-secondary hover:bg-surface-hover',
                )}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="admin-sidebar-scroll flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={cn(
                  'shrink-0 whitespace-nowrap rounded-sm border px-3 py-1.5 font-mono text-xs transition-colors',
                  category === cat
                    ? 'border-bg-inverse bg-bg-inverse text-fg-inverse'
                    : 'border-border-subtle bg-bg-secondary text-fg-secondary hover:border-border-strong hover:text-fg-primary',
                )}
              >
                {cat === 'all' ? t.common.all : cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 font-mono text-xs text-fg-muted">
            <span>
              {filtered.length} {t.projects.countLabel}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-fg-primary underline"
              >
                <X className="h-3 w-3" />
                {t.common.clearFilters}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : error ? (
        <ErrorState
          title={t.common.errorTitle}
          message={error}
          onRetry={loadProjects}
          retryLabel={t.common.retry}
        />
      ) : filtered.length === 0 ? (
        <div className="rounded-md border border-border-default bg-bg-secondary p-12 text-center">
          <h2 className="font-display text-xl font-semibold text-fg-primary">
            {t.projects.noResultsTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-fg-secondary">
            {t.projects.noResultsBody}
          </p>
          <Button variant="secondary" size="sm" onClick={resetFilters} className="mt-6">
            {t.common.clearFilters}
          </Button>
        </div>
      ) : (
        <div
          ref={gridRef}
          className={cn(
            layout === 'grid'
              ? 'grid grid-cols-1 gap-6 md:grid-cols-2'
              : 'flex flex-col gap-4',
          )}
        >
          {filtered.map((project, idx) => (
            <article
              key={project.id}
              data-flip-card
              className={cn(
                'editorial-card group rounded-md border border-border-subtle bg-surface-card hover:border-border-strong',
                layout === 'list'
                  ? 'grid grid-cols-1 items-center gap-6 p-5 sm:p-6 md:grid-cols-12'
                  : 'flex flex-col justify-between p-5 sm:p-7',
              )}
            >
              <div className={cn(layout === 'list' && 'md:col-span-8')}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-fg-muted">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <Badge variant="outline">{project.category}</Badge>
                  {project.featured && <Badge variant="solid">{t.projects.featuredBadge}</Badge>}
                  <span className="font-mono text-xs text-fg-muted">{project.year}</span>
                </div>

                <h2 className="mt-4 font-display text-2xl font-semibold text-fg-primary">
                  <Link
                    href={`/projects/${project.slug}`}
                    className="transition-opacity hover:opacity-75"
                  >
                    {localize(project.title)}
                  </Link>
                </h2>

                <p className="mt-2.5 text-sm leading-relaxed text-fg-secondary">
                  {localize(project.summary)}
                </p>

                <div className="mt-5 flex flex-wrap gap-1.5">
                  {project.techStack.map((item) => (
                    <span
                      key={item}
                      className="rounded-sm bg-bg-tertiary px-2 py-0.5 font-mono text-[11px] text-fg-secondary"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div
                className={cn(
                  'flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-5',
                  layout === 'list'
                    ? 'border-t-0 pt-0 md:col-span-4 md:flex-col md:items-end'
                    : 'mt-7',
                )}
              >
                <Link
                  href={`/projects/${project.slug}`}
                  className="editorial-link text-sm font-medium text-fg-primary"
                >
                  <span>{t.common.viewCaseStudy}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
                <div className="flex items-center gap-4 font-mono text-xs text-fg-muted">
                  {project.demoUrl && (
                    <a
                      href={project.demoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-fg-primary hover:underline"
                    >
                      <span>{t.common.liveDemo}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {project.githubUrl && (
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-fg-primary hover:underline"
                    >
                      <span>{t.common.sourceCode}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
