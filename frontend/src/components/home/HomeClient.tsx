'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Code2,
  ExternalLink,
  FolderGit2,
  GitBranch,
  Globe,
  MapPin,
} from 'lucide-react';
import { apiClient, peekViewCache, setViewCache } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';
import {
  ensureGsapPlugins,
  gsap,
  isCompactViewport,
  MOTION,
  prefersReducedMotion,
} from '@/lib/motion/gsap';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
import type {
  ExperienceItem,
  GitHubActivityData,
  Profile,
  Project,
  ServiceItem,
  SkillGroup,
} from '@/types/domain';
import { MagneticButton } from '@/components/motion/MagneticButton';
import { RevealSection } from '@/components/motion/RevealSection';
import { Badge, ErrorState, LoadingSkeleton } from '@/components/ui/Primitives';

interface HomeDataState {
  profile: Profile;
  skillGroups: SkillGroup[];
  projects: Project[];
  experiences: ExperienceItem[];
  services: ServiceItem[];
  github: GitHubActivityData;
}

const EMPTY_GITHUB: GitHubActivityData = {
  username: null,
  profileUrl: null,
  available: false,
  fallbackReason: 'GitHub API unavailable.',
  publicRepos: null,
  followers: null,
  recentCommitsCount: null,
  lastUpdatedAt: null,
  topLanguages: [],
  recentRepos: [],
};

export function HomeClient({
  initialData,
}: {
  initialData?: Omit<HomeDataState, 'github'>;
} = {}) {
  const { locale, t, localize } = useI18n();
  const cacheKey = `public:home:${locale}`;
  const cached = peekViewCache<HomeDataState>(cacheKey);
  const seeded: HomeDataState | null =
    cached ?? (initialData ? { ...initialData, github: EMPTY_GITHUB } : null);
  const [data, setData] = useState<HomeDataState | null>(() => seeded);
  const [loading, setLoading] = useState(() => !seeded);
  const [error, setError] = useState<string | null>(null);

  const pageRef = useRef<HTMLDivElement>(null);
  const heroSectionRef = useRef<HTMLElement>(null);
  const heroTitleRef = useRef<HTMLHeadingElement>(null);
  const portraitRef = useRef<HTMLDivElement>(null);
  const timelineLineRef = useRef<HTMLDivElement>(null);
  const timelineContainerRef = useRef<HTMLDivElement>(null);
  const hasLoadedRef = useRef(Boolean(seeded));
  const requestIdRef = useRef(0);

  const loadData = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    const hit = peekViewCache<HomeDataState>(cacheKey);
    if (hit) {
      hasLoadedRef.current = true;
      setData(hit);
      setLoading(false);
    } else if (!hasLoadedRef.current) {
      setLoading(true);
    }
    setError(null);
    try {
      const [profile, skillGroups, projects, expBundle, services] = await Promise.all([
        apiClient.getProfile(locale),
        apiClient.getSkillGroups(locale),
        apiClient.getProjects({ locale }),
        apiClient.getExperiences(locale),
        apiClient.getServices(locale),
      ]);
      if (reqId !== requestIdRef.current) return;
      hasLoadedRef.current = true;
      const cachedGithub = peekViewCache<GitHubActivityData>('public:github') ?? hit?.github ?? EMPTY_GITHUB;
      const next: HomeDataState = {
        profile,
        skillGroups,
        projects,
        experiences: expBundle.experiences,
        services,
        github: cachedGithub,
      };
      setViewCache(cacheKey, next);
      setData(next);
      setLoading(false);

      // Load GitHub activity asynchronously so it never blocks the hero or main page render
      void apiClient
        .getGitHubActivity()
        .then((github) => {
          setViewCache('public:github', github);
          if (reqId !== requestIdRef.current) return;
          setData((prev) => {
            if (!prev) return prev;
            const updated = { ...prev, github };
            setViewCache(cacheKey, updated);
            return updated;
          });
        })
        .catch(() => {});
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

  const hasData = Boolean(data);

  // Hero GSAP Timeline + Smooth Scroll Parallax + Timeline Reveal
  useIsomorphicLayoutEffect(() => {
    if (!hasData || prefersReducedMotion()) return;

    ensureGsapPlugins();

    const ctx = gsap.context(() => {
      const heroTl = gsap.timeline({ defaults: { ease: MOTION.easeSmooth, force3D: true } });

      heroTl
        .fromTo(
          '[data-hero-line]',
          { yPercent: 108, opacity: 0, willChange: 'transform, opacity' },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.9,
            stagger: 0.08,
            ease: MOTION.easeExpo,
            clearProps: 'transform,opacity,willChange',
          },
        )
        .fromTo(
          portraitRef.current,
          { y: 26, opacity: 0, scale: 1.03, willChange: 'transform, opacity' },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.95,
            ease: MOTION.easeExpo,
            clearProps: 'transform,opacity,willChange',
          },
          '-=0.72',
        )
        .fromTo(
          '[data-hero-meta]',
          { y: 16, opacity: 0, willChange: 'transform, opacity' },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.08,
            ease: MOTION.easeSmooth,
            clearProps: 'transform,opacity,willChange',
          },
          '-=0.55',
        );

      // Subtle, buttery scroll parallax on desktop Hero
      if (!isCompactViewport() && heroSectionRef.current) {
        if (portraitRef.current) {
          gsap.to(portraitRef.current, {
            y: 44,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger: heroSectionRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.8,
            },
          });
        }
        if (heroTitleRef.current) {
          gsap.to(heroTitleRef.current, {
            y: -26,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger: heroSectionRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.8,
            },
          });
        }
      }

      if (timelineLineRef.current) {
        gsap.set(timelineLineRef.current, { scaleY: 0 });
      }
    }, pageRef);

    let observer: IntersectionObserver | null = null;
    if (timelineLineRef.current && timelineContainerRef.current) {
      const revealLine = () => {
        if (!timelineLineRef.current) return;
        ctx.add(() => {
          gsap.to(timelineLineRef.current, {
            scaleY: 1,
            duration: 0.85,
            ease: MOTION.easeExpo,
            force3D: true,
          });
        });
      };

      if (typeof IntersectionObserver !== 'undefined') {
        observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              revealLine();
              observer?.disconnect();
            }
          },
          { rootMargin: '0px 0px -12% 0px', threshold: 0.01 },
        );
        observer.observe(timelineContainerRef.current);
      } else {
        revealLine();
      }
    }

    return () => {
      observer?.disconnect();
      ctx.revert();
    };
  }, [hasData]);

  if (loading) {
    return (
      <div className="container-editorial section-padding">
        <LoadingSkeleton rows={5} />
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

  const { profile, skillGroups, projects, experiences, services, github } = data;
  const featuredProjects = projects.filter((p) => p.featured).slice(0, 3);
  const displayProjects = featuredProjects.length > 0 ? featuredProjects : projects.slice(0, 3);
  const visibleSkillGroups = skillGroups
    .map((g) => ({ ...g, visibleSkills: g.skills.filter((s) => s.visible) }))
    .filter((g) => g.visibleSkills.length > 0);
  const totalSkills = visibleSkillGroups.reduce((acc, g) => acc + g.visibleSkills.length, 0);
  const showDomain = Boolean(profile.websiteDomain && profile.websiteDomain !== 'localhost');
  const servicesGridClass =
    services.length === 1
      ? 'grid-cols-1'
      : services.length === 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : services.length === 3
          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
  const heroSocials: Array<{ label: string; href: string; title?: string; external?: boolean }> = [];
  const resolvedGithub =
    profile.githubUrl || (profile.githubUsername ? `https://github.com/${profile.githubUsername}` : '');
  if (resolvedGithub) heroSocials.push({ label: 'GitHub', href: resolvedGithub, external: true });
  if (profile.linkedinUrl) heroSocials.push({ label: 'LinkedIn', href: profile.linkedinUrl, external: true });
  for (const link of profile.socialLinks ?? []) {
    if (link.label.trim() && link.url.trim()) {
      heroSocials.push({ label: link.label.trim(), href: link.url.trim(), external: true });
    }
  }
  if (profile.email) {
    heroSocials.push({
      label: 'Email',
      href: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(profile.email)}`,
      title: profile.email,
      external: true,
    });
  }

  return (
    <div ref={pageRef}>
      {/* 1. HERO SECTION — CINEMATIC MONOCHROME CUTOUT POSTER */}
      <section
        ref={heroSectionRef}
        className="relative isolate overflow-hidden border-b border-white/10 bg-[#050505] text-white"
      >
        {/* The portrait has transparent space above the head. */}
        <div
          ref={portraitRef}
          className="pointer-events-none absolute inset-x-0 bottom-0 top-12 z-10 flex items-end justify-center sm:inset-y-0 sm:left-1/2 sm:right-auto sm:w-[480px] sm:max-w-[92vw] sm:-translate-x-1/2 md:w-[580px] lg:w-[640px]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/hero-portrait-cutout.webp?v=2"
            alt={profile.fullName}
            loading="eager"
            fetchPriority="high"
            className="block h-[96%] max-h-full w-auto max-w-none object-contain object-bottom brightness-[1.11] contrast-[1.03] sm:h-auto sm:max-w-full"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#050505] via-[#050505]/70 to-transparent sm:h-16 sm:via-transparent"
          />
        </div>

        <div className="relative flex min-h-[min(86svh,600px)] w-full flex-col justify-end px-4 pb-7 pt-[var(--header-height)] sm:min-h-[720px] sm:px-8 sm:pb-8 md:min-h-[780px] md:px-12 md:pb-10">
          <div className="mt-auto mb-3.5 flex w-full flex-col items-center justify-end pt-40 sm:mb-6 sm:pt-56 md:pt-64">
            <h1
              ref={heroTitleRef}
              className="relative z-20 w-full select-none text-center uppercase leading-[0.86] tracking-[-0.01em] text-white"
              style={{
                fontFamily: 'var(--font-poster), var(--font-display), sans-serif',
                textShadow: '0 8px 24px rgba(0, 0, 0, 0.75)',
              }}
            >
              <span className="block overflow-hidden py-2 sm:py-3">
                <span data-hero-line className="block">
                  <span className="block whitespace-nowrap text-[clamp(2.85rem,14.5vw,15.5rem)] [transform:scaleY(1.18)]">
                    TRAN NGOC MINH
                  </span>
                </span>
              </span>
            </h1>

            {/* Flanking Captions under giant text */}
            <div
              data-hero-meta
              className="relative z-30 mx-auto mt-3.5 flex w-full max-w-[1440px] flex-col items-center justify-between gap-3 text-center text-xs font-medium text-white/85 sm:mt-7 sm:flex-row sm:text-left sm:text-sm"
            >
              <span className="max-w-[30ch] text-balance leading-relaxed sm:max-w-none sm:leading-normal">
                {localize(profile.headline)}
              </span>
              {heroSocials.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
                  {heroSocials.map((social) => (
                    <a
                      key={`${social.label}-${social.href}`}
                      href={social.href}
                      title={social.title ?? social.label}
                      target={social.external ? '_blank' : undefined}
                      rel={social.external ? 'noreferrer' : undefined}
                      className="inline-flex items-center gap-1 rounded-sm border border-white/15 bg-black/75 px-2.5 py-1 font-mono text-[11px] text-white/80 transition-colors hover:border-white/45 hover:text-white"
                    >
                      <span>{social.label}</span>
                      <ArrowUpRight className="h-3 w-3 opacity-70" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Poster Action & Domain Bar */}
          <div
            data-hero-meta
            className="relative z-30 mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-3 pt-2 text-xs sm:flex-row sm:gap-4 sm:pt-6"
          >
            <div className="flex w-full flex-nowrap items-center justify-center gap-1.5 sm:w-auto sm:justify-start sm:gap-2.5">
              <MagneticButton>
                <Link
                  href="/projects"
                  className="inline-flex h-10 items-center gap-1 whitespace-nowrap rounded-sm bg-white px-2.5 text-[11px] font-semibold text-black transition-opacity hover:opacity-90 sm:gap-2 sm:px-5 sm:text-xs"
                >
                  <span>{t.common.viewProjects}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </Link>
              </MagneticButton>
              <MagneticButton>
                <Link
                  href="/contact"
                  className="inline-flex h-10 items-center gap-1 whitespace-nowrap rounded-sm border border-white/25 bg-black/75 px-2.5 text-[11px] font-medium text-white transition-colors hover:border-white/50 hover:bg-black/90 sm:gap-2 sm:px-4 sm:text-xs"
                >
                  <span>{t.common.contactMe}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                </Link>
              </MagneticButton>
              <Link
                href="/resume"
                className="inline-flex h-10 items-center gap-1 whitespace-nowrap rounded-sm border border-white/15 bg-black/75 px-2.5 font-mono text-[10px] uppercase tracking-wider text-white/80 transition-colors hover:border-white/40 hover:text-white sm:gap-1.5 sm:px-3.5 sm:text-[11px]"
              >
                <span>{t.nav.downloadCv}</span>
                <ArrowDown className="h-3 w-3 shrink-0" />
              </Link>
            </div>

            <div className="hidden items-center gap-2 font-mono text-xs text-white/75 sm:flex">
              {showDomain ? (
                <span>{profile.websiteDomain}</span>
              ) : (
                <>
                  <span>{t.home.scrollIndicator}</span>
                  <ArrowDown className="h-3.5 w-3.5" />
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. BENTO GRID OVERVIEW */}
      <section className="section-padding border-b border-border-subtle">
        <div className="container-editorial">
          <div className="mb-8 flex flex-col justify-between gap-4 md:mb-10 md:flex-row md:items-end">
            <div>
              <p className="mono-label">{t.home.bentoEyebrow}</p>
              <h2 className="mt-3 max-w-2xl font-display text-display-md font-semibold text-fg-primary">
                {t.home.bentoHeading}
              </h2>
            </div>
            <Link
              href="/about"
              className="editorial-link text-sm font-medium text-fg-primary"
            >
              <span>{t.nav.about}</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <RevealSection
            variant="stagger"
            className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
          >
            {/* Real Metric Tile: Published Case Studies */}
            <div
              data-reveal-item
              className="col-span-2 flex flex-col justify-between rounded-md border border-border-subtle bg-bg-inverse p-5 text-fg-inverse sm:col-span-1 sm:p-6"
            >
              <span className="font-mono text-xs uppercase tracking-[0.08em] opacity-70">
                {t.home.publishedProjectsLabel}
              </span>
              <div className="mt-6 flex items-baseline justify-between gap-2 sm:mt-8">
                <span className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
                  {String(projects.length).padStart(2, '0')}
                </span>
                <Link
                  href="/projects"
                  className="inline-flex items-center gap-1 font-mono text-xs uppercase tracking-wider opacity-80 transition-opacity hover:opacity-100"
                >
                  <span>{t.common.viewAll}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Tech Stack Tile */}
            <div
              data-reveal-item
              className="col-span-1 flex flex-col justify-between rounded-md border border-border-subtle bg-surface-card p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="mono-label">{t.home.techStackLabel}</span>
                <Code2 className="h-4 w-4 shrink-0 text-fg-muted" />
              </div>
              <div className="mt-6 flex flex-wrap items-baseline gap-x-2 gap-y-1 sm:mt-8 sm:gap-2.5">
                <span className="font-display text-3xl font-semibold tracking-tight text-fg-primary sm:text-4xl">
                  {totalSkills}
                </span>
                <span className="font-mono text-[11px] text-fg-muted sm:text-xs">
                  {totalSkills === 1 ? t.home.skillUnit : t.home.skillsUnit}
                </span>
              </div>
            </div>

            {/* Location Tile */}
            <div
              data-reveal-item
              className="col-span-1 flex flex-col justify-between rounded-md border border-border-subtle bg-bg-secondary p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="mono-label">{t.home.locationLabel}</span>
                <MapPin className="h-4 w-4 shrink-0 text-fg-muted" />
              </div>
              <p className="mt-6 text-sm font-medium text-fg-primary sm:mt-8 sm:text-base">
                {localize(profile.location)}
              </p>
            </div>

            {/* Bilingual Tile */}
            <div
              data-reveal-item
              className="col-span-2 flex flex-col justify-between rounded-md border border-border-subtle bg-surface-card p-5 sm:col-span-1 sm:p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="mono-label">{t.home.languagesLabel}</span>
                <Globe className="h-4 w-4 shrink-0 text-fg-muted" />
              </div>
              <p className="mt-6 text-sm font-medium text-fg-primary sm:mt-8 sm:text-base">
                {t.home.languagesValue}
              </p>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* 3. TECHNICAL STACK */}
      {visibleSkillGroups.length > 0 && (
        <section className="section-padding border-b border-border-subtle bg-bg-secondary">
          <div className="container-editorial">
            <div className="mb-10 grid grid-cols-1 gap-4 md:mb-12 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="mono-label">{t.home.stackEyebrow}</p>
                <h2 className="mt-3 font-display text-display-md font-semibold text-fg-primary">
                  {t.home.stackHeading}
                </h2>
              </div>
              <div className="flex items-end lg:col-span-7">
                <p className="max-w-xl text-sm leading-relaxed text-fg-secondary md:text-base">
                  {t.home.stackSubheading}
                </p>
              </div>
            </div>

            <RevealSection variant="slide-left" className="divide-y divide-border-default border-y border-border-default">
              {visibleSkillGroups.map((group, idx) => (
                <div
                  key={group.id}
                  className="grid grid-cols-1 gap-4 py-5 transition-colors duration-200 hover:bg-bg-primary/60 md:grid-cols-12 md:gap-6 md:px-4 md:py-7"
                >
                  <div className="md:col-span-4">
                    <span className="font-mono text-xs text-fg-muted">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <h3 className="mt-1 font-display text-base font-semibold text-fg-primary md:text-lg">
                      {localize(group.name)}
                    </h3>
                    {localize(group.description).trim() && (
                      <p className="mt-1 text-xs text-fg-secondary md:mt-1.5 md:text-sm">
                        {localize(group.description)}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap content-center gap-2 md:col-span-8">
                    {group.visibleSkills.map((skill) => (
                      <span
                        key={skill.id}
                        className="rounded-sm border border-border-default bg-bg-primary px-2.5 py-1 font-mono text-xs text-fg-primary transition-colors hover:border-border-strong md:px-3 md:py-1.5"
                      >
                        {skill.name}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </RevealSection>
          </div>
        </section>
      )}

      {/* 4. FEATURED PROJECTS */}
      {displayProjects.length > 0 && (
        <section className="section-padding border-b border-border-subtle">
          <div className="container-editorial">
            <div className="mb-10 flex flex-col justify-between gap-6 md:mb-14 md:flex-row md:items-end">
              <div>
                <p className="mono-label">{t.home.featuredEyebrow}</p>
                <h2 className="mt-3 font-display text-display-md font-semibold text-fg-primary">
                  {t.home.featuredHeading}
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-fg-secondary md:text-base">
                  {t.home.featuredSubheading}
                </p>
              </div>
              <Link
                href="/projects"
                className="editorial-link text-sm font-medium text-fg-primary"
              >
                <span>{t.common.viewAll}</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="space-y-6 md:space-y-8">
              {displayProjects.map((project, idx) => (
                <RevealSection key={project.id} variant="clip-reveal">
                  <article className="editorial-card group grid grid-cols-1 overflow-hidden rounded-md border border-border-subtle bg-surface-card hover:border-border-strong lg:grid-cols-12">
                    {/* Project Visual Preview Frame */}
                    <Link
                      href={`/projects/${project.slug}`}
                      className="relative flex flex-col justify-between border-b border-border-subtle bg-bg-secondary lg:col-span-5 lg:border-b-0 lg:border-r"
                    >
                      {project.thumbnailUrl ? (
                        <div className="flex h-full flex-col">
                          <div className="flex items-center justify-between border-b border-border-subtle px-5 py-3 font-mono text-[11px] text-fg-muted">
                            <span>CASE / {String(idx + 1).padStart(2, '0')}</span>
                            <span>{project.year}</span>
                          </div>
                          <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-5">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={project.thumbnailUrl}
                              alt={localize(project.title)}
                              className="max-h-[280px] w-full rounded-xs object-contain transition-transform duration-500 ease-editorial group-hover:scale-[1.02]"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="flex min-h-[220px] flex-1 flex-col justify-between p-6">
                          <div className="flex items-center justify-between font-mono text-xs text-fg-muted">
                            <span>CASE / {String(idx + 1).padStart(2, '0')}</span>
                            <span>{project.category}</span>
                          </div>
                          <div className="my-6 overflow-hidden rounded-sm border border-border-default bg-bg-primary p-5 transition-transform duration-500 ease-editorial group-hover:scale-[1.02]">
                            <div className="flex items-center justify-between border-b border-border-subtle pb-3 font-mono text-[11px] text-fg-muted">
                              <span>{project.slug}</span>
                              <span>{project.year}</span>
                            </div>
                            <p className="mt-4 font-display text-lg font-semibold text-fg-primary">
                              {localize(project.title)}
                            </p>
                            {localize(project.caseStudy.systemArchitecture).trim() && (
                              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-fg-secondary">
                                {localize(project.caseStudy.systemArchitecture)}
                              </p>
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-fg-muted">
                            {localize(project.role)}
                          </div>
                        </div>
                      )}
                    </Link>

                    {/* Case Study Summary */}
                    <div className="flex flex-col justify-between p-5 sm:p-7 lg:col-span-7 lg:p-9">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          {project.featured && (
                            <Badge variant="solid">{t.projects.featuredBadge}</Badge>
                          )}
                          <Badge variant="outline">{project.category}</Badge>
                          {project.isPlaceholder && <Badge variant="subtle">Draft Scope</Badge>}
                        </div>

                        <h3 className="mt-4 font-display text-xl font-semibold text-fg-primary sm:text-2xl md:text-3xl">
                          <Link
                            href={`/projects/${project.slug}`}
                            className="transition-opacity hover:opacity-75"
                          >
                            {localize(project.title)}
                          </Link>
                        </h3>

                        <p className="mt-3 text-sm leading-relaxed text-fg-secondary md:text-base">
                          {localize(project.summary)}
                        </p>

                        {project.techStack.length > 0 && (
                          <div className="mt-5 flex flex-wrap gap-1.5 sm:mt-6 sm:gap-2">
                            {project.techStack.map((tech) => (
                              <span
                                key={tech}
                                className="rounded-sm bg-bg-tertiary px-2.5 py-1 font-mono text-xs text-fg-secondary"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-4 sm:mt-8 sm:pt-5">
                        <Link
                          href={`/projects/${project.slug}`}
                          className="editorial-link text-sm font-medium text-fg-primary"
                        >
                          <span>{t.common.viewCaseStudy}</span>
                          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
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
                    </div>
                  </article>
                </RevealSection>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. EXPERIENCE TIMELINE */}
      {experiences.length > 0 && (
        <section className="section-padding border-b border-border-subtle bg-bg-secondary">
          <div className="container-editorial">
            <div className="mb-10 flex flex-col justify-between gap-4 md:mb-12 md:flex-row md:items-end">
              <div>
                <p className="mono-label">{t.home.experienceEyebrow}</p>
                <h2 className="mt-3 font-display text-display-md font-semibold text-fg-primary">
                  {t.home.experienceHeading}
                </h2>
              </div>
              <Link
                href="/experience"
                className="editorial-link text-sm font-medium text-fg-primary"
              >
                <span>{t.common.viewAll}</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <div ref={timelineContainerRef} className="relative pl-6 md:pl-10">
              <div
                aria-hidden="true"
                className="absolute bottom-2 left-2 top-2 w-px bg-border-default"
              />
              <div
                ref={timelineLineRef}
                aria-hidden="true"
                className="absolute bottom-2 left-2 top-2 w-px origin-top bg-fg-primary"
              />

              <RevealSection variant="stagger" className="space-y-6 md:space-y-8">
                {experiences.map((exp) => (
                  <div
                    key={exp.id}
                    data-reveal-item
                    className="editorial-card relative rounded-md border border-border-subtle bg-bg-primary p-5 hover:border-border-strong md:p-7"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -left-[21px] top-7 h-2.5 w-2.5 rounded-full border border-fg-primary bg-bg-primary md:-left-[37px]"
                    />
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-fg-primary sm:text-lg md:text-xl">
                        {localize(exp.role)}
                      </h3>
                      <span className="font-mono text-xs text-fg-muted">{exp.period}</span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-fg-secondary">
                      {exp.organization}
                      {localize(exp.location).trim() ? ` · ${localize(exp.location)}` : ''}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-fg-secondary md:mt-4">
                      {localize(exp.summary)}
                    </p>
                  </div>
                ))}
              </RevealSection>
            </div>
          </div>
        </section>
      )}

      {/* 6. SERVICES OVERVIEW */}
      {services.length > 0 && (
        <section className="section-padding border-b border-border-subtle">
          <div className="container-editorial">
            <div className="mb-10 flex flex-col justify-between gap-4 md:mb-12 md:flex-row md:items-end">
              <div>
                <p className="mono-label">{t.home.servicesEyebrow}</p>
                <h2 className="mt-3 font-display text-display-md font-semibold text-fg-primary">
                  {t.home.servicesHeading}
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-fg-secondary">
                  {t.home.servicesSubheading}
                </p>
              </div>
              <Link
                href="/services"
                className="editorial-link text-sm font-medium text-fg-primary"
              >
                <span>{t.common.viewAll}</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <RevealSection variant="scale" className={`grid gap-4 ${servicesGridClass}`}>
              {services.map((service, idx) => (
                <div
                  key={service.id}
                  className="editorial-card flex flex-col justify-between rounded-md border border-border-subtle bg-surface-card p-5 hover:border-border-strong sm:p-6"
                >
                  <div>
                    <span className="font-mono text-xs text-fg-muted">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <h3 className="mt-3 font-display text-lg font-semibold text-fg-primary sm:mt-4">
                      {localize(service.title)}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-fg-secondary sm:mt-2.5">
                      {localize(service.summary)}
                    </p>
                  </div>
                  <Link
                    href={`/contact?service=${service.id}`}
                    className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-fg-primary hover:underline sm:mt-6"
                  >
                    <span>{t.services.requestService}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </RevealSection>
          </div>
        </section>
      )}

      {/* 7. GITHUB ACTIVITY (REAL DATA OR HONEST FALLBACK — NEVER FAKE NUMBERS) */}
      <section className="section-padding border-b border-border-subtle bg-bg-secondary">
        <div className="container-editorial">
          <div className="mb-8 flex flex-col justify-between gap-4 md:mb-10 md:flex-row md:items-end">
            <div>
              <p className="mono-label">{t.home.githubEyebrow}</p>
              <h2 className="mt-3 font-display text-display-md font-semibold text-fg-primary">
                {t.home.githubHeading}
              </h2>
            </div>
            {(github.profileUrl || resolvedGithub) && (
              <a
                href={github.profileUrl || resolvedGithub}
                target="_blank"
                rel="noreferrer"
                className="editorial-link text-sm font-medium text-fg-primary"
              >
                <span>{t.home.githubOpenProfile}</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>

          {github.available ? (
            <div className="space-y-4">
              <RevealSection variant="stagger" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                <div data-reveal-item className="rounded-md border border-border-subtle bg-bg-primary p-4 sm:p-6">
                  <div className="flex items-center justify-between gap-1">
                    <span className="mono-label">{t.home.githubRepos}</span>
                    <FolderGit2 className="hidden h-4 w-4 shrink-0 text-fg-muted sm:block" />
                  </div>
                  <p className="mt-3 font-display text-2xl font-semibold text-fg-primary sm:mt-4 sm:text-3xl">
                    {github.publicRepos ?? t.common.notAvailable}
                  </p>
                </div>
                <div data-reveal-item className="rounded-md border border-border-subtle bg-bg-primary p-4 sm:p-6">
                  <div className="flex items-center justify-between gap-1">
                    <span className="mono-label">{t.home.githubRecentCommits}</span>
                    <GitBranch className="hidden h-4 w-4 shrink-0 text-fg-muted sm:block" />
                  </div>
                  <p className="mt-3 font-display text-2xl font-semibold text-fg-primary sm:mt-4 sm:text-3xl">
                    {github.recentCommitsCount ?? t.common.notAvailable}
                  </p>
                </div>
                <div data-reveal-item className="col-span-2 rounded-md border border-border-subtle bg-bg-primary p-4 sm:col-span-1 sm:p-6">
                  <span className="mono-label block">{t.home.githubFollowers}</span>
                  <p className="mt-3 font-display text-2xl font-semibold text-fg-primary sm:mt-4 sm:text-3xl">
                    {github.followers ?? t.common.notAvailable}
                  </p>
                </div>
              </RevealSection>

              {github.recentRepos.length > 0 && (
                <RevealSection variant="stagger" className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {github.recentRepos.slice(0, 3).map((repo) => (
                    <a
                      key={repo.name}
                      data-reveal-item
                      href={repo.url}
                      target="_blank"
                      rel="noreferrer"
                      className="editorial-card group flex flex-col justify-between rounded-md border border-border-subtle bg-bg-primary p-5 hover:border-border-strong"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-mono text-xs font-semibold text-fg-primary group-hover:underline">
                            {repo.name}
                          </span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-fg-muted" />
                        </div>
                        {repo.description && (
                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-fg-secondary">
                            {repo.description}
                          </p>
                        )}
                      </div>
                      <div className="mt-4 flex items-center justify-between font-mono text-[11px] text-fg-muted">
                        <span>{repo.language ?? 'Code'}</span>
                        <span>★ {repo.stars}</span>
                      </div>
                    </a>
                  ))}
                </RevealSection>
              )}
            </div>
          ) : (
            <div className="rounded-md border border-border-default bg-bg-primary p-6 sm:p-7">
              <div className="flex items-start gap-4">
                <GitBranch className="mt-0.5 h-5 w-5 shrink-0 text-fg-primary" />
                <p className="text-base text-fg-primary">{t.home.githubFallbackTitle}</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 8. CONTACT CTA */}
      <section className="bg-bg-inverse text-fg-inverse">
        <div className="container-editorial py-20 md:py-28">
          <RevealSection variant="slide-up" className="max-w-3xl">
            <p className="font-mono text-xs uppercase tracking-[0.12em] opacity-65">
              {t.home.ctaEyebrow}
            </p>
            <h2 className="mt-4 font-display text-display-lg font-semibold">
              {t.home.ctaHeading}
            </h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed opacity-80">
              {t.home.ctaBody}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <MagneticButton>
                <Link
                  href="/contact"
                  className="inline-flex h-12 items-center gap-2 rounded-sm bg-bg-primary px-6 text-sm font-medium text-fg-primary transition-opacity hover:opacity-90"
                >
                  <span>{t.home.ctaPrimary}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </MagneticButton>
              <Link
                href="/resume"
                className="inline-flex h-12 items-center gap-2 rounded-sm border border-fg-inverse/30 px-6 text-sm font-medium text-fg-inverse transition-colors hover:border-fg-inverse"
              >
                <span>{t.home.ctaSecondary}</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </RevealSection>
        </div>
      </section>
    </div>
  );
}
